import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import AppLayout from '../src/components/layout/AppLayout.jsx';

const user = {
  name: 'Mara Vogel',
  email: 'mara@example.com',
};

function renderLayout({ initialPath = '/dashboard', onLogout = vi.fn() } = {}) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppLayout user={user} onLogout={onLogout} dueCount={7} />}>
          <Route path="/dashboard" element={<div>Dashboard content</div>} />
          <Route path="/learn" element={<div>Learning path content</div>} />
          <Route path="/review" element={<div>Review content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppLayout', () => {
  it('renders navigation, the active page and the signed-in user', () => {
    renderLayout();

    expect(screen.getByText('Dashboard content')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Mara Vogel')).toBeInTheDocument();
    expect(screen.getByLabelText('7 cards due')).toHaveTextContent('7');
    expect(screen.getByRole('link', { name: /review due: 7 cards/i })).toHaveAttribute('href', '/review');
  });

  it('opens and closes the mobile navigation drawer', async () => {
    const browser = userEvent.setup();
    renderLayout();

    const sidebar = document.querySelector('#app-sidebar');
    expect(sidebar).not.toHaveClass('is-open');

    await browser.click(screen.getByRole('button', { name: /open navigation/i }));
    expect(sidebar).toHaveClass('is-open');

    await browser.click(screen.getAllByRole('button', { name: /close navigation/i })[0]);
    expect(sidebar).not.toHaveClass('is-open');
  });

  it('closes the drawer with Escape and calls onLogout', async () => {
    const browser = userEvent.setup();
    const onLogout = vi.fn();
    renderLayout({ onLogout });

    await browser.click(screen.getByRole('button', { name: /open navigation/i }));
    expect(document.querySelector('#app-sidebar')).toHaveClass('is-open');
    await browser.keyboard('{Escape}');
    expect(document.querySelector('#app-sidebar')).not.toHaveClass('is-open');

    await browser.click(screen.getByRole('button', { name: /sign out/i }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  it('marks the learning path section as active for nested learning routes', () => {
    renderLayout({ initialPath: '/learn' });

    expect(screen.getByRole('link', { name: 'Learning Path' })).toHaveAttribute('aria-current', 'page');
    expect(document.querySelector('.topbar__title')).toHaveTextContent('Learning Path');
  });
});
