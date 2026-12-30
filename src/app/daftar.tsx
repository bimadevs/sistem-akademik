import { PageTitle } from '@/components/academic/page-title';
import { AuthScreen } from '@/features/auth-screen';

export default function Daftar() {
  return (
    <>
      <PageTitle title="Daftar" />
      <AuthScreen mode="register" />
    </>
  );
}
