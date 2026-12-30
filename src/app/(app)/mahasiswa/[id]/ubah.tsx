import { PageTitle } from '@/components/academic/page-title';
import { EditStudent } from '@/features/students';

export default function UbahMahasiswaRoute() {
  return (
    <>
      <PageTitle title="Ubah Mahasiswa" />
      <EditStudent />
    </>
  );
}
