import { PageTitle } from '@/components/academic/page-title';
import { AuthScreen } from '@/features/auth-screen';

export default function Masuk() {
  return (
    <>
      <PageTitle title="Masuk" />
      <AuthScreen mode="login" />
    </>
  );
}
