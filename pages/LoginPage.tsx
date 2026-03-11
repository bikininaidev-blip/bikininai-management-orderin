import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';
import { Input } from '../components/Input';

type ViewState = 'login' | 'signup' | 'forgot';

const LoginFailedModal = ({
  isOpen,
  onClose,
  message,
  email,
  onResend,
}: {
  isOpen: boolean;
  onClose: () => void;
  message: string;
  email?: string;
  onResend?: () => void;
}) => {
  if (!isOpen) return null;

  const isEmailConfirmation = message.toLowerCase().includes('email');

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 text-center border border-gray-100">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
            isEmailConfirmation ? 'bg-yellow-100' : 'bg-red-100'
          }`}
        >
          <svg
            className={`w-8 h-8 ${isEmailConfirmation ? 'text-yellow-600' : 'text-red-600'}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            {isEmailConfirmation ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            )}
          </svg>
        </div>

        <h3 className="text-lg font-bold text-gray-900 mb-2">
          {isEmailConfirmation ? 'Verifikasi Email Diperlukan' : 'Login Gagal'}
        </h3>

        <p className="text-sm text-gray-600 mb-6 leading-relaxed">{message}</p>

        {isEmailConfirmation && onResend && email ? (
          <div className="space-y-3">
            <Button onClick={onResend} fullWidth variant="primary">
              Kirim Ulang Email Verifikasi
            </Button>
            <Button onClick={onClose} fullWidth variant="ghost" className="text-gray-500">
              Tutup
            </Button>
          </div>
        ) : (
          <Button onClick={onClose} fullWidth className="bg-red-600 hover:bg-red-700 border-transparent text-white">
            Coba Lagi
          </Button>
        )}
      </div>
    </div>
  );
};

export default function LoginPage() {
  const { login, signup, resendVerification } = useAuth();

  const [view, setView] = useState<ViewState>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [resetSent, setResetSent] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);

  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');

  const handleResend = async () => {
    try {
      await resendVerification(email);
      alert(`Email verifikasi telah dikirim ulang ke ${email}. Silakan cek inbox/spam.`);
      setShowErrorModal(false);
    } catch (e: any) {
      alert('Gagal mengirim ulang: ' + (e?.message || e));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setShowErrorModal(false);
    setModalMessage('');

    try {
      if (view === 'login') {
        // ✅ Do NOT Promise.race timeout (it causes false "Login timeout" and can break lock flows)
        await login(email, password);
        // window.location.replace('/select-business');
      } else if (view === 'signup') {
        if (!name) throw new Error('Name is required');
        if (password.length < 6) throw new Error('Password must be at least 6 characters');

        const res = await signup(name, email, password);

        if (res && res.user && !res.session) {
          setSignupSuccess(true);
        }
      } else if (view === 'forgot') {
        // TODO: implement reset password later
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setResetSent(true);
      }
    } catch (err: any) {
      console.error('Auth Error:', err);

      const msg = String(err?.message || '');

      if (view === 'login') {
        if (msg.includes('Email not confirmed') || msg.includes('Email not verified')) {
          setModalMessage(`Akun Anda belum aktif. Silakan cek email ${email} untuk link konfirmasi.`);
        } else if (msg.includes('Invalid login credentials')) {
          setModalMessage('Email atau password yang Anda masukkan salah. Silakan coba lagi.');
        } else if (msg.toLowerCase().includes('abort') || msg.toLowerCase().includes('lock')) {
          setModalMessage('Auth storage sedang terkunci (biasanya karena tab lain / session lama). Coba refresh sekali lalu login lagi.');
        } else {
          setModalMessage(msg || 'Terjadi kesalahan saat login.');
        }

        setTimeout(() => setShowErrorModal(true), 0);
      } else {
        setError(msg || 'Failed to process request.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = () => {
    setEmail('test@bikinin.ai');
    setPassword('123456');
  };

  const switchView = (newView: ViewState) => {
    setView(newView);
    setError('');
    setResetSent(false);
    setSignupSuccess(false);
    setLoading(false);
    setShowErrorModal(false);
    setModalMessage('');
    if (newView === 'signup') setName('');
    setPassword('');
  };

  const renderHeader = () => {
    if (view === 'forgot') {
      return (
        <>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Reset Password</h2>
          <p className="mt-2 text-sm text-gray-500">Enter your email to receive reset instructions.</p>
        </>
      );
    }
    return (
      <>
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
          {view === 'login' ? 'Welcome Back' : 'Create an Account'}
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          {view === 'login' ? 'Sign in to manage your business' : 'Start your F&B management journey'}
        </p>
      </>
    );
  };

  return (
    <>
      <LoginFailedModal
        isOpen={showErrorModal}
        onClose={() => setShowErrorModal(false)}
        message={modalMessage}
        email={email}
        onResend={handleResend}
      />

      <div
        className="min-h-screen flex items-center justify-center px-4 font-inter bg-cover bg-center bg-no-repeat relative"
        style={{ backgroundImage: "url('https://zboxzxtkkmkqnozatdhw.supabase.co/storage/v1/object/public/branding/BG-Orderin.webp')" }}
      >
        <div className="absolute inset-0 bg-black/20 backdrop-blur-sm"></div>

        <div className="max-w-md w-full space-y-8 bg-white p-8 md:p-10 rounded-2xl shadow-xl border border-gray-100 relative z-10">
          <div className="text-center flex flex-col items-center">
            <img
              src="https://zboxzxtkkmkqnozatdhw.supabase.co/storage/v1/object/public/branding/Orderin-Management-Logo.webp"
              alt="Orderin Logo"
              className="h-24 mb-6 object-contain"
            />
            {!resetSent && !signupSuccess && renderHeader()}
          </div>

          <div className="space-y-6 mt-8">
            {view === 'forgot' && resetSent ? (
              <div className="text-center animate-fade-in">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Check Your Email</h3>
                <p className="text-sm text-gray-500 mb-6">
                  We have sent a password reset link to <strong>{email}</strong>.
                </p>
                <Button onClick={() => switchView('login')} fullWidth variant="secondary">
                  Back to Login
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5 animate-fade-in">
                {view === 'signup' && (
                  <Input
                    label="Full Name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="John Doe"
                  />
                )}

                <Input
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@company.com"
                />

                {view !== 'forgot' && (
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-sm font-medium text-gray-700">Password</label>
                      {view === 'login' && (
                        <button
                          type="button"
                          onClick={() => switchView('forgot')}
                          className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                    />
                  </div>
                )}

                {error && (
                  <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-start gap-2">
                    <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{error}</span>
                  </div>
                )}

                {signupSuccess && (
                  <div className="p-3 bg-green-50 text-green-700 text-sm rounded-lg flex items-start gap-2">
                    <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>Account created! Please check your email to confirm your account before logging in.</span>
                  </div>
                )}

                <Button type="submit" fullWidth disabled={loading}>
                  {loading ? 'Processing...' : view === 'login' ? 'Sign In' : view === 'signup' ? 'Create Account' : 'Send Reset Link'}
                </Button>

                {view === 'login' && (
                  <button type="button" onClick={handleDemoFill} className="w-full text-xs text-gray-400 hover:text-indigo-600 mt-2">
                    Fill Demo Account (Owner)
                  </button>
                )}
              </form>
            )}

            {view !== 'forgot' && (
              <div className="mt-6 text-center text-sm">
                <span className="text-gray-500">{view === 'login' ? "Don't have an account? " : 'Already have an account? '}</span>
                <button
                  onClick={() => switchView(view === 'login' ? 'signup' : 'login')}
                  className="font-medium text-indigo-600 hover:text-indigo-500"
                >
                  {view === 'login' ? 'Sign up' : 'Log in'}
                </button>
              </div>
            )}

            {view === 'forgot' && !resetSent && (
              <div className="mt-6 text-center">
                <button
                  onClick={() => switchView('login')}
                  className="font-medium text-sm text-indigo-600 hover:text-indigo-500 flex items-center justify-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  Back to Login
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
