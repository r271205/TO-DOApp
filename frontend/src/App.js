import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { MotionConfig } from 'framer-motion';
import { queryClient } from './lib/queryClient';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Calendar = lazy(() => import('./pages/Calendar'));
const Tasks = lazy(() => import('./pages/Tasks'));
const BossBattle = lazy(() => import('./pages/BossBattle'));
const SkillTree = lazy(() => import('./pages/SkillTree'));
const SeasonPass = lazy(() => import('./pages/SeasonPass'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const Friends = lazy(() => import('./pages/Friends'));
const Battles = lazy(() => import('./pages/Battles'));
const Challenges = lazy(() => import('./pages/Challenges'));
const Statistics = lazy(() => import('./pages/Statistics'));
const Badges = lazy(() => import('./pages/Badges'));
const Armory = lazy(() => import('./pages/Armory'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));
const FocusMode = lazy(() => import('./pages/FocusMode'));

// Lightweight non-blocking route fallback (keeps sidebar/top HUD visible)
const PageLoader = () => (
  <div className="space-y-4 py-2">
    <div className="h-24 rounded-2xl bg-card animate-pulse" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="h-44 rounded-2xl bg-card animate-pulse" />
      <div className="h-44 rounded-2xl bg-card animate-pulse" />
    </div>
  </div>
);

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <AuthProvider>
            <Router>
              <Toaster
                position="top-right"
                toastOptions={{
                  style: {
                    background: '#111421',
                    color: '#F8FAFC',
                    border: '1px solid rgba(147, 51, 234, 0.35)',
                  },
                }}
              />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute>
                        <Layout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Navigate to="/dashboard" replace />} />
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="calendar" element={<Calendar />} />
                    <Route path="tasks" element={<Tasks />} />
                    <Route path="boss-battle" element={<BossBattle />} />
                    <Route path="skill-tree" element={<SkillTree />} />
                    <Route path="season-pass" element={<SeasonPass />} />
                    <Route path="leaderboard" element={<Leaderboard />} />
                    <Route path="friends" element={<Friends />} />
                    <Route path="battles" element={<Battles />} />
                    <Route path="challenges" element={<Challenges />} />
                    <Route path="statistics" element={<Statistics />} />
                    <Route path="badges" element={<Badges />} />
                    <Route path="armory" element={<Armory />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="focus" element={<FocusMode />} />
                  </Route>
                </Routes>
              </Suspense>
            </Router>
          </AuthProvider>
        </ThemeProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}

export default App;
