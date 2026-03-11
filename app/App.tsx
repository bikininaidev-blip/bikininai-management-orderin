import React, { useState, useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './routes';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { MobileRestriction } from '../components/MobileRestriction';
import LoginPage from '../pages/LoginPage';

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return isMobile;
};

const AppContent = () => {
  const { isAuthenticated, isLoading, isBootstrapped } = useAuth() as any;

  // ✅ Always block UI until we have finished the first auth bootstrap.
  // This removes the "LoginPage flash" on refresh.
  if (!isBootstrapped || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return <RouterProvider router={router} />;
};

export default function App() {
  const isMobile = useIsMobile();
  if (isMobile) return <MobileRestriction />;

  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
