import { BottomSheet, RNHostView } from '@expo/ui';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Choices, Select } from '@/components/academic/choices';
import { useConfirm } from '@/components/academic/confirm-dialog';
import {
  ApplePressable,
  Reveal,
  SkeletonBlock,
  listItemEntering,
  listItemExiting,
  listItemLayout,
} from '@/components/academic/motion';
import { StoredStudentAvatar, StudentAvatar } from '@/components/academic/student-avatar';
import { radii, usePalette } from '@/components/academic/theme';
import {
  AppIcon,
  Button,
  Copy,
  Field,
  FilterChip,
  Heading,
  IconButton,
  IdentityPanel,
  Loading,
  Message,
  Screen,
  SearchPill,
  SegmentedControl,
  Surface,
  WebRefreshButton,
} from '@/components/academic/ui';
import {
  ApiError,
  describe,
  genderLabel,
  type Faculty,
  type Gender,
  type Statistics,
  type Student,
  type StudentPage,
} from '@/lib/api';
import { useSession } from '@/lib/session';
import { pickStudentPhoto } from '@/lib/student-photo-picker';

const date = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });
const facultiesKey = ['faculties'] as const;

export function useFaculties() {
  const { api } = useSession();
  return useQuery({
    queryKey: facultiesKey,
    queryFn: ({ signal }) => api<Faculty[]>('/faculties', { signal }),
  });
}

function useStudent(id: string) {
  const { api } = useSession();
  return useQuery({
    queryKey: ['student', id],
    enabled: !!id,
    queryFn: ({ signal }) => api<Student>(`/students/${encodeURIComponent(id)}`, { signal }),
  });
}

function StudentSkeletonList() {
  const palette = usePalette();
  return (
    <View
      style={{
        borderRadius: radii.lg,
        borderWidth: 1,
        borderColor: palette.divider,
        backgroundColor: palette.surface,
        overflow: 'hidden',
      }}
    >
      {[0, 1, 2, 3].map((idx) => (
        <View
          key={idx}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingVertical: 14,
            paddingHorizontal: 16,
            borderBottomWidth: idx < 3 ? 1 : 0,
            borderBottomColor: palette.divider,
          }}
        >
          <SkeletonBlock width={48} height={48} radius={24} />
          <View style={{ flex: 1, gap: 6 }}>
            <SkeletonBlock height={15} width="65%" />
            <SkeletonBlock height={12} width="40%" />
          </View>
        </View>
      ))}
    </View>
  );
}

export function StudentList({ select = false }: { select?: boolean }) {
  const { facultyId, sort, focus } = useLocalSearchParams<{
    facultyId?: string;
    sort?: string;
    focus?: string;
  }>();
  const recent = sort === 'recent';
  const { api } = useSession();
  const client = useQueryClient();
  const faculties = useFaculties();
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const wide = width >= 600;
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const searchInput = useRef<ComponentRef<typeof TextInput>>(null);
  const resultsList = useRef<FlatList<Student>>(null);
  const lastFocus = useRef<string>(undefined);

  useFocusEffect(
    useCallback(() => {
      if (!focus || focus === lastFocus.current) return;
      resultsList.current?.scrollToOffset({ offset: 0, animated: false });
      const frame = requestAnimationFrame(() => {
        if (!searchInput.current) return;
        searchInput.current.focus();
        lastFocus.current = focus;
      });
      return () => cancelAnimationFrame(frame);
    }, [focus]),
  );

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 260);
    return () => clearTimeout(timer);
  }, [text]);

  const list = useInfiniteQuery({
    queryKey: ['students', 'list', facultyId ?? '', recent, search],
    initialPageParam: 1,
    queryFn: ({ signal, pageParam }) => {
      const params = new URLSearchParams({ page: String(pageParam) });
      if (facultyId) params.set('facultyId', facultyId);
      if (search) params.set('q', search);
      if (recent) params.set('sort', 'recent');
      return api<StudentPage>(`/students?${params}`, { signal });
    },
    getNextPageParam: (last) =>
      last.page * last.pageSize < last.total ? last.page + 1 : undefined,
  });

  const unique = new Map(
    list.data?.pages.flatMap((page) => page.items.map((item) => [item.id, item] as const)),
  );
  const rows = [...unique.values()];
  const title = select ? 'Kartu Mahasiswa' : recent ? 'Riwayat Pendataan' : 'Data Mahasiswa';
  const resetFilters = () => {
    setText('');
    setSearch('');
    if (facultyId) router.setParams({ facultyId: '' });
  };

  return (
    <Screen scroll={false} tabInset={!select}>
      <FlatList
        ref={resultsList}
        data={rows}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: !select && !wide ? 116 : 36 }}
        ListHeaderComponent={
          <View style={{ gap: 14, paddingBottom: 14 }}>
            <Heading
              back={select}
              action={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <WebRefreshButton
                    busy={list.isFetching}
                    label="Muat ulang daftar mahasiswa"
                    onPress={() => void list.refetch()}
                  />
                  {!select && (
                    <Button
                      icon="add"
                      label="Tambah"
                      onPress={() => router.push('/mahasiswa/tambah')}
                    />
                  )}
                </View>
              }
            >
              {title}
            </Heading>

            <SearchPill
              inputRef={searchInput}
              value={text}
              onChangeText={setText}
              placeholder="Nama atau NIM"
              accessibilityLabel="Cari mahasiswa"
            />

            {!select && (
              <SegmentedControl
                accessibilityLabel="Urutan daftar mahasiswa"
                value={recent ? 'recent' : 'name'}
                options={[
                  { value: 'name', label: 'Urutan nama', icon: 'sort-by-alpha' },
                  { value: 'recent', label: 'Terbaru', icon: 'schedule' },
                ]}
                onChange={(next) => router.setParams({ sort: next })}
              />
            )}

            {(faculties.data?.length ?? 0) > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
              >
                <FilterChip
                  label="Semua"
                  selected={!facultyId}
                  onPress={() => router.setParams({ facultyId: '' })}
                />
                {faculties.data?.map((faculty) => (
                  <FilterChip
                    key={faculty.id}
                    label={faculty.name}
                    selected={facultyId === faculty.id}
                    onPress={() =>
                      router.setParams({
                        facultyId: facultyId === faculty.id ? '' : faculty.id,
                      })
                    }
                  />
                ))}
              </ScrollView>
            )}

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              {list.data ? (
                <Copy kind="captionStrong" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>
                  {list.data.pages[0]?.total ?? 0} mahasiswa
                </Copy>
              ) : (
                <View />
              )}
              {(!!facultyId || !!search) && (
                <ApplePressable
                  accessibilityRole="button"
                  accessibilityLabel="Hapus filter"
                  onPress={resetFilters}
                  scaleTo={0.95}
                  contentStyle={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 6 }}
                >
                  <Copy kind="captionStrong" tone="primary">
                    Hapus filter
                  </Copy>
                </ApplePressable>
              )}
            </View>

            {list.isError && (
              <Message
                error
                text={describe(list.error)}
                action={
                  <Button
                    label="Coba lagi"
                    variant="outline"
                    onPress={() =>
                      void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())
                    }
                  />
                }
              />
            )}
          </View>
        }
        refreshing={list.isRefetching && !list.isFetchingNextPage}
        onRefresh={() => {
          void list.refetch();
          void client.invalidateQueries({ queryKey: ['student-photo'] });
        }}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetching && !list.isFetchNextPageError) {
            void list.fetchNextPage();
          }
        }}
        ItemSeparatorComponent={() => (
          <View
            style={{
              height: 1,
              backgroundColor: palette.divider,
              marginLeft: 76,
            }}
          />
        )}
        ListFooterComponent={list.isFetchingNextPage ? <Loading /> : undefined}
        ListEmptyComponent={
          list.isPending ? (
            <StudentSkeletonList />
          ) : !list.isError ? (
            <Message
              text={
                search || facultyId
                  ? 'Tidak ada mahasiswa yang cocok.'
                  : 'Belum ada data mahasiswa.'
              }
              action={
                search || facultyId ? (
                  <Button
                    label="Hapus pencarian dan filter"
                    variant="outline"
                    onPress={resetFilters}
                  />
                ) : !select ? (
                  <Button
                    label="Tambah mahasiswa"
                    variant="tonal"
                    icon="add"
                    onPress={() => router.push('/mahasiswa/tambah')}
                  />
                ) : null
              }
            />
          ) : undefined
        }
        renderItem={({ item, index }) => {
          const isFirst = index === 0;
          const isLast = index === rows.length - 1;
          return (
            <ApplePressable
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, NIM ${item.nim}, ${item.faculty.name}`}
              onPress={() =>
                router.push(
                  select
                    ? { pathname: '/kartu/[id]', params: { id: item.id } }
                    : { pathname: '/mahasiswa/[id]', params: { id: item.id } },
                )
              }
              scaleTo={0.98}
              contentStyle={{
                minHeight: 78,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingVertical: 13,
                paddingHorizontal: 16,
                backgroundColor: palette.surface,
                borderColor: palette.divider,
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderTopWidth: isFirst ? 1 : 0,
                borderBottomWidth: isLast ? 1 : 0,
                borderTopLeftRadius: isFirst ? radii.lg : 0,
                borderTopRightRadius: isFirst ? radii.lg : 0,
                borderBottomLeftRadius: isLast ? radii.lg : 0,
                borderBottomRightRadius: isLast ? radii.lg : 0,
              }}
            >
              <StoredStudentAvatar student={item} size={48} thumbnail />
              <View style={{ flex: 1, gap: 3 }}>
                <Copy kind="bodyStrong">{item.name}</Copy>
                <Copy
                  kind="caption"
                  tone="secondary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {item.nim} · {item.faculty.name}
                </Copy>
                {recent && (
                  <Copy kind="fine" tone="secondary">
                    Dicatat {date.format(new Date(item.createdAt))}
                  </Copy>
                )}
              </View>
              <AppIcon name="chevron-right" size={20} tone="secondary" />
            </ApplePressable>
          );
        }}
      />
    </Screen>
  );
}

export function Faculties() {
  const { api } = useSession();
  const client = useQueryClient();
  const result = useFaculties();
  const stats = useQuery({
    queryKey: ['statistics'],
    queryFn: ({ signal }) => api<Statistics>('/students/statistics', { signal }),
  });
  const palette = usePalette();
  const [name, setName] = useState<string>();
  const [managing, setManaging] = useState<Faculty | null>(null);
  const [sheetStep, setSheetStep] = useState<'menu' | 'edit' | 'delete'>('menu');
  const [editName, setEditName] = useState('');
  const [reassignTo, setReassignTo] = useState('');

  const invalidateAcademic = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: facultiesKey }),
      client.invalidateQueries({ queryKey: ['statistics'] }),
      client.invalidateQueries({ queryKey: ['students'] }),
      client.invalidateQueries({ queryKey: ['student'] }),
      client.invalidateQueries({ queryKey: ['report'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (facultyName: string) =>
      api<Faculty>('/faculties', { method: 'POST', body: { name: facultyName } }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: facultiesKey }),
        client.invalidateQueries({ queryKey: ['statistics'] }),
      ]);
      setName(undefined);
    },
  });

  const updateFaculty = useMutation({
    mutationFn: ({ id, facultyName }: { id: string; facultyName: string }) =>
      api<Faculty>(`/faculties/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: { name: facultyName },
      }),
    onSuccess: async () => {
      await invalidateAcademic();
      setManaging(null);
      setSheetStep('menu');
      setEditName('');
    },
  });

  const removeFaculty = useMutation({
    mutationFn: ({ id, reassignToFacultyId }: { id: string; reassignToFacultyId?: string }) =>
      api<void>(
        `/faculties/${encodeURIComponent(id)}${
          reassignToFacultyId
            ? `?reassignToFacultyId=${encodeURIComponent(reassignToFacultyId)}`
            : ''
        }`,
        { method: 'DELETE' },
      ),
    onSuccess: async () => {
      await invalidateAcademic();
      setManaging(null);
      setSheetStep('menu');
      setReassignTo('');
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'FACULTY_IN_USE') {
        void client.invalidateQueries({ queryKey: ['statistics'] });
        void stats.refetch();
      }
    },
  });

  const sheetBusy = updateFaculty.isPending || removeFaculty.isPending;

  const openManage = (faculty: Faculty) => {
    updateFaculty.reset();
    removeFaculty.reset();
    setManaging(faculty);
    setEditName(faculty.name);
    setReassignTo('');
    setSheetStep('menu');
  };

  const closeManage = useCallback(() => {
    if (sheetBusy) return;
    setManaging(null);
    setSheetStep('menu');
    setReassignTo('');
  }, [sheetBusy]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !managing || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeManage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [managing, closeManage]);

  const nameError = create.error instanceof ApiError ? create.error.fields.name?.[0] : undefined;
  const editNameError =
    updateFaculty.error instanceof ApiError ? updateFaculty.error.fields.name?.[0] : undefined;
  const counts = new Map(
    (stats.data?.byFaculty ?? []).map((entry) => [entry.faculty.id, entry.count] as const),
  );
  const managingCount = managing ? counts.get(managing.id) ?? 0 : 0;
  const otherFaculties = managing
    ? (result.data ?? []).filter((item) => item.id !== managing.id)
    : [];

  return (
    <Screen keyboard>
      <Heading
        back
        subtitle="Pilih fakultas untuk membuka daftar mahasiswanya."
        action={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <WebRefreshButton
              busy={result.isFetching || stats.isFetching}
              label="Muat ulang daftar fakultas"
              onPress={() => {
                void result.refetch();
                void stats.refetch();
              }}
            />
            {name === undefined && (
              <Button
                icon="add"
                label="Tambah fakultas"
                onPress={() => {
                  create.reset();
                  setName('');
                }}
              />
            )}
          </View>
        }
      >
        Fakultas
      </Heading>

      {name !== undefined && (
        <Reveal>
          <Surface>
            <Copy kind="heading">Fakultas baru</Copy>
            <Field
              label="Nama fakultas"
              value={name}
              error={nameError}
              editable={!create.isPending}
              autoCapitalize="words"
              placeholder="Contoh: Sains dan Teknologi"
              onChangeText={(value) => {
                if (create.isError) create.reset();
                setName(value);
              }}
            />
            {create.isError && !nameError && <Message text={describe(create.error)} error />}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Button
                label="Simpan fakultas"
                icon="save"
                busy={create.isPending}
                disabled={!name.trim()}
                onPress={() => create.mutate(name.trim())}
                style={{ flex: 1, minWidth: 160 }}
              />
              <Button
                label="Batal"
                variant="outline"
                disabled={create.isPending}
                onPress={() => setName(undefined)}
              />
            </View>
          </Surface>
        </Reveal>
      )}

      {result.isPending ? (
        <Loading />
      ) : result.isError ? (
        <Message
          text={describe(result.error)}
          error
          action={
            <Button
              label="Coba lagi"
              variant="outline"
              onPress={() => void result.refetch()}
            />
          }
        />
      ) : result.data.length === 0 ? (
        <Message text="Belum ada fakultas yang tersedia." />
      ) : (
        <Animated.View
          layout={listItemLayout}
          style={{
            overflow: 'hidden',
            borderRadius: radii.lg,
            borderWidth: 1,
            borderColor: palette.divider,
            backgroundColor: palette.surface,
          }}
        >
          {result.data.map((faculty, index) => {
            const count = counts.get(faculty.id);
            return (
              <Animated.View
                key={faculty.id}
                layout={listItemLayout}
                entering={listItemEntering}
                exiting={listItemExiting}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderBottomWidth: index < result.data.length - 1 ? 1 : 0,
                  borderColor: palette.divider,
                  backgroundColor: palette.surface,
                }}
              >
                <ApplePressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    count !== undefined
                      ? `${faculty.name}, ${count} mahasiswa`
                      : faculty.name
                  }
                  onPress={() =>
                    router.navigate({
                      pathname: '/mahasiswa',
                      params: { facultyId: faculty.id, sort: 'name' },
                    })
                  }
                  scaleTo={0.98}
                  style={{ flex: 1 }}
                  contentStyle={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    minHeight: 72,
                    paddingLeft: 16,
                    paddingRight: 8,
                    paddingVertical: 14,
                    gap: 12,
                  }}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      backgroundColor: palette.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AppIcon name="account-balance" size={20} tone="primary" />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Copy kind="bodyStrong">{faculty.name}</Copy>
                    {count !== undefined && (
                      <Copy
                        kind="caption"
                        tone="secondary"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {count} mahasiswa
                      </Copy>
                    )}
                  </View>
                </ApplePressable>
                <ApplePressable
                  accessibilityRole="button"
                  accessibilityLabel={`Kelola ${faculty.name}`}
                  onPress={() => openManage(faculty)}
                  scaleTo={0.9}
                  highlightRadius={24}
                  contentStyle={{
                    width: 48,
                    height: 48,
                    marginRight: 6,
                    borderRadius: 24,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AppIcon name="more-vert" size={22} tone="secondary" />
                </ApplePressable>
              </Animated.View>
            );
          })}
        </Animated.View>
      )}

      <BottomSheet
        isPresented={!!managing}
        onDismiss={closeManage}
        containerColor={palette.surface}
        contentPadding={0}
        showDragIndicator
        shouldDismissOnBackPress={!sheetBusy}
        shouldDismissOnClickOutside={!sheetBusy}
      >
        <RNHostView matchContents={{ vertical: true }} style={{ width: '100%' }}>
          <View
            style={{
              width: '100%',
              backgroundColor: palette.surface,
              paddingHorizontal: 20,
              paddingTop: 4,
              paddingBottom: 28,
              gap: 16,
            }}
          >
            {managing && sheetStep === 'menu' && (
                <View style={{ gap: 14 }}>
                  <View style={{ gap: 3 }}>
                    <Copy kind="heading">{managing.name}</Copy>
                    <Copy
                      kind="caption"
                      tone="secondary"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {managingCount} mahasiswa terdaftar
                    </Copy>
                  </View>

                  <View
                    style={{
                      borderRadius: radii.lg,
                      borderWidth: 1,
                      borderColor: palette.divider,
                      overflow: 'hidden',
                      backgroundColor: palette.surfaceSubtle,
                    }}
                  >
                    <ApplePressable
                      accessibilityRole="button"
                      accessibilityLabel="Ubah nama fakultas"
                      onPress={() => {
                        updateFaculty.reset();
                        setEditName(managing.name);
                        setSheetStep('edit');
                      }}
                      scaleTo={0.98}
                      contentStyle={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        minHeight: 56,
                        paddingHorizontal: 16,
                        gap: 12,
                        borderBottomWidth: 1,
                        borderColor: palette.divider,
                      }}
                    >
                      <AppIcon name="edit" size={20} tone="primary" />
                      <Copy kind="bodyStrong" style={{ flex: 1 }}>
                        Ubah nama fakultas
                      </Copy>
                      <AppIcon name="chevron-right" size={20} tone="secondary" />
                    </ApplePressable>

                    <ApplePressable
                      accessibilityRole="button"
                      accessibilityLabel="Hapus fakultas"
                      onPress={() => {
                        removeFaculty.reset();
                        setReassignTo('');
                        setSheetStep('delete');
                      }}
                      scaleTo={0.98}
                      highlightTone="none"
                      contentStyle={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        minHeight: 56,
                        paddingHorizontal: 16,
                        gap: 12,
                      }}
                    >
                      <AppIcon name="delete-outline" size={20} tone="error" />
                      <Copy kind="bodyStrong" tone="error" style={{ flex: 1 }}>
                        Hapus fakultas
                      </Copy>
                      <AppIcon name="chevron-right" size={20} tone="error" />
                    </ApplePressable>
                  </View>
                </View>
              )}

              {managing && sheetStep === 'edit' && (
                <View style={{ gap: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <IconButton
                      name="arrow-back"
                      label="Kembali ke menu fakultas"
                      onPress={() => {
                        if (!sheetBusy) setSheetStep('menu');
                      }}
                    />
                    <Copy kind="heading" style={{ flex: 1 }}>
                      Ubah nama fakultas
                    </Copy>
                  </View>
                  <Field
                    label="Nama fakultas"
                    value={editName}
                    error={editNameError}
                    editable={!updateFaculty.isPending}
                    autoCapitalize="words"
                    placeholder="Contoh: Sains dan Teknologi"
                    onChangeText={(value) => {
                      if (updateFaculty.isError) updateFaculty.reset();
                      setEditName(value);
                    }}
                  />
                  {updateFaculty.isError && !editNameError && (
                    <Message text={describe(updateFaculty.error)} error />
                  )}
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Button
                      label="Simpan perubahan"
                      icon="save"
                      busy={updateFaculty.isPending}
                      disabled={!editName.trim() || editName.trim() === managing.name}
                      onPress={() =>
                        updateFaculty.mutate({ id: managing.id, facultyName: editName.trim() })
                      }
                      style={{ flex: 1 }}
                    />
                    <Button
                      label="Batal"
                      variant="outline"
                      disabled={updateFaculty.isPending}
                      onPress={closeManage}
                    />
                  </View>
                </View>
              )}

              {managing && sheetStep === 'delete' && (
                <View style={{ gap: 14 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <IconButton
                      name="arrow-back"
                      label="Kembali ke menu fakultas"
                      onPress={() => {
                        if (!sheetBusy) setSheetStep('menu');
                      }}
                    />
                    <Copy kind="heading" style={{ flex: 1 }}>
                      Hapus fakultas
                    </Copy>
                  </View>

                  {managingCount > 0 && otherFaculties.length === 0 ? (
                    <>
                      <Message
                        error
                        text="Tambahkan fakultas lain terlebih dahulu sebelum menghapus fakultas terakhir yang masih memiliki mahasiswa."
                      />
                      <Button label="Tutup" variant="outline" onPress={closeManage} />
                    </>
                  ) : managingCount > 0 ? (
                    <>
                      <Message
                        text={`${managingCount} mahasiswa pada ${managing.name} akan dipindahkan ke fakultas tujuan sebelum fakultas ini dihapus.`}
                      />
                      <View style={{ gap: 8 }}>
                        <Copy kind="captionStrong">Pilih fakultas tujuan</Copy>
                        <ScrollView
                          style={{ maxHeight: 240 }}
                          keyboardShouldPersistTaps="handled"
                          nestedScrollEnabled
                        >
                          <Choices
                            options={otherFaculties.map((item) => ({
                              value: item.id,
                              label: item.name,
                            }))}
                            value={reassignTo}
                            disabled={removeFaculty.isPending}
                            onChange={(next) => {
                              if (removeFaculty.isError) removeFaculty.reset();
                              setReassignTo(next);
                            }}
                          />
                        </ScrollView>
                      </View>
                      {removeFaculty.isError && (
                        <Message text={describe(removeFaculty.error)} error />
                      )}
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <Button
                          label="Pindahkan & hapus"
                          icon="delete-outline"
                          variant="danger"
                          busy={removeFaculty.isPending}
                          disabled={!reassignTo}
                          onPress={() =>
                            removeFaculty.mutate({
                              id: managing.id,
                              reassignToFacultyId: reassignTo,
                            })
                          }
                          style={{ flex: 1 }}
                        />
                        <Button
                          label="Batal"
                          variant="outline"
                          disabled={removeFaculty.isPending}
                          onPress={closeManage}
                        />
                      </View>
                    </>
                  ) : (
                    <>
                      <Copy kind="body" tone="secondary">
                        Fakultas {managing.name} belum memiliki mahasiswa dan akan dihapus permanen.
                      </Copy>
                      {removeFaculty.isError && (
                        <Message text={describe(removeFaculty.error)} error />
                      )}
                      <View style={{ flexDirection: 'row', gap: 10 }}>
                        <Button
                          label="Hapus fakultas"
                          icon="delete-outline"
                          variant="danger"
                          busy={removeFaculty.isPending}
                          onPress={() => removeFaculty.mutate({ id: managing.id })}
                          style={{ flex: 1 }}
                        />
                        <Button
                          label="Batal"
                          variant="outline"
                          disabled={removeFaculty.isPending}
                          onPress={closeManage}
                        />
                      </View>
                    </>
                  )}
                </View>
              )}
          </View>
        </RNHostView>
      </BottomSheet>
    </Screen>
  );
}

/** Generate deterministic bar widths from NIM digits for an Apple Wallet–style back card strip. */
function nimBars(nim: string): number[] {
  const digits = nim.replace(/\D/g, '') || '0123456789';
  const result: number[] = [];
  for (let i = 0; i < 28; i++) {
    const code = digits.charCodeAt(i % digits.length) - 48;
    result.push((code % 4) + 1);
  }
  return result;
}

function FlipStudentCard({ student }: { student: Student }) {
  const palette = usePalette();
  const progress = useSharedValue(0);
  const [flipped, setFlipped] = useState(false);

  const toggle = () => {
    const next = flipped ? 0 : 1;
    setFlipped(!flipped);
    progress.set(
      withTiming(next, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  };

  const frontStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(progress.value, [0, 1], [0, 180]);
    const opacity = interpolate(progress.value, [0, 0.49, 0.5, 1], [1, 1, 0, 0]);
    return {
      opacity,
      transform: [{ perspective: 1100 }, { rotateY: `${rotateY}deg` }],
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(progress.value, [0, 1], [180, 360]);
    const opacity = interpolate(progress.value, [0, 0.49, 0.5, 1], [0, 0, 1, 1]);
    return {
      opacity,
      transform: [{ perspective: 1100 }, { rotateY: `${rotateY}deg` }],
    };
  });

  const bars = nimBars(student.nim);

  return (
    <View style={{ gap: 16 }}>
      <ApplePressable
        accessibilityRole="button"
        accessibilityLabel={
          flipped
            ? `Sisi belakang kartu ${student.name}. Ketuk untuk melihat sisi depan.`
            : `Kartu mahasiswa ${student.name}, NIM ${student.nim}, ${student.faculty.name}. Ketuk untuk membalik.`
        }
        onPress={toggle}
        scaleTo={0.97}
      >
        <View style={{ minHeight: 336 }}>
          {/* Front Face */}
          <Animated.View
            style={[
              styles.idFace,
              {
                backgroundColor: palette.idCard,
                borderColor: palette.idCardBorder,
              },
              frontStyle,
            ]}
          >
            <Image
              source={require('@/assets/images/academic-banner-still.png')}
              style={styles.idArtwork}
              contentFit="cover"
              contentPosition="right center"
              accessible={false}
            />
            <View style={styles.idTopRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
                <View
                  style={{
                    padding: 5,
                    borderRadius: 10,
                    backgroundColor: '#FFFFFF',
                    borderWidth: 1,
                    borderColor: 'rgba(255,255,255,0.22)',
                  }}
                >
                  <Image
                    source={require('@/assets/images/ubd-emblem.png')}
                    style={{ width: 24, height: 24 }}
                    contentFit="contain"
                    accessible={false}
                  />
                </View>
                <Copy kind="label" tone="idCardInk" style={{ flexShrink: 1 }}>
                  Universitas Buddhi Dharma
                </Copy>
              </View>
              <View style={styles.idStatusPill}>
                <View style={styles.idStatusDot} />
                <Copy kind="fine" tone="idCardInk" style={{ fontFamily: 'Inter_600SemiBold' }}>
                  ID
                </Copy>
              </View>
            </View>

            <View style={{ gap: 16, flex: 1, justifyContent: 'center' }}>
              <StoredStudentAvatar student={student} size={84} onDarkCard />
              <View style={{ gap: 4 }}>
                <Copy kind="title" tone="idCardInk">
                  {student.name}
                </Copy>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingTop: 2 }}>
                  <View style={[styles.nimBadge, { backgroundColor: palette.idCardElevated, borderColor: palette.idCardBorder }]}>
                    <Copy
                      kind="captionStrong"
                      tone="idCardInk"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      NIM {student.nim}
                    </Copy>
                  </View>
                </View>
                <Copy kind="body" tone="idCardMuted" style={{ paddingTop: 2 }}>
                  {student.faculty.name}
                </Copy>
              </View>
            </View>

            <View style={[styles.idFooter, { borderTopColor: palette.idCardBorder }]}>
              <Copy kind="fine" tone="idCardMuted">
                Kartu referensi internal
              </Copy>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <AppIcon name="flip" size={16} tone="idCardAction" />
                <Copy kind="fine" tone="idCardAction" style={{ fontFamily: 'Inter_600SemiBold' }}>
                  Balik
                </Copy>
              </View>
            </View>
          </Animated.View>

          {/* Back Face */}
          <Animated.View
            style={[
              styles.idFace,
              styles.idBack,
              {
                backgroundColor: palette.idCardElevated,
                borderColor: palette.idCardBorder,
              },
              backStyle,
            ]}
          >
            <View style={styles.idTopRow}>
              <Copy kind="heading" tone="idCardInk">
                Identitas Akademik
              </Copy>
              <View
                style={{
                  padding: 5,
                  borderRadius: 10,
                  backgroundColor: '#FFFFFF',
                }}
              >
                <Image
                  source={require('@/assets/images/ubd-emblem.png')}
                  style={{ width: 24, height: 24 }}
                  contentFit="contain"
                  accessible={false}
                />
              </View>
            </View>

            <View style={styles.backGrid}>
              {[
                ['NIM', student.nim],
                ['Jenis kelamin', genderLabel(student.gender)],
                ['Fakultas', student.faculty.name],
                ['Dicatat', date.format(new Date(student.createdAt))],
              ].map(([label, value]) => (
                <View key={label} style={[styles.backCell, { borderColor: palette.idCardBorder }]}>
                  <Copy kind="fine" tone="idCardMuted">
                    {label}
                  </Copy>
                  <Copy
                    kind="label"
                    tone="idCardInk"
                    style={label === 'NIM' ? { fontVariant: ['tabular-nums'] } : undefined}
                  >
                    {value}
                  </Copy>
                </View>
              ))}
            </View>

            <View style={{ gap: 10 }}>
              <View
                accessible={false}
                style={[styles.barStrip, { backgroundColor: palette.idCard, borderColor: palette.idCardBorder }]}
              >
                {bars.map((w, i) => (
                  <View
                    key={i}
                    style={{
                      width: w,
                      height: i % 5 === 0 ? 30 : 24,
                      borderRadius: 1,
                      backgroundColor: i % 7 === 0 ? palette.idCardAction : 'rgba(255,255,255,0.72)',
                    }}
                  />
                ))}
              </View>
              <View style={styles.idTopRow}>
                <Copy
                  kind="fine"
                  tone="idCardMuted"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {student.nim}
                </Copy>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AppIcon name="flip" size={16} tone="idCardAction" />
                  <Copy kind="fine" tone="idCardAction" style={{ fontFamily: 'Inter_600SemiBold' }}>
                    Depan
                  </Copy>
                </View>
              </View>
            </View>
          </Animated.View>
        </View>
      </ApplePressable>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button
          label={flipped ? 'Lihat sisi depan' : 'Balik sisi kartu'}
          icon="flip"
          variant="tonal"
          onPress={toggle}
          style={{ flex: 1, minWidth: 160 }}
        />
        <Button
          label="Buka detail"
          icon="person-outline"
          variant="outline"
          onPress={() => router.push({ pathname: '/mahasiswa/[id]', params: { id: student.id } })}
        />
      </View>
    </View>
  );
}

export function StudentDetail({ card = false }: { card?: boolean }) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const palette = usePalette();
  const result = useStudent(id);
  const student = result.data;

  return (
    <Screen narrow>
      <Heading back>{card ? 'Kartu Mahasiswa' : 'Detail mahasiswa'}</Heading>
      {result.isPending ? (
        <Loading />
      ) : result.isError ? (
        <Message
          error
          text={describe(result.error)}
          action={
            <Button
              label="Coba lagi"
              variant="outline"
              onPress={() => void result.refetch()}
            />
          }
        />
      ) : (
        student && (
          <>
            {card ? (
              <FlipStudentCard student={student} />
            ) : (
              <>
                <IdentityPanel style={{ alignItems: 'flex-start', gap: 16 }}>
                  <StoredStudentAvatar student={student} size={92} inverse />
                  <View style={{ gap: 6 }}>
                    <Copy kind="title" tone="onPanel">
                      {student.name}
                    </Copy>
                    <View
                      style={[
                        styles.nimBadge,
                        {
                          alignSelf: 'flex-start',
                          backgroundColor: palette.panelElevated,
                          borderColor: palette.panelBorder,
                        },
                      ]}
                    >
                      <Copy
                        kind="captionStrong"
                        tone="onPanel"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        NIM {student.nim}
                      </Copy>
                    </View>
                    <Copy kind="body" tone="panelMuted">
                      {student.faculty.name}
                    </Copy>
                  </View>
                </IdentityPanel>

                <Surface style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
                  {[
                    ['NIM', student.nim],
                    ['Fakultas', student.faculty.name],
                    ['Jenis kelamin', genderLabel(student.gender)],
                    ['Tanggal dicatat', date.format(new Date(student.createdAt))],
                  ].map(([label, value], idx, arr) => (
                    <View
                      key={label}
                      style={{
                        paddingHorizontal: 18,
                        paddingVertical: 14,
                        gap: 3,
                        borderBottomWidth: idx < arr.length - 1 ? 1 : 0,
                        borderBottomColor: palette.divider,
                      }}
                    >
                      <Copy kind="caption" tone="secondary">
                        {label}
                      </Copy>
                      <Copy
                        kind="bodyStrong"
                        style={label === 'NIM' ? { fontVariant: ['tabular-nums'] } : undefined}
                      >
                        {value}
                      </Copy>
                    </View>
                  ))}
                </Surface>

                <View style={{ gap: 10 }}>
                  <Button
                    label="Ubah data"
                    icon="edit"
                    onPress={() =>
                      router.push({ pathname: '/mahasiswa/[id]/ubah', params: { id } })
                    }
                  />
                  <Button
                    label="Lihat Kartu Mahasiswa"
                    icon="badge"
                    variant="outline"
                    onPress={() => router.push({ pathname: '/kartu/[id]', params: { id } })}
                  />
                </View>
              </>
            )}
          </>
        )
      )}
    </Screen>
  );
}

type Draft = { nim: string; name: string; gender: Gender | ''; facultyId: string };

function initialDraft(student?: Student): Draft {
  return {
    nim: student?.nim ?? '',
    name: student?.name ?? '',
    gender: student?.gender ?? '',
    facultyId: student?.faculty.id ?? '',
  };
}

export function StudentEditor({ student }: { student?: Student }) {
  const { api, state } = useSession();
  const confirm = useConfirm();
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

  const dirty =
    photo !== undefined ||
    Object.entries(draft).some(
      ([key, value]) => initialDraft(baseline)[key as keyof Draft] !== value,
    );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (state !== 'member' || savedId || (!dirty && !busy)) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [busy, dirty, savedId, state]);

  usePreventRemove(state === 'member' && !savedId && (dirty || busy), ({ repeat }) => {
    if (inFlight.current) {
      void confirm({
        title: 'Sedang menyimpan',
        message: 'Tunggu sampai penyimpanan selesai.',
        confirmLabel: 'Mengerti',
        singleAction: true,
      });
      return;
    }
    void confirm({
      title: 'Buang perubahan?',
      message: 'Data pada formulir belum tersimpan.',
      cancelLabel: 'Kembali ke formulir',
      confirmLabel: 'Buang',
      destructive: true,
    }).then((discard) => {
      if (discard) {
        setDraft(initialDraft(baseline));
        setPhoto(undefined);
        repeat();
      }
    });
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
    setError((previous: unknown) =>
      previous instanceof ApiError && previous.fields.photoBase64 ? undefined : previous,
    );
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
    const fields = {
      ...draft,
      nim: draft.nim.trim(),
      name: draft.name.trim(),
      photoBase64: photo,
    };
    try {
      const saved = await api<Student>(
        baseline ? `/students/${baseline.id}` : '/students',
        {
          method: baseline ? 'PATCH' : 'POST',
          body: baseline ? { ...fields, revision: baseline.revision } : fields,
        },
      );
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
      void confirm({
        title: 'Gagal memuat data terbaru',
        message: describe(problem),
        confirmLabel: 'Mengerti',
        singleAction: true,
      });
    }
  }

  const errors = error instanceof ApiError ? error.fields : {};
  const stale = error instanceof ApiError && error.code === 'STALE_REVISION';
  const unknownSave =
    error instanceof ApiError && ['NETWORK', 'INVALID_RESPONSE'].includes(error.code);
  const hasPhoto = photo === undefined ? baseline?.photoRevision != null : photo !== null;

  return (
    <Screen narrow keyboard>
      <Heading back>{student ? 'Ubah mahasiswa' : 'Tambah mahasiswa'}</Heading>

      <Surface style={{ alignItems: 'center', gap: 14 }}>
        <View style={{ alignSelf: 'stretch' }}>
          <Copy kind="heading">Foto mahasiswa</Copy>
          {!hasPhoto && (
            <Copy kind="caption" tone="secondary">
              Foto bersifat opsional.
            </Copy>
          )}
        </View>
        {photo === undefined ? (
          <StoredStudentAvatar student={baseline} size={96} />
        ) : (
          <StudentAvatar photo={photo} size={96} label="Pratinjau foto mahasiswa" />
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
          <Button
            icon="photo-library"
            label={hasPhoto ? 'Ganti foto' : 'Pilih foto'}
            variant="tonal"
            busy={pickingPhoto}
            disabled={busy}
            onPress={() => void choosePhoto()}
          />
          {hasPhoto && (
            <Button
              label="Hapus foto"
              variant="outline"
              disabled={busy || pickingPhoto}
              onPress={() =>
                changePhoto(baseline?.photoRevision != null ? null : undefined)
              }
            />
          )}
          {photo !== undefined && baseline?.photoRevision != null && (
            <Button
              label="Pulihkan foto tersimpan"
              variant="pearl"
              disabled={busy || pickingPhoto}
              onPress={() => changePhoto(undefined)}
            />
          )}
        </View>
        {(photoIssue || errors.photoBase64?.[0]) && (
          <View style={{ alignSelf: 'stretch' }}>
            <Message error text={photoIssue || errors.photoBase64[0]} />
          </View>
        )}
      </Surface>

      <Surface>
        <Copy kind="heading">Identitas mahasiswa</Copy>
        <Field
          label="NIM"
          icon="badge"
          placeholder="Contoh: 002026010001"
          value={draft.nim}
          onChangeText={(v) => set('nim', v)}
          keyboardType="number-pad"
          maxLength={32}
          error={errors.nim?.[0]}
          editable={!busy}
        />
        <Field
          label="Nama mahasiswa"
          icon="person-outline"
          placeholder="Nama lengkap sesuai data kampus"
          value={draft.name}
          onChangeText={(v) => set('name', v)}
          autoCapitalize="words"
          error={errors.name?.[0]}
          editable={!busy}
        />
        <View style={{ gap: 8 }}>
          <Copy kind="captionStrong" tone={errors.gender?.[0] ? 'error' : 'ink'}>
            Jenis kelamin
          </Copy>
          <Choices
            horizontal
            options={[
              { value: 'PRIA', label: 'Pria' },
              { value: 'WANITA', label: 'Wanita' },
            ]}
            value={draft.gender}
            disabled={busy}
            onChange={(value) => set('gender', value as Gender)}
          />
          {errors.gender?.[0] && (
            <Copy kind="caption" tone="error">
              {errors.gender[0]}
            </Copy>
          )}
        </View>
        {faculties.isError ? (
          <Message
            text={describe(faculties.error)}
            error
            action={
              <Button
                label="Coba lagi"
                variant="outline"
                onPress={() => void faculties.refetch()}
              />
            }
          />
        ) : (
          <Select
            label="Fakultas"
            options={(faculties.data ?? []).map((faculty) => ({
              value: faculty.id,
              label: faculty.name,
            }))}
            value={draft.facultyId}
            onChange={(value) => set('facultyId', value)}
            disabled={faculties.isPending || busy}
            error={errors.facultyId?.[0]}
          />
        )}
      </Surface>

      {!!error && !errors.photoBase64 && (
        <Message
          text={
            unknownSave
              ? 'Hasil simpan belum dapat dipastikan. Periksa NIM pada daftar mahasiswa sebelum mencoba lagi.'
              : describe(error)
          }
          error
          action={
            stale && !latest ? (
              <Button
                label="Lihat data terbaru"
                variant="outline"
                onPress={() => void reviewLatest()}
              />
            ) : undefined
          }
        />
      )}

      {latest && (
        <Message
          text={`Data terbaru: ${latest.name} · ${latest.nim} · ${genderLabel(latest.gender)} · ${latest.faculty.name}`}
          action={
            <Button
              label="Gunakan data terbaru"
              variant="outline"
              onPress={() => {
                setBaseline(latest);
                setDraft(initialDraft(latest));
                setPhoto(undefined);
                setPhotoIssue('');
                setLatest(undefined);
                setError(undefined);
              }}
            />
          }
        />
      )}

      <Button
        label="Simpan"
        icon="save"
        busy={busy}
        onPress={() => void save()}
        disabled={
          pickingPhoto ||
          !draft.nim.trim() ||
          !draft.name.trim() ||
          !draft.gender ||
          !draft.facultyId ||
          stale ||
          (!!student && !dirty)
        }
      />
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
      {result.isPending ? (
        <Loading />
      ) : (
        <Message
          error
          text={describe(result.error)}
          action={
            <Button
              label="Coba lagi"
              variant="outline"
              onPress={() => void result.refetch()}
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  idFace: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 22,
    gap: 20,
    minHeight: 336,
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
    justifyContent: 'space-between',
  },
  idBack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  idArtwork: {
    ...StyleSheet.absoluteFill,
    opacity: 0.78,
  },
  idTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  idStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  idStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2997FF',
  },
  nimBadge: {
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  idFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 14,
    borderTopWidth: 1,
  },
  backGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  backCell: {
    width: '47.5%',
    flexGrow: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 3,
    backgroundColor: 'rgba(29,29,31,0.55)',
  },
  barStrip: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
