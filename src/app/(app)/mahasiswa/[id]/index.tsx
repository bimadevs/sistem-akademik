import { PageTitle } from '@/components/academic/page-title';
import { StudentDetail } from '@/features/students';

export default function DetailMahasiswaRoute() {
  return (
    <>
      <PageTitle title="Detail Mahasiswa" />
      <StudentDetail />
    </>
  );
}
