'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import ResetPasswordForm from '../../components/auth/ResetPasswordForm';
import { useEffect, useState } from 'react';

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');

  useEffect(() => {
    const t = searchParams.get('token');
    const e = searchParams.get('email');
    if (t) setToken(t);
    if (e) setEmail(e);
  }, [searchParams]);

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow-sm">
            <div className="card-body p-4">
              <h4 className="mb-3">Reset your password</h4>
              {!token || !email ? (
                <div className="alert alert-warning">
                  Invalid reset link. Please request a new password reset.
                </div>
              ) : (
                <ResetPasswordForm
                  email={email}
                  token={token}
                  onSuccess={() => router.push('/login')}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
