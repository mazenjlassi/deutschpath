import { Link } from 'react-router-dom';
import { Check, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import Brand from '../Brand.jsx';

const POINTS = [
  '40 lessons from absolute beginner A0 to A2',
  'Grammar explained in clear English',
  '600+ words with spaced-repetition review',
  'Quizzes with instant feedback and explanations',
];

export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <aside className="auth-page__aside">
        <Brand to="/" tag="A0 → A2 German" className="auth-page__brand" />

        <div className="auth-page__pitch">
          <span className="auth-page__eyebrow">
            <Sparkles aria-hidden="true" />
            Small steps, big effect
          </span>
          <h2>
            Little steps.
            <br />
            <em>Real German.</em>
          </h2>
          <p>
            Sign in to continue your path, review vocabulary at the right moment and keep every quiz result in one
            place.
          </p>

          <ul className="auth-page__points" role="list">
            {POINTS.map((point) => (
              <li key={point}>
                <span className="auth-page__check" aria-hidden="true">
                  <Check />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="auth-page__aside-footer">
          <div className="auth-page__mini-card">
            <span className="auth-page__mini-icon" aria-hidden="true">
              <Layers />
            </span>
            <div>
              <strong>Ten words today?</strong>
              <span>Ten words a day is 300 words a month — with review built in.</span>
            </div>
          </div>
          <p className="auth-page__trust">
            <ShieldCheck aria-hidden="true" />
            Your password is hashed with bcrypt and never stored in plain text.
          </p>
        </div>
      </aside>

      <main className="auth-page__main" id="main-content">
        <div className="auth-page__mobile-brand">
          <Brand to="/" tag="A0 → A2 German" />
        </div>

        <div className="auth-card">{children}</div>

        <p className="auth-page__back">
          <Link to="/">← Back to the home page</Link>
        </p>
      </main>
    </div>
  );
}
