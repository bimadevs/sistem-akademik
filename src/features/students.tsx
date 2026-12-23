import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useRef, useState, useEffect } from 'react';
import { Alert, FlatList, Pressable, View } from 'react-native';

import { Choices, Select } from '@/components/academic/choices';
import { StoredStudentAvatar, StudentAvatar } from '@/components/academic/student-avatar';
import { usePalette } from '@/components/academic/theme';
import { AppIcon, Button, Copy, Field, Heading, Loading, Message, Screen } from '@/components/academic/ui';
import { ApiError, describe, genderLabel, type Faculty, type Gender, type Student, type StudentPage } from '@/lib/api';
import { useSession } from '@/lib/session';
import { pickStudentPhoto } from '@/lib/student-photo-picker';

const date = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });
const facultiesKey = ['faculties'] as const;

export function useFaculties() {
  const { api } = useSession();
  return useQuery({ queryKey: facultiesKey, queryFn: ({ signal }) => api<Faculty[]>('/faculties', { signal }) });
}

function useStudent(id: string) {
  const { api } = useSession();
  return useQuery({
    queryKey: ['student', id],
    enabled: !!id,
    queryFn: ({ signal }) => api<Student>(`/students/${encodeURIComponent(id)}`, { signal }),
  });
}

export function StudentList({ select = false }: { select?: boolean }) {
  const { facultyId, sort } = useLocalSearchParams<{ facultyId?: string; sort?: string }>();
  const recent = sort === 'recent';
  const { api } = useSession();
  const client = useQueryClient();
  const faculties = useFaculties();
  const palette = usePalette();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 260);
    return () => clearTimeout(timer);
  }, [text]);

  const list = useInfiniteQuery({
    queryKey: ['students', facultyId ?? '', recent, search],
    initialPageParam: 1,
    queryFn: ({ signal, pageParam }) => {
      const params = new URLSearchParams({ page: String(pageParam) });
      if (facultyId) params.set('facultyId', facultyId);
      if (search) params.set('q', search);
      if (recent) params.set('sort', 'recent');
      return api<StudentPage>(`/students?${params}`, { signal });
    },
    getNextPageParam: (last) => last.page * last.pageSize < last.total ? last.page + 1 : undefined,
  });
  const unique = new Map(list.data?.pages.flatMap((page) => page.items.map((item) => [item.id, item] as const)));
  const rows = [...unique.values()];
  const activeFaculty = faculties.data?.find((faculty) => faculty.id === facultyId);
  const title = select ? 'Kartu Mahasiswa' : recent ? 'Riwayat Pendataan' : 'Data Mahasiswa';
  const resetFilters = () => {
    setText('');
    setSearch('');
    if (facultyId) router.setParams({ facultyId: undefined });
  };
  return (
    <Screen scroll={false}>
      <Heading back={select} action={!select && <Button variant="tonal" icon="add" label="Tambah"
        onPress={() => router.push('/mahasiswa/tambah')} />}>{title}</Heading>
      <Field placeholder="Nama atau NIM" label="Cari mahasiswa" value={text} onChangeText={setText} maxLength={120} autoCorrect={false} />
      {facultyId && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Copy kind="label" tone="primary" style={{ flex: 1 }}>{activeFaculty?.name ?? 'Fakultas terpilih'}</Copy>
        <Button label="Hapus filter" variant="outline" onPress={resetFilters} />
      </View>}
      {recent && <Button label="Urutan nama" variant="outline" onPress={() => router.setParams({ sort: 'name' })} />}
      {list.isError && <Message error text={describe(list.error)} action={<Button label="Coba lagi" variant="outline"
        onPress={() => void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())} />} />}
      {list.isPending ? <Loading /> : (
        <FlatList
          data={rows} keyExtractor={(item) => item.id} keyboardShouldPersistTaps="handled"
          refreshing={list.isRefetching && !list.isFetchingNextPage} onRefresh={() => {
            void list.refetch();
            void client.invalidateQueries({ queryKey: ['student-photo'] });
          }}
          onEndReached={() => {
            if (list.hasNextPage && !list.isFetching && !list.isFetchNextPageError) void list.fetchNextPage();
          }}
          contentContainerStyle={{ paddingBottom: 32 }}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: palette.divider }} />}
          ListFooterComponent={list.isFetchingNextPage ? <Loading /> : undefined}
          ListEmptyComponent={!list.isError ? <Message
            text={search || facultyId ? 'Tidak ada mahasiswa yang cocok.' : 'Belum ada data mahasiswa.'}
            action={search || facultyId ? <Button label="Hapus pencarian dan filter" variant="outline" onPress={resetFilters} /> : null}
          /> : undefined}
          renderItem={({ item }) => (
            <Pressable accessibilityRole="button" android_ripple={{ color: palette.selected }}
              onPress={() => router.push(select ? { pathname: '/kartu/[id]', params: { id: item.id } }
                : { pathname: '/mahasiswa/[id]', params: { id: item.id } })}
              style={{ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 4 }}>
              <StoredStudentAvatar student={item} size={40} thumbnail />
              <View style={{ flex: 1, gap: 3 }}>
                <Copy>{item.name}</Copy>
                <Copy kind="caption" tone="secondary">{item.nim}{recent ? ` · ${date.format(new Date(item.createdAt))}` : ''}</Copy>
              </View>
              <AppIcon name="chevron-right" tone="secondary" />
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}

export function Faculties() {
  const { api } = useSession();
  const client = useQueryClient();
  const result = useFaculties();
  const palette = usePalette();
  const [name, setName] = useState<string>();
  const create = useMutation({
    mutationFn: (facultyName: string) => api<Faculty>('/faculties', { method: 'POST', body: { name: facultyName } }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: facultiesKey }),
        client.invalidateQueries({ queryKey: ['statistics'] }),
      ]);
      setName(undefined);
    },
  });
  const nameError = create.error instanceof ApiError ? create.error.fields.name?.[0] : undefined;
  return (
    <Screen keyboard>
      <Heading back>Fakultas</Heading>
      {name === undefined ? (
        <Button variant="tonal" icon="add" label="Tambah fakultas" onPress={() => { create.reset(); setName(''); }} />
      ) : (
        <View style={{ gap: 12 }}>
          <Field label="Nama fakultas" value={name} error={nameError} editable={!create.isPending}
            autoCapitalize="words" onChangeText={(value) => {
              if (create.isError) create.reset();
              setName(value);
            }} />
          {create.isError && !nameError && <Message text={describe(create.error)} error />}
          <Button label="Simpan fakultas" icon="save" busy={create.isPending} disabled={!name.trim()}
            onPress={() => create.mutate(name.trim())} />
          <Button label="Batal" variant="outline" disabled={create.isPending} onPress={() => setName(undefined)} />
        </View>
      )}
      {result.isPending ? <Loading /> : result.isError ? <Message text={describe(result.error)} error
        action={<Button label="Coba lagi" variant="outline" onPress={() => void result.refetch()} />} /> :
        result.data.length === 0 ? <Message text="Belum ada fakultas yang tersedia." /> :
        <View style={{ borderTopWidth: 1, borderColor: palette.divider }}>
          {result.data.map((faculty) => (
            <Pressable key={faculty.id} accessibilityRole="button" android_ripple={{ color: palette.selected }}
              onPress={() => router.navigate({ pathname: '/mahasiswa', params: { facultyId: faculty.id, sort: 'name' } })}
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, padding: 12, gap: 12, borderBottomWidth: 1, borderColor: palette.divider }}>
              <AppIcon name="account-balance" />
              <Copy style={{ flex: 1 }}>{faculty.name}</Copy>
              <AppIcon name="chevron-right" tone="secondary" />
            </Pressable>
          ))}
        </View>}
    </Screen>
  );
}

export function StudentDetail({ card = false }: { card?: boolean }) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const result = useStudent(id);
  const palette = usePalette();
  const student = result.data;
  return (
    <Screen narrow>
      <Heading back>{card ? 'Kartu Mahasiswa' : 'Detail mahasiswa'}</Heading>
      {result.isPending ? <Loading /> : result.isError ? <Message error text={describe(result.error)}
        action={<Button label="Coba lagi" variant="outline" onPress={() => void result.refetch()} />} /> : student && (
        <>
          <View style={{
            padding: 24, gap: 12, borderRadius: 16, borderWidth: 1,
            backgroundColor: card ? palette.primary : palette.surface, borderColor: card ? palette.primary : palette.divider,
          }}>
            <StoredStudentAvatar student={student} size={88} />
            <Copy kind="title" tone={card ? 'onPrimary' : 'ink'}>{student.name}</Copy>
            <Copy tone={card ? 'onPrimary' : 'secondary'}>{student.nim}</Copy>
            <Copy kind="label" tone={card ? 'onPrimary' : 'ink'}>{student.faculty.name}</Copy>
            {!card && <Copy>{genderLabel(student.gender)}</Copy>}
          </View>
          {!card && <Button label="Ubah data" icon="edit" onPress={() => router.push({ pathname: '/mahasiswa/[id]/ubah', params: { id } })} />}
        </>
      )}
    </Screen>
  );
}

type Draft = { nim: string; name: string; gender: Gender | ''; facultyId: string };

function initialDraft(student?: Student): Draft {
  return { nim: student?.nim ?? '', name: student?.name ?? '', gender: student?.gender ?? '', facultyId: student?.faculty.id ?? '' };
}

export function StudentEditor({ student }: { student?: Student }) {
  const { api, state } = useSession();
  const client = useQueryClient();
  const faculties = useFaculties();
  const [draft, setDraft] = useState(() => initialDraft(student));
  const [photo, setPhoto] = useState<string | null>();
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [photoIssue, setPhotoIssue] = useState('');
  const [baseline, setBaseline] = useState(student);
  const [latest, setLatest] = useState<Student>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [savedId, setSavedId] = useState('');
  const inFlight = useRef(false);
  const pickerInFlight = useRef(false);

  const dirty = photo !== undefined || Object.entries(draft).some(([key, value]) => initialDraft(baseline)[key as keyof Draft] !== value);
  usePreventRemove(state === 'member' && !savedId && (dirty || busy), ({ repeat }) => {
    if (inFlight.current) {
      Alert.alert('Sedang menyimpan', 'Tunggu sampai penyimpanan selesai.');
      return;
    }
    Alert.alert('Buang perubahan?', 'Data pada formulir belum tersimpan.', [
      { text: 'Kembali ke formulir', style: 'cancel' },
      { text: 'Buang', style: 'destructive', onPress: () => {
        setDraft(initialDraft(baseline));
        setPhoto(undefined);
        repeat();
      } },
    ]);
  });
  useEffect(() => {
    if (savedId) router.replace({ pathname: '/mahasiswa/[id]', params: { id: savedId } });
  }, [savedId]);

  function set<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  function changePhoto(value: string | null | undefined) {
    setPhoto(value);
    setPhotoIssue('');
    setError((previous: unknown) => previous instanceof ApiError && previous.fields.photoBase64 ? undefined : previous);
  }

  async function choosePhoto() {
    if (inFlight.current || pickerInFlight.current) return;
    pickerInFlight.current = true;
    setPickingPhoto(true);
    setPhotoIssue('');
    try {
      const selected = await pickStudentPhoto();
      if (selected !== undefined) changePhoto(selected);
    } catch {
      setPhotoIssue('Foto tidak bisa dibuka atau terlalu besar. Pilih foto lain.');
    } finally {
      pickerInFlight.current = false;
      setPickingPhoto(false);
    }
  }

  async function save() {
    if (inFlight.current || pickerInFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(undefined);
    setLatest(undefined);
    const fields = { ...draft, nim: draft.nim.trim(), name: draft.name.trim(), photoBase64: photo };
    try {
      const saved = await api<Student>(baseline ? `/students/${baseline.id}` : '/students', {
        method: baseline ? 'PATCH' : 'POST',
        body: baseline ? { ...fields, revision: baseline.revision } : fields,
      });
      client.setQueryData(['student', saved.id], saved);
      void client.invalidateQueries({ queryKey: ['students'] });
      void client.invalidateQueries({ queryKey: ['statistics'] });
      void client.invalidateQueries({ queryKey: ['report'] });
      setSavedId(saved.id);
    } catch (problem) {
      setError(problem);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function reviewLatest() {
    if (!baseline) return;
    try {
      setLatest(await api<Student>(`/students/${baseline.id}`));
    } catch (problem) {
      Alert.alert('Gagal memuat data terbaru', describe(problem));
    }
  }

  const errors = error instanceof ApiError ? error.fields : {};
  const stale = error instanceof ApiError && error.code === 'STALE_REVISION';
  const unknownSave = error instanceof ApiError && ['NETWORK', 'INVALID_RESPONSE'].includes(error.code);
  const hasPhoto = photo === undefined ? baseline?.photoRevision != null : photo !== null;
  return (
    <Screen narrow keyboard>
      <Heading back>{student ? 'Ubah mahasiswa' : 'Tambah mahasiswa'}</Heading>
      <View style={{ gap: 8, alignItems: 'flex-start' }}>
        <Copy kind="label">Foto mahasiswa (opsional)</Copy>
        {photo === undefined ? <StoredStudentAvatar student={baseline} size={88} /> :
          <StudentAvatar photo={photo} size={88} label="Pratinjau foto mahasiswa" />}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button icon="photo-library" label={hasPhoto ? 'Ganti foto' : 'Pilih foto'} variant="tonal"
            busy={pickingPhoto} disabled={busy} onPress={() => void choosePhoto()} />
          {hasPhoto && <Button label="Hapus foto" variant="outline" disabled={busy || pickingPhoto}
            onPress={() => changePhoto(baseline?.photoRevision != null ? null : undefined)} />}
          {photo !== undefined && baseline?.photoRevision != null && (
            <Button label="Pulihkan foto tersimpan" variant="outline" disabled={busy || pickingPhoto}
              onPress={() => changePhoto(undefined)} />
          )}
        </View>
        {(photoIssue || errors.photoBase64?.[0]) && <Message error text={photoIssue || errors.photoBase64[0]} />}
      </View>
      <Field label="NIM" value={draft.nim} onChangeText={(v) => set('nim', v)} keyboardType="number-pad"
        maxLength={32} error={errors.nim?.[0]} editable={!busy} />
      <Field label="Nama mahasiswa" value={draft.name} onChangeText={(v) => set('name', v)}
        autoCapitalize="words" error={errors.name?.[0]} editable={!busy} />
      <View style={{ gap: 8 }}>
        <Copy kind="label">Jenis kelamin</Copy>
        <Choices options={[{ value: 'PRIA', label: 'Pria' }, { value: 'WANITA', label: 'Wanita' }]}
          value={draft.gender} disabled={busy} onChange={(value) => set('gender', value as Gender)} />
        {errors.gender?.[0] && <Copy kind="caption" tone="error">{errors.gender[0]}</Copy>}
      </View>
      {faculties.isError ? <Message text={describe(faculties.error)} error
        action={<Button label="Coba lagi" variant="outline" onPress={() => void faculties.refetch()} />} /> :
        <Select label="Fakultas" options={(faculties.data ?? []).map((faculty) => ({ value: faculty.id, label: faculty.name }))}
          value={draft.facultyId} onChange={(value) => set('facultyId', value)} disabled={faculties.isPending || busy} error={errors.facultyId?.[0]} />}
      {!!error && !errors.photoBase64 && <Message text={unknownSave ? 'Hasil simpan belum dapat dipastikan. Periksa NIM pada daftar mahasiswa sebelum mencoba lagi.' : describe(error)} error
        action={stale && !latest ? <Button label="Lihat data terbaru" variant="outline" onPress={() => void reviewLatest()} /> : undefined} />}
      {latest && <Message text={`Data terbaru: ${latest.name} · ${latest.nim} · ${genderLabel(latest.gender)} · ${latest.faculty.name}`}
        action={<Button label="Gunakan data terbaru" variant="outline" onPress={() => {
          setBaseline(latest); setDraft(initialDraft(latest)); setPhoto(undefined); setPhotoIssue('');
          setLatest(undefined); setError(undefined);
        }} />} />}
      <Button label="Simpan" icon="save" busy={busy} onPress={() => void save()}
        disabled={pickingPhoto || !draft.nim.trim() || !draft.name.trim() || !draft.gender || !draft.facultyId || stale || (!!student && !dirty)} />
    </Screen>
  );
}

export function EditStudent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const result = useStudent(id);
  if (result.data) return <StudentEditor key={id} student={result.data} />;
  return (
    <Screen narrow>
      <Heading back>Ubah mahasiswa</Heading>
      {result.isPending ? <Loading /> : <Message error text={describe(result.error)}
        action={<Button label="Coba lagi" variant="outline" onPress={() => void result.refetch()} />} />}
    </Screen>
  );
}
