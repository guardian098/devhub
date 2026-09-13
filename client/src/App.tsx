import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Header from './components/Header/Header';
import HomePage from './pages/HomePage/HomePage';
import MyProjectPage from './pages/MyProjectPage/MyProjectPage';
import ProfilePage from './pages/ProfilePage/ProfilePage';
import LoginPage from './pages/LoginPage/LoginPage';
import ProjectPage from './pages/ProjectPage/ProjectPage';
import DevlogPage from './pages/DevlogPage/DevlogPage';
import LikedProjectsPage from './pages/LikedProjectsPage/LikedProjectsPage';
import './App.css';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

function App() {
  const { isLoading } = useAuth();
  if (isLoading) {
    return <div className="loading-screen">Loading...</div>;
  }
  return (
    <BrowserRouter>
      <Header />
      <main>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<HomePage />} />
          <Route path="/liked" element={
            <ProtectedRoute>
              <LikedProjectsPage />
            </ProtectedRoute>
          } />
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
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;