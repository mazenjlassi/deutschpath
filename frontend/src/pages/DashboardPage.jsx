import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, Layers, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'learner';

  return (
    <div className="dashboard-intro">
      <section className="dashboard-intro__hero">
        <span className="eyebrow">
          <Sparkles aria-hidden="true" />
          Welcome, {firstName}
        </span>
        <h1>Your German path starts here.</h1>
        <p>
          You are signed in and ready to learn. Start with the A0 path, look up a word in the dictionary, or open the
          Study Hub to choose a learning plan.
        </p>
        <div className="dashboard-intro__actions">
          <Link to="/learn" className="btn btn--primary btn--lg">
            Open the learning path
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="dashboard-intro__grid">
        <Link to="/learn" className="card card--padded card--interactive dashboard-intro__card">
          <span className="icon-tile" aria-hidden="true">
            <BookOpen />
          </span>
          <h2>Learning path</h2>
          <p>40 lessons from A0 to A2, grouped into modules with grammar, examples and final quizzes.</p>
        </Link>
        <Link to="/vocabulary" className="card card--padded card--interactive dashboard-intro__card">
          <span className="icon-tile icon-tile--amber" aria-hidden="true">
            <Layers />
          </span>
          <h2>Vocabulary</h2>
          <p>Search the German–English dictionary, filter by level or category and study with flashcards.</p>
        </Link>
        <Link to="/study-hub" className="card card--padded card--interactive dashboard-intro__card">
          <span className="icon-tile icon-tile--blue" aria-hidden="true">
            <Compass />
          </span>
          <h2>Study Hub</h2>
          <p>Pick a realistic learning plan and collect easy points that make German feel more predictable.</p>
        </Link>
      </div>
    </div>
  );
}
