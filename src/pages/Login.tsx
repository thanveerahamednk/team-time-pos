import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
  LoaderCircle,
  Coffee,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Preferences } from '@capacitor/preferences';
import { useNavigate } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { Button } from '../components/ui/button';
import { Dialog } from '../components/ui/dialog';
import { api, isDemo, signIn } from '../lib/api';
import { useStore } from '../store';
const schema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
  remember: z.boolean(),
});
type LoginFields = z.infer<typeof schema>;
export function Login() {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [forgot, setForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFields>({
    resolver: zodResolver(schema),
    defaultValues: { email: isDemo ? 'admin@teatimegroup.com' : '', password: '', remember: true },
  });
  const login = useStore((s) => s.login);
  const notify = useStore((s) => s.notify);
  async function submit(values: LoginFields) {
    setError('');
    try {
      const session = await signIn(values.email, values.password, values.remember);
      if (values.remember)
        await Preferences.set({
          key: 'teatime-remembered-session',
          value: JSON.stringify({ session, expiresAt: Date.now() + 7 * 86400000 }),
        });
      else await Preferences.remove({ key: 'teatime-remembered-session' });
      login(session);
      navigate('/pos', { replace: true });
    } catch (e) {
      setError(
        e instanceof Error && isDemo
          ? e.message
          : 'Unable to sign in. Check your details and try again.',
      );
    }
  }
  async function resetPassword() {
    if (!z.email().safeParse(resetEmail).success) {
      notify('Enter a valid email address.');
      return;
    }
    setResetBusy(true);
    try {
      if (!isDemo) await api.post('/auth/forgot-password', { email: resetEmail });
      notify(
        isDemo
          ? 'Demo mode: use password TeaTime@123 to sign in.'
          : 'If an account exists, a reset link will arrive in your inbox.',
      );
      setForgot(false);
    } catch {
      notify('Could not request a reset. Please try again.');
    } finally {
      setResetBusy(false);
    }
  }
  return (
    <div className="login-page">
      <header className="login-header">
        <span>
          <Coffee size={17} /> A little tea. A lot of possibility.
        </span>
        <span className="login-header-right">
          TeaTime Restaurant <span className="tiny-rule" /> Staff workspace
        </span>
      </header>
      <main className="login-main">
        <motion.div
          className="login-card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <section className="login-story">
            <img
              className="login-photo"
              src="/images/teatime-login.png"
              alt="Freshly brewed tea and golden samosas on a sunlit café counter"
            />
            <div className="login-story-content">
              <Brand />
              <div className="story-rule" />
              <p className="story-eyebrow">GOOD SERVICE STARTS HERE</p>
              <h1>
                Operate smarter,
                <br />
                serve <em>better.</em>
              </h1>
              <p className="story-description">
                More time for your customers.
                <br />
                More love in every cup.
              </p>
            </div>
            <div className="story-bottom">
              <span className="story-bottom-line" />
              Made for the everyday rush.
            </div>
          </section>
          <section className="login-form-side">
            <div className="restaurant-photo" />
            <div className="login-form-content">
              <span className="welcome-label">
                <span /> YOUR DAILY BREW, SIMPLIFIED
              </span>
              <h2>Welcome back.</h2>
              <p className="login-description">Sign in to your TeaTime workspace.</p>
              <form onSubmit={handleSubmit(submit)} noValidate>
                <div className="field">
                  <label htmlFor="email">
                    Email address <span className="required">*</span>
                  </label>
                  <div className={`input-icon ${errors.email ? 'invalid' : ''}`}>
                    <Mail size={18} />
                    <input
                      id="email"
                      type="email"
                      autoComplete="username"
                      placeholder="you@teatimegroup.com"
                      {...register('email')}
                    />
                  </div>
                  {errors.email && <p className="field-error">{errors.email.message}</p>}
                </div>
                <div className="field">
                  <label htmlFor="password">
                    Password <span className="required">*</span>
                  </label>
                  <div className={`input-icon ${errors.password ? 'invalid' : ''}`}>
                    <LockKeyhole size={18} />
                    <input
                      id="password"
                      type={visible ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      {...register('password')}
                    />
                    <button
                      className="password-toggle"
                      type="button"
                      onClick={() => setVisible(!visible)}
                      aria-label={visible ? 'Hide password' : 'Show password'}
                    >
                      {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                  {errors.password && <p className="field-error">{errors.password.message}</p>}
                </div>
                <div className="login-options">
                  <label className="checkbox-label">
                    <input type="checkbox" {...register('remember')} /> Remember me
                  </label>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      setResetEmail('');
                      setForgot(true);
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
                {error && (
                  <p role="alert" className="form-error">
                    {error}
                  </p>
                )}
                <Button className="login-submit" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <LoaderCircle className="spin" size={18} />
                  ) : (
                    <>
                      Sign in <ArrowRight size={20} />
                    </>
                  )}
                </Button>
              </form>
              <div className="login-secure">
                <ShieldCheck size={15} /> Your workspace, securely connected.
              </div>
              {isDemo && (
                <div className="demo-note">
                  <span>Take a look around</span>
                  <p>
                    Demo password:{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setValue('password', 'TeaTime@123', { shouldValidate: true });
                      }}
                    >
                      TeaTime@123
                    </button>
                  </p>
                </div>
              )}
            </div>
            <div className="login-wave" />
          </section>
        </motion.div>
        <div className="login-card-caption">
          <span>One workspace. Every part of your restaurant.</span>
          <span>
            POS <i /> Inventory <i /> Kitchen
          </span>
        </div>
      </main>
      <footer className="login-footer">
        <span>© {new Date().getFullYear()} TeaTime Restaurant. All rights reserved.</span>
        <span>
          <ShieldCheck size={14} /> Crafted for a smoother service.
        </span>
      </footer>
      <Dialog
        open={forgot}
        onOpenChange={setForgot}
        title="Forgot your password?"
        description="Enter your work email to request a password reset."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void resetPassword();
          }}
        >
          <div className="field mt-6">
            <label htmlFor="reset-email">Email address</label>
            <input
              id="reset-email"
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="you@teatimegroup.com"
            />
          </div>
          <Button type="submit" className="w-full" disabled={resetBusy}>
            {resetBusy ? 'Sending…' : 'Send reset link'}
            <ArrowRight size={16} />
          </Button>
        </form>
      </Dialog>
    </div>
  );
}
