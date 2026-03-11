
import React, { useState, useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './routes';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { MobileRestriction } from '../components/MobileRestriction';
import LoginPage from '../pages/LoginPage';

// Custom hook to detect mobile screen width
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return isMobile;
};

// Wrapper to handle conditional rendering based on Auth
const AppContent = () => {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Router handles authentication redirection
  return <RouterProvider router={router} />;
};

export default function App() {
  const isMobile = useIsMobile();

  if (isMobile) {
    return <MobileRestriction />;
  }

  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
