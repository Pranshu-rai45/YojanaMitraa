import { useEffect, useRef, useState } from 'react';
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import { Eye, EyeOff, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { SeoHead } from '@/components/common/SeoHead';
import { isFirebaseConfigured } from '@/config/firebase';
import {
  completePasswordReset,
  createPhoneRecaptchaVerifier,
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  sendForgotPasswordEmail,
  sendPhoneOtp,
  verifyPhoneOtp,
} from '@/services/userService';
import toast from 'react-hot-toast';

function FirebaseSetupNotice() {
  if (isFirebaseConfigured || import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true') return null;
  return (
    <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      Firebase client credentials are not set. Configure <code>VITE_FIREBASE_*</code> in <code>.env</code> or
      enable <code>VITE_USE_FIREBASE_EMULATORS=true</code>.
    </div>
  );
}

function PhoneOtpPanel({
  onSuccess,
  buttonLabel = 'Verify & Sign In',
}: {
  onSuccess: () => void;
  buttonLabel?: string;
}) {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const verifierRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    return () => {
      verifierRef.current?.clear();
      verifierRef.current = null;
    };
  }, []);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (!verifierRef.current) {
        verifierRef.current = createPhoneRecaptchaVerifier('phone-recaptcha-container');
      }
      const res = await sendPhoneOtp(phone, verifierRef.current);
      setConfirmation(res);
      toast.success('OTP sent to your mobile number!');
    } catch (err) {
      verifierRef.current?.clear();
      verifierRef.current = null;
      toast.error(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmation) return;
    setLoading(true);
    try {
      await verifyPhoneOtp(confirmation, otp);
      toast.success('Phone number verified!');
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid or expired OTP');
    } finally {
      setLoading(false);
    }
  };

  if (!confirmation) {
    return (
      <form onSubmit={handleSendOtp} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">Mobile Number (India +91)</label>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210 or +919876543210"
              className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3 text-sm text-ink"
            />
          </div>
        </div>
        <div id="phone-recaptcha-container" className="overflow-x-auto" />
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50 dark:text-navy"
        >
          {loading ? 'Sending OTP...' : 'Send OTP'}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleVerifyOtp} className="space-y-4">
      <div>
        <label className="mb-1 block text-xs font-semibold text-ink">Enter 6-Digit OTP</label>
        <input
          type="text"
          inputMode="numeric"
          required
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          placeholder="123456"
          className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-center text-base font-bold tracking-widest text-ink"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50 dark:text-navy"
      >
        {loading ? 'Verifying...' : buttonLabel}
      </button>
      <button
        type="button"
        onClick={() => {
          setConfirmation(null);
          setOtp('');
        }}
        className="w-full text-xs font-semibold text-ink-secondary hover:text-primary"
      >
        Change mobile number
      </button>
    </form>
  );
}

export function LoginPage({ adminMode = false }: { adminMode?: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [authTab, setAuthTab] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: string } | null)?.from || (adminMode ? '/admin/dashboard' : '/dashboard');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const cred = await loginWithEmail(email.trim(), password);
      const tokenResult = await cred.user.getIdTokenResult();
      if (adminMode && tokenResult.claims.role !== 'admin' && tokenResult.claims.role !== 'super_admin') {
        toast.error('This account does not have admin privileges.');
        return;
      }
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await loginWithGoogle();
      toast.success('Signed in with Google');
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <SeoHead
        title={adminMode ? 'Admin Sign In' : 'Sign In'}
        description="Sign in to your Yojana Mitra account."
        noIndex
      />
      <div className="rounded-hero border border-border bg-surface p-8 shadow-elevated">
        <div className="mb-6 text-center">
          {adminMode ? (
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-secondary">
              <ShieldCheck className="h-6 w-6" />
            </div>
          ) : null}
          <h1 className="font-heading text-2xl font-extrabold text-ink">
            {adminMode ? 'Admin Portal Sign In' : 'Sign In to Yojana Mitra'}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {adminMode
              ? 'Authorized administrators with custom claims & MFA only.'
              : 'Access your personalized eligibility matches & application tracker.'}
          </p>
        </div>

        <FirebaseSetupNotice />

        {!adminMode ? (
          <div className="mb-5 grid grid-cols-2 rounded-xl border border-border bg-background p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setAuthTab('email')}
              className={`rounded-lg py-2 transition ${
                authTab === 'email' ? 'bg-primary text-white dark:text-navy' : 'text-ink-secondary'
              }`}
            >
              Email & Password
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('phone')}
              className={`rounded-lg py-2 transition ${
                authTab === 'phone' ? 'bg-primary text-white dark:text-navy' : 'text-ink-secondary'
              }`}
            >
              Phone OTP
            </button>
          </div>
        ) : null}

        {authTab === 'phone' && !adminMode ? (
          <PhoneOtpPanel onSuccess={() => navigate(from, { replace: true })} />
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-ink">Password</label>
                <Link to="/forgot-password" className="text-xs font-semibold text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-10 text-sm text-ink"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50 dark:text-navy"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        )}

        {!adminMode ? (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-ink-secondary">
              <div className="h-px flex-1 bg-border" />
              OR
              <div className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full rounded-xl border border-border bg-background py-2.5 text-sm font-semibold text-ink transition hover:border-primary"
            >
              Continue with Google
            </button>

            <p className="mt-6 text-center text-xs text-ink-secondary">
              New to Yojana Mitra?{' '}
              <Link to="/register" className="font-semibold text-primary hover:underline">
                Create an account
              </Link>
            </p>
          </>
        ) : null}
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [authTab, setAuthTab] = useState<'email' | 'phone'>('email');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPw) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await registerWithEmail(email.trim(), password, fullName.trim());
      toast.success('Account created! Please verify your email and complete your profile.');
      navigate('/onboarding', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await loginWithGoogle();
      toast.success('Signed in with Google');
      navigate('/onboarding', { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <SeoHead title="Create Account" description="Register for Yojana Mitra." noIndex />
      <div className="rounded-hero border border-border bg-surface p-8 shadow-elevated">
        <h1 className="text-center font-heading text-2xl font-extrabold text-ink">
          Create Your Citizen Account
        </h1>
        <p className="mt-1 text-center text-sm text-ink-secondary">
          Save opportunities, track applications, and get deadline reminders.
        </p>

        <div className="mt-4">
          <FirebaseSetupNotice />
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-xl border border-border bg-background p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setAuthTab('email')}
            className={`rounded-lg py-2 transition ${
              authTab === 'email' ? 'bg-primary text-white dark:text-navy' : 'text-ink-secondary'
            }`}
          >
            Email & Password
          </button>
          <button
            type="button"
            onClick={() => setAuthTab('phone')}
            className={`rounded-lg py-2 transition ${
              authTab === 'phone' ? 'bg-primary text-white dark:text-navy' : 'text-ink-secondary'
            }`}
          >
            Phone OTP
          </button>
        </div>

        {authTab === 'phone' ? (
          <PhoneOtpPanel
            buttonLabel="Verify & Continue"
            onSuccess={() => navigate('/onboarding', { replace: true })}
          />
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-3 text-sm text-ink"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Password (min 8 chars)</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-secondary" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-10 text-sm text-ink"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-secondary"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Confirm Password</label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50 dark:text-navy"
            >
              {loading ? 'Creating account...' : 'Register'}
            </button>
          </form>
        )}

        <div className="my-5 flex items-center gap-3 text-xs text-ink-secondary">
          <div className="h-px flex-1 bg-border" />
          OR
          <div className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full rounded-xl border border-border bg-background py-2.5 text-sm font-semibold text-ink transition hover:border-primary"
        >
          Sign up with Google
        </button>

        <p className="mt-6 text-center text-xs text-ink-secondary">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await sendForgotPasswordEmail(email.trim());
      setSent(true);
      toast.success('Password reset link sent.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to send reset email');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <SeoHead title="Forgot Password" description="Reset your password." noIndex />
      <div className="rounded-hero border border-border bg-surface p-8 shadow-elevated">
        <h1 className="font-heading text-2xl font-extrabold text-ink">Reset Password</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Enter your registered email to receive a password reset link.
        </p>
        {sent ? (
          <div className="mt-6 rounded-xl bg-mint p-4 text-sm text-primary">
            Check your inbox for the reset link, then{' '}
            <Link to="/login" className="font-bold underline">
              return to Sign In
            </Link>
            .
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white dark:text-navy"
            >
              Send Reset Link
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const oobCode = params.get('oobCode') || '';
  const [newPw, setNewPw] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await completePasswordReset(oobCode, newPw);
      toast.success('Password updated! You can now sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid or expired reset code');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <SeoHead title="Set New Password" description="Complete password reset." noIndex />
      <div className="rounded-hero border border-border bg-surface p-8 shadow-elevated">
        <h1 className="font-heading text-2xl font-extrabold text-ink">Set New Password</h1>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="password"
            required
            minLength={8}
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
          />
          <button
            type="submit"
            disabled={!oobCode}
            className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white disabled:opacity-50 dark:text-navy"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
