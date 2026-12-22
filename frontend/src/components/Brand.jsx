import { Link } from 'react-router-dom';
import { Route } from 'lucide-react';

export function BrandMark({ className = '' }) {
  return (
    <span className={`brand-mark ${className}`.trim()} aria-hidden="true">
      <Route />
    </span>
  );
}

export function Brand({ to = '/', tag = 'A0 → A2 German', className = '', onClick }) {
  return (
    <Link to={to} className={`brand ${className}`.trim()} aria-label="DeutschPath home" onClick={onClick}>
      <BrandMark />
      <span className="brand-text">
        <span className="brand-text__name">DeutschPath</span>
        <span className="brand-text__tag">{tag}</span>
      </span>
    </Link>
  );
}

export default Brand;
