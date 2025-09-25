'use client';

import { AdminAuthProvider } from '@/contexts/AdminAuthContext';
import { UserAuthProvider } from '@/contexts/UserAuthContext';

export default function ClientWrapper({ children }) {
  return (
    <UserAuthProvider>
      <AdminAuthProvider>{children}</AdminAuthProvider>
    </UserAuthProvider>
  );
}
