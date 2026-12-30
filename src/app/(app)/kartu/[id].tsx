import { PageTitle } from '@/components/academic/page-title';
import { StudentDetail } from '@/features/students';

export default function CardDetail() {
  return (
    <>
      <PageTitle title="Kartu Mahasiswa" />
      <StudentDetail card />
    </>
  );
}
