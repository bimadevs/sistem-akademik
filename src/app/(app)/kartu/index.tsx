import { PageTitle } from '@/components/academic/page-title';
import { StudentList } from '@/features/students';

export default function CardPicker() {
  return (
    <>
      <PageTitle title="Kartu Mahasiswa" />
      <StudentList select />
    </>
  );
}
