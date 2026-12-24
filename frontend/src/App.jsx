import { Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LearnPage from './pages/LearnPage.jsx';
import LevelPage from './pages/LevelPage.jsx';
import LessonPage from './pages/LessonPage.jsx';
import StudyHubPage from './pages/StudyHubPage.jsx';
import QuizPage from './pages/QuizPage.jsx';
import ResultPage from './pages/ResultPage.jsx';
import VocabularyPage from './pages/VocabularyPage.jsx';
import FlashcardsPage from './pages/FlashcardsPage.jsx';
import ReviewPage from './pages/ReviewPage.jsx';
import ProgressPage from './pages/ProgressPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ProtectedRoute from './components/routing/ProtectedRoute.jsx';
import PublicOnlyRoute from './components/routing/PublicOnlyRoute.jsx';
import AuthenticatedLayout from './components/layout/AuthenticatedLayout.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AuthenticatedLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/learn" element={<LearnPage />} />
          <Route path="/levels/:code" element={<LevelPage />} />
          <Route path="/lessons/:slug" element={<LessonPage />} />
          <Route path="/lessons/:slug/quiz" element={<QuizPage />} />
          <Route path="/quiz/results/:attemptId" element={<ResultPage />} />
          <Route path="/study-hub" element={<StudyHubPage />} />
          <Route path="/vocabulary" element={<VocabularyPage />} />
          <Route path="/flashcards" element={<FlashcardsPage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/progress" element={<ProgressPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
