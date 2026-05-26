import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/auth/ProtectedRoute";

const HomePage = lazy(() => import("./pages/HomePage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const SignupPage = lazy(() => import("./pages/SignupPage"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const FindFriendsPage = lazy(() => import("./pages/FindFriendsPage"));
const FriendsPage = lazy(() => import("./pages/FriendsPage"));
const ChatPage = lazy(() => import("./pages/ChatPage"));
const MeetupsPage = lazy(() => import("./pages/MeetupsPage"));
const ClubsPage = lazy(() => import("./pages/ClubsPage"));
const ClubDetailPage = lazy(() => import("./pages/ClubDetailPage"));
const BlockListPage = lazy(() => import("./pages/BlockListPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const TestSignup = lazy(() => import("./TestSignup"));

function PageFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<MainLayout />}>
              <Route index element={<HomePage />} />
              <Route path="friends" element={<ProtectedRoute><FindFriendsPage /></ProtectedRoute>} />
              <Route path="my-friends" element={<ProtectedRoute><FriendsPage /></ProtectedRoute>} />
              <Route path="chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
              <Route path="meetups" element={<MeetupsPage />} />
              <Route path="clubs" element={<ClubsPage />} />
              <Route path="clubs/:id" element={<ProtectedRoute><ClubDetailPage /></ProtectedRoute>} />
              <Route path="blocks" element={<ProtectedRoute><BlockListPage /></ProtectedRoute>} />
              <Route path="login" element={<LoginPage />} />
              <Route path="signup" element={<SignupPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
              <Route path="reset-password" element={<ResetPasswordPage />} />
              <Route path="auth/callback" element={<AuthCallback />} />
              <Route path="profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="test-signup" element={<TestSignup />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
