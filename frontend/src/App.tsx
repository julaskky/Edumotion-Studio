
import type { ReactNode } from "react";

import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Clapperboard } from "lucide-react";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import { authService } from "./services/authService";
import { useAuthStore } from "./stores/authStore";

import ProjectsPage from "./pages/ProjectsPage";
import CreateProjectPage from "./pages/CreateProjectPage";
import ProjectDetailsPage from "./pages/ProjectDetailsPage";




function AppLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090b10]">
      <div className="text-center">
        <div className="gradient-button mx-auto flex h-12 w-12 items-center justify-center rounded-2xl">
          <Clapperboard size={23} />
        </div>
        <div className="font-display mt-5 text-lg font-semibold">
          EduMotion <span className="text-violet-300">Studio</span>
        </div>
        <div className="mt-3 text-xs text-slate-500">Preparing your creative workspace...</div>
        <div className="mx-auto mt-5 h-1 w-32 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-violet-400" />
        </div>
      </div>
    </div>
  );
}


function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user } = useAuthStore();

  if (!user) return <Navigate to="/login" replace />;

  return children;
}

export default function App() {
  const { initialize, setAuth, logout } = useAuthStore();
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;

    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener("edumotion:unauthorized", handleUnauthorized);

    const verifySession = async () => {
      initialize();

      const token = localStorage.getItem("edumotion_access_token");

      if (!token) {
        if (active) setCheckingSession(false);
        return;
      }

      try {
        const user = await authService.me();
        if (active) setAuth(token, user);
      } catch {
        if (active) logout();
      } finally {
        if (active) setCheckingSession(false);
      }
    };

    void verifySession();

    return () => {
      active = false;
      window.removeEventListener("edumotion:unauthorized", handleUnauthorized);
    };
  }, [initialize, setAuth, logout]);

  if (checkingSession) return <AppLoader />;

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>}/>
      <Route path="/projects" element={<ProtectedRoute><ProjectsPage /></ProtectedRoute>}/>
      <Route path="/projects/new" element={<ProtectedRoute><CreateProjectPage /></ProtectedRoute>}/>
      <Route path="/projects/:projectId" element={<ProtectedRoute><ProjectDetailsPage /></ProtectedRoute>}/>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
