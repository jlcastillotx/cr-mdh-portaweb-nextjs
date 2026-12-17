import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import LoginForm from './LoginForm';

export default async function IngresarPage() {
  const session = await auth();

  if (session && session.error !== 'RefreshAccessTokenError') {
    redirect('/admin');
  }

  return <LoginForm />;
}
