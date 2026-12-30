import { PageTitle } from '@/components/academic/page-title';
import { StudentList } from '@/features/students';

export default function MahasiswaRoute() {
  return (
    <>
      <PageTitle title="Data Mahasiswa" />
      <StudentList />
    </>
  );
}
