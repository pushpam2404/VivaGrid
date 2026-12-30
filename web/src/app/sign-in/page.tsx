import type { Metadata } from 'next';
import { SignInForm } from '@/features/auth/SignInForm';

export const metadata: Metadata = {
  title: 'Coordinator sign in | VivaGrid',
  robots: { index: false },
};

export default function SignInPage() {
  return <SignInForm />;
}
