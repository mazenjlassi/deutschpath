import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage, getApiFieldErrors } from '../api/client.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm(form) {
  const errors = {};

  if (form.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  }
  if (!EMAIL_PATTERN.test(form.email.trim())) {
    errors.email = 'Enter a valid email address';
  }
  if (form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  } else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
    errors.password = 'Password must include at least one letter and one number';
  }
  if (form.confirmPassword !== form.password) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const nextErrors = validateForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      const fieldErrors = getApiFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      } else {
        setServerError(getApiErrorMessage(error, 'Unable to create your account. Please try again.'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card__header">
        <span className="eyebrow">Start here</span>
        <h1>Create your free account</h1>
        <p>Begin with Lesson 1 — no prior German needed. Your progress is saved automatically.</p>
      </div>

      {serverError && (
        <div className="alert alert--error auth-card__alert" role="alert">
          <AlertCircle aria-hidden="true" />
          <div className="alert__body">{serverError}</div>
        </div>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label className="form-field__label" htmlFor="register-name">
            Your name
          </label>
          <div className="input-wrap">
            <User aria-hidden="true" />
            <input
              id="register-name"
              name="name"
              type="text"
              className="input"
              placeholder="e.g. Mara Vogel"
              autoComplete="name"
              value={form.name}
              onChange={handleChange}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'register-name-error' : undefined}
            />
          </div>
          {errors.name && (
            <p className="form-error" id="register-name-error">
              {errors.name}
            </p>
          )}
        </div>

        <div className="form-field">
          <label className="form-field__label" htmlFor="register-email">
            Email address
          </label>
          <div className="input-wrap">
            <Mail aria-hidden="true" />
            <input
              id="register-email"
              name="email"
              type="email"
              className="input"
              placeholder="you@example.com"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
            />
          </div>
          {errors.email && (
            <p className="form-error" id="register-email-error">
              {errors.email}
            </p>
          )}
        </div>

        <div className="form-row">
          <div className="form-field">
            <label className="form-field__label" htmlFor="register-password">
              Password
            </label>
            <div className="input-wrap">
              <Lock aria-hidden="true" />
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                placeholder="At least 8 characters"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'register-password-error' : 'register-password-hint'}
                style={{ paddingRight: '2.9rem' }}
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
            {errors.password ? (
              <p className="form-error" id="register-password-error">
                {errors.password}
              </p>
            ) : (
              <p className="form-hint" id="register-password-hint">
                Use 8+ characters with a letter and a number.
              </p>
            )}
          </div>

          <div className="form-field">
            <label className="form-field__label" htmlFor="register-confirm">
              Confirm password
            </label>
            <div className="input-wrap">
              <Lock aria-hidden="true" />
              <input
                id="register-confirm"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                className="input"
                placeholder="Repeat password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={errors.confirmPassword ? 'register-confirm-error' : undefined}
              />
            </div>
            {errors.confirmPassword && (
              <p className="form-error" id="register-confirm-error">
                {errors.confirmPassword}
              </p>
            )}
          </div>
        </div>

        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={submitting}>
          {submitting ? (
            <>
              <span className="spinner spinner--light" aria-hidden="true" />
              Creating your account…
            </>
          ) : (
            <>
              Create account
              <ArrowRight aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="auth-card__footer">
        Already learning with us? <Link to="/login">Log in</Link>
      </div>
    </AuthLayout>
  );
}
