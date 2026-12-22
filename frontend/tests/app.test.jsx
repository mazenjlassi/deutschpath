import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from '../src/App.jsx';

describe('App routing', () => {
  it('renders the landing page at /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Hallo/i);
  });

  it('renders a helpful 404 page for unknown routes', () => {
    render(
      <MemoryRouter initialEntries={['/somewhere-else']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /this page took a different route/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to home/i })).toHaveAttribute('href', '/');
  });
});
