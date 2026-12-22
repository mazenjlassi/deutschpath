import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage, getApiFieldErrors } from '../api/client.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const from = location.state?.from;
  const destination = from ? `${from.pathname}${from.search || ''}` : '/dashboard';

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = 'Email is required';
    if (!form.password) nextErrors.password = 'Password is required';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(destination, { replace: true });
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      } else {
        setServerError(getApiErrorMessage(error, 'Unable to sign in. Please try again.'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card__header">
        <span className="eyebrow">Welcome back</span>
        <h1>Log in to DeutschPath</h1>
        <p>Pick up where you left off — your lessons, reviews and quiz history are waiting.</p>
      </div>

      {serverError && (
        <div className="alert alert--error auth-card__alert" role="alert">
          <AlertCircle aria-hidden="true" />
          <div className="alert__body">{serverError}</div>
        </div>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label className="form-field__label" htmlFor="login-email">
            Email address
          </label>
          <div className="input-wrap">
            <Mail aria-hidden="true" />
            <input
              id="login-email"
              name="email"
              type="email"
              className="input"
              placeholder="you@example.com"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
            />
          </div>
          {errors.email && (
            <p className="form-error" id="login-email-error">
              {errors.email}
            </p>
          )}
        </div>

        <div className="form-field">
          <label className="form-field__label" htmlFor="login-password">
            Password
          </label>
          <div className="input-wrap">
            <Lock aria-hidden="true" />
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              className="input"
              placeholder="Your password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              style={{ paddingRight: '3rem' }}
            />
            <button
              type="button"
              className="input-wrap__action"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </button>
          </div>
          {errors.password && (
            <p className="form-error" id="login-password-error">
              {errors.password}
            </p>
          )}
        </div>

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? (
            <>
              <span className="spinner spinner--light" aria-hidden="true" />
              Logging in…
            </>
          ) : (
            <>
              Log in
              <ArrowRight aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="auth-card__footer">
        New to DeutschPath? <Link to="/register">Create a free account</Link>
      </div>
    </AuthLayout>
  );
}
