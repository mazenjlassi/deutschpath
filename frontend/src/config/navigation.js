import {
  BarChart3,
  BookOpen,
  Compass,
  Layers,
  LayoutDashboard,
  Map,
  RotateCcw,
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    label: 'Learn',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/learn', label: 'Learning Path', icon: Map, match: ['/learn', '/levels', '/lessons', '/quiz'] },
      { to: '/study-hub', label: 'Study Hub', icon: Compass },
    ],
  },
  {
    label: 'Practice',
    items: [
      { to: '/vocabulary', label: 'Vocabulary', icon: BookOpen },
      { to: '/flashcards', label: 'Flashcards', icon: Layers },
      { to: '/review', label: 'Review Due', icon: RotateCcw, badge: 'due' },
      { to: '/progress', label: 'Progress', icon: BarChart3 },
    ],
  },
];

export function isNavItemActive(pathname, item) {
  const prefixes = item.match || [item.to];
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function getPageTitle(pathname) {
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/learn') return 'Learning Path';
  if (pathname.startsWith('/levels/')) return 'Level Path';
  if (/^\/lessons\/[^/]+\/quiz\/?$/.test(pathname)) return 'Final Quiz';
  if (pathname.startsWith('/lessons/')) return 'Lesson';
  if (/^\/quiz\/results\//.test(pathname)) return 'Quiz Results';
  if (pathname.startsWith('/quiz/')) return 'Final Quiz';
  if (pathname === '/study-hub') return 'Study Hub';
  if (pathname === '/vocabulary') return 'Vocabulary';
  if (pathname === '/flashcards') return 'Flashcards';
  if (pathname === '/review') return 'Review Due';
  if (pathname === '/progress') return 'Progress';
  return 'DeutschPath';
}
