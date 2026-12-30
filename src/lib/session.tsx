import { useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';

import { ApiError, describe, request, type ApiOptions } from './api';
import { cleanReportFiles } from './report-files';

const key = 'ubd.staff.session';
const isWeb = Platform.OS === 'web';
type State = 'checking' | 'guest' | 'member' | 'unavailable';
type Session = {
  state: State;
  issue: string;
  retry: () => Promise<void>;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  api: <T>(path: string, options?: ApiOptions) => Promise<T>;
};
const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const token = useRef<string | null>(null);
  const authenticated = useRef(false);
  const [state, setState] = useState<State>('checking');
  const [issue, setIssue] = useState('');

  const clear = useCallback(async () => {
    token.current = null;
    authenticated.current = false;
    setState('guest');
    await queryClient.cancelQueries();
    queryClient.clear();
    if (!isWeb) {
      await SecureStore.deleteItemAsync(key);
      cleanReportFiles();
    }
  }, [queryClient]);

  const retry = useCallback(async () => {
    try {
      if (isWeb) {
        await request('/auth/session');
        authenticated.current = true;
        setState('member');
        return;
      }
      const stored = await SecureStore.getItemAsync(key);
      if (!stored) {
        authenticated.current = false;
        setState('guest');
        return;
      }
      await request('/auth/session', {}, stored);
      token.current = stored;
      authenticated.current = true;
      setState('member');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await clear().catch(() => undefined);
      } else {
        setIssue(describe(error));
        setState('unavailable');
      }
    }
  }, [clear]);

  useEffect(() => {
    cleanReportFiles();
    let active = true;
    void Promise.resolve().then(() => {
      if (active) return retry();
    });
    return () => { active = false; };
  }, [retry]);

  const api = useCallback(async <T,>(path: string, options?: ApiOptions) => {
    const current = token.current;
    if (!isWeb && !current) throw new ApiError(401, 'UNAUTHENTICATED', 'Masuk untuk melanjutkan.');
    try {
      return await request<T>(path, options, isWeb ? undefined : current ?? undefined);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && (isWeb || token.current === current)) {
        await clear().catch(() => undefined);
      }
      throw error;
    }
  }, [clear]);

  useEffect(() => {
    const checkSession = () => {
      if (authenticated.current) {
        void api('/auth/session').catch(() => undefined);
      }
    };
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') checkSession();
    });
    if (isWeb && typeof document !== 'undefined') {
      const onVisibility = () => {
        if (document.visibilityState === 'visible') checkSession();
      };
      document.addEventListener('visibilitychange', onVisibility);
      return () => {
        subscription.remove();
        document.removeEventListener('visibilitychange', onVisibility);
      };
    }
    return () => subscription.remove();
  }, [api]);

  async function signIn(username: string, password: string) {
    if (isWeb) {
      await request('/auth/login', {
        method: 'POST',
        headers: { 'X-Auth-Transport': 'cookie' },
        body: { username, password },
      });
      authenticated.current = true;
      setState('member');
      return;
    }
    const session = await request<{ token: string }>('/auth/login', { method: 'POST', body: { username, password } });
    await SecureStore.setItemAsync(key, session.token);
    token.current = session.token;
    authenticated.current = true;
    setState('member');
  }

  async function signOut() {
    try {
      await api('/auth/logout', { method: 'POST' });
      await clear();
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
  }

  return (
    <SessionContext.Provider value={{ state, issue, signIn, signOut, api, retry: () => {
      setState('checking');
      return retry();
    } }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('SessionProvider tidak tersedia.');
  return session;
}
