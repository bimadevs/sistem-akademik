import { fetch } from 'expo/fetch';
import { Platform } from 'react-native';

export type Faculty = { id: string; name: string };
export type StaffProfile = {
  id: string;
  username: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
  photoRevision: number | null;
};
export type Gender = 'PRIA' | 'WANITA';
export type Student = {
  id: string; nim: string; name: string; gender: Gender; faculty: Faculty;
  createdAt: string; updatedAt: string; revision: number; photoRevision: number | null;
};
export type StudentPage = { items: Student[]; total: number; page: number; pageSize: number };
export type Statistics = {
  total: number;
  byFaculty: { faculty: Faculty; count: number }[];
  byGender: { gender: Gender; count: number }[];
};
export type Report = {
  generatedAt: string; total: number; faculty: Faculty | null;
  rows: (Pick<Student, 'nim' | 'name' | 'gender' | 'faculty'> & { photoBase64: string | null })[];
};

export const apiBase = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ||
  (__DEV__ ? `http://${Platform.OS === 'android' ? '10.0.2.2' : 'localhost'}:3001/api/v1` : '');

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

export type ApiOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: object;
  signal?: AbortSignal;
};

export async function request<T>(path: string, options: ApiOptions = {}, token?: string): Promise<T> {
  if (!apiBase) throw new ApiError(0, 'API_URL_MISSING', 'Alamat layanan belum diatur untuk build ini.');
  let response: Awaited<ReturnType<typeof fetch>>;
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timeout = setTimeout(abort, 15000);
  options.signal?.addEventListener('abort', abort, { once: true });
  if (options.signal?.aborted) abort();
  try {
    response = await fetch(`${apiBase}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    if (response.ok && (response.status === 204 || (response.status === 201 && !response.headers.get('content-type')))) {
      return undefined as T;
    }
    const data = await response.json().catch(() => undefined);
    if (!response.ok) {
      throw new ApiError(response.status, data?.code ?? 'REQUEST_FAILED',
        data?.message ?? 'Layanan belum bisa memproses permintaan.', data?.fieldErrors);
    }
    if (data === undefined) throw new ApiError(0, 'INVALID_RESPONSE', 'Respons layanan belum dapat dibaca.');
    return data as T;
  } catch (error) {
    if (error instanceof ApiError || options.signal?.aborted) throw error;
    throw new ApiError(0, 'NETWORK', 'Layanan tidak dapat dijangkau. Periksa koneksi lalu coba lagi.');
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', abort);
  }
}

export function describe(error: unknown) {
  return error instanceof ApiError ? error.message : 'Terjadi kesalahan. Coba lagi.';
}

export const genderLabel = (value: Gender) => value === 'PRIA' ? 'Pria' : 'Wanita';
