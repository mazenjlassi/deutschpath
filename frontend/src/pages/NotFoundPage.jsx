import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import Brand from '../components/Brand.jsx';

export default function NotFoundPage() {
  return (
    <div className="not-found">
      <div className="not-found__card card">
        <Brand to="/" tag="Lost on the path?" />
        <span className="icon-tile icon-tile--amber not-found__icon" aria-hidden="true">
          <Compass />
        </span>
        <p className="not-found__code">404</p>
        <h1>This page took a different route.</h1>
        <p className="not-found__text">
          The page you are looking for does not exist or may have moved. Head back to the start and pick up your
          learning path.
        </p>
        <div className="not-found__actions">
          <Link to="/" className="btn btn--primary">
            <ArrowLeft aria-hidden="true" />
            Back to home
          </Link>
          <Link to="/dashboard" className="btn btn--secondary">
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
