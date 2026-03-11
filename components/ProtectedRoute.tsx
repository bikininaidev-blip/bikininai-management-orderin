import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }: { children?: React.ReactNode }) {
  const { user, isLoading, isBootstrapped, activeBusiness, accessibleBusinesses } = useAuth();
  const location = useLocation();

  // Wait until boot finished once
  if (!isBootstrapped || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  // Only enforce business selection after list loaded
  const businessesLoaded = Array.isArray(accessibleBusinesses);
  if (businessesLoaded && accessibleBusinesses.length > 0 && !activeBusiness) {
    return <Navigate to="/select-business" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
