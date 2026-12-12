import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Eye, EyeOff, Mail, LockKeyhole, LoaderCircle } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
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
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [forgot, setForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFields>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: isDemo ? 'admin@teatimegroup.com' : '',
      password: isDemo ? 'TeaTime@123' : '',
      remember: true,
    },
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
          ? 'Use password TeaTime@123 to sign in to this workspace.'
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
      <main className="login-main">
        <motion.div
          className="login-card"
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.2, 0.76, 0.25, 1] }}
        >
          <section className="login-story">
            <div className="login-story-content">
              <Brand />
              <h1>
                Operate Smarter,
                <br />
                Serve <em>Better</em>
              </h1>
            </div>
          </section>
          <section className="login-form-side">
            <div className="login-form-content">
              <h2>Sign In</h2>
              <p className="login-description">Access your TeaTime restaurant system</p>
              <form onSubmit={handleSubmit(submit)} noValidate>
                <div className="field">
                  <label htmlFor="email">
                    Email <span className="required">*</span>
                  </label>
                  <div className={`input-icon ${errors.email ? 'invalid' : ''}`}>
                    <Mail size={18} />
                    <input
                      id="email"
                      type="email"
                      autoComplete="username"
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? 'email-error' : undefined}
                      placeholder="you@teatimegroup.com"
                      {...register('email')}
                    />
                  </div>
                  {errors.email && (
                    <p id="email-error" className="field-error">
                      {errors.email.message}
                    </p>
                  )}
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
                      placeholder="••••••••••••"
                      aria-invalid={!!errors.password}
                      aria-describedby={errors.password ? 'password-error' : undefined}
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
                  {errors.password && (
                    <p id="password-error" className="field-error">
                      {errors.password.message}
                    </p>
                  )}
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
                      Sign In <ArrowRight size={18} />
                    </>
                  )}
                </Button>
              </form>
            </div>
          </section>
        </motion.div>
      </main>
      <Dialog
        open={forgot}
        onOpenChange={setForgot}
        title="Forgot your password?"
        description="Enter your work email to request a password reset."
      >
        <form
          className="login-reset"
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
