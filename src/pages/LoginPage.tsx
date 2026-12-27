import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';

export function LoginPage() {
  const { user, authReady, authError, loginWithGoogle } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const rawNext = searchParams.get('next') ?? '/account';
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/account';

  useEffect(() => {
    if (authReady && user) {
      navigate(safeNext, { replace: true });
    }
  }, [authReady, user, safeNext, navigate]);

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch {
      // Handled inside AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-16 lg:py-24">
      <div className="border border-[#E4E4E0] bg-white p-8 sm:p-10">
        <h1 className="font-display text-4xl font-medium text-[#171717] mb-3">Sign in</h1>
        <p className="text-sm text-[#575752] leading-relaxed mb-8">
          Sign in or register with your Google account to save Bangladesh delivery addresses, place
          Cash on Delivery orders, and track order history. New accounts are always created with the{' '}
          <strong className="text-[#171717]">Customer</strong> role.
        </p>

        {authError && (
          <div className="mb-6 px-4 py-3 bg-red-50 border border-red-200 text-xs text-red-800">
            {authError}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting || !authReady}
          className="w-full h-12 bg-[#171717] text-white text-sm font-medium hover:bg-[#2a2a28] transition-colors disabled:opacity-50"
        >
          {submitting ? 'Opening sign-in...' : 'Continue with Google'}
        </button>

        <p className="text-xs text-[#575752] mt-6 leading-relaxed">
          Your shopping bag is automatically preserved when you sign in. Guest checkout is disabled
          in Version 1 so every order stays linked to your account.
        </p>
      </div>
    </div>
  );
}
