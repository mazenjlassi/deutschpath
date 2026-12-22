import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import LandingPage from '../src/pages/LandingPage.jsx';

function renderLanding() {
  return render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );
}

describe('LandingPage', () => {
  it('presents the course promise and primary calls to action', () => {
    renderLanding();

    expect(screen.getByRole('heading', { level: 1, name: /from „Hallo“ to real conversations/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /start learning free/i })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: /i already have an account/i })).toHaveAttribute('href', '/login');
  });

  it('shows all three CEFR levels with lesson counts', () => {
    renderLanding();

    expect(screen.getByText('A0')).toBeInTheDocument();
    expect(screen.getByText('A1')).toBeInTheDocument();
    expect(screen.getByText('A2')).toBeInTheDocument();
    expect(screen.getAllByText(/10 lessons/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/15 lessons/i).length).toBeGreaterThanOrEqual(2);
  });

  it('describes the five quiz formats and the lesson flow', () => {
    renderLanding();

    expect(screen.getByText(/single choice, multiple choice, fill-in-the-blank, translation and sentence building/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /learn, notice, practise, prove it/i })).toBeInTheDocument();
  });
});
