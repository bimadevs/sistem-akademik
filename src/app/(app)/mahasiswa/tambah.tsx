import { PageTitle } from '@/components/academic/page-title';
import { StudentEditor } from '@/features/students';

export default function TambahMahasiswaRoute() {
  return (
    <>
      <PageTitle title="Tambah Mahasiswa" />
      <StudentEditor />
    </>
  );
}
