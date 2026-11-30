'use client';

import { LoadingState } from '@/components/dashboard/loading-state';
import { useAuth } from './auth-provider';
import { LoginForm } from './login-form';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4 dark:bg-black">
        <LoadingState label="Checking session..." />
      </div>
    );
  }

  if (status === 'anonymous') {
    return <LoginForm />;
  }

  return <>{children}</>;
}