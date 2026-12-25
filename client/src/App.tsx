import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from './context/AuthContext';
import Header from './components/Header/Header';
import Footer from './components/Footer/Footer';
import HomePage from './pages/HomePage/HomePage';
import MyProjectPage from './pages/MyProjectPage/MyProjectPage';
import ProfilePage from './pages/ProfilePage/ProfilePage';
import LoginPage from './pages/LoginPage/LoginPage';
import ProjectPage from './pages/ProjectPage/ProjectPage';
import DevlogPage from './pages/DevlogPage/DevlogPage';
import LikedProjectsPage from './pages/LikedProjectsPage/LikedProjectsPage';
import AdminUsersPage from './pages/AdminUsersPage/AdminUsersPage';
import NotFoundPage from './pages/NotFoundPage/NotFoundPage';
import './App.css';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function App() {
  const { isLoading } = useAuth();
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <div className="loading-screen">
        <span className="status-dot" />
        {t('common.loading')}
      </div>
    );
  }

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Header />
      <main className="site-main">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<HomePage />} />
          <Route
            path="/liked"
            element={
              <ProtectedRoute>
                <LikedProjectsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/project/:id" element={<ProjectPage />} />
          <Route path="/devlog/:id" element={<DevlogPage />} />
          <Route
            path="/my-projects"
            element={
              <ProtectedRoute>
                <MyProjectPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route
            path="/admin/users"
            element={
              <AdminRoute>
                <AdminUsersPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </BrowserRouter>
  );
}

export default App;
