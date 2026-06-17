import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthPage } from '@/components/AuthPage';
import { useAuth } from '@/hooks/AuthContext';
import { CustomerConfirmPage } from '@/pages/CustomerConfirmPage';
import { CustomerDashboard } from '@/pages/CustomerDashboard';
import { DriverDashboard } from '@/pages/DriverDashboard';
import { DriverDeliveryDetailPage } from '@/pages/DriverDeliveryDetailPage';
import { NewDeliveryPage } from '@/pages/NewDeliveryPage';

function AuthGuard({
  children,
  requireAuth,
}: {
  children: React.ReactNode;
  requireAuth: boolean;
}) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (requireAuth && !isAuthenticated) return <Navigate to="/auth" replace />;
  if (!requireAuth && isAuthenticated) return <Navigate to="/" replace />;

  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/auth"
          element={
            <AuthGuard requireAuth={false}>
              <AuthPage />
            </AuthGuard>
          }
        />
        <Route
          path="/driver"
          element={
            <AuthGuard requireAuth={true}>
              <DriverDashboard />
            </AuthGuard>
          }
        />
        <Route
          path="/driver/new"
          element={
            <AuthGuard requireAuth={true}>
              <NewDeliveryPage />
            </AuthGuard>
          }
        />
        <Route
          path="/driver/:id"
          element={
            <AuthGuard requireAuth={true}>
              <DriverDeliveryDetailPage />
            </AuthGuard>
          }
        />
        <Route
          path="/customer"
          element={
            <AuthGuard requireAuth={true}>
              <CustomerDashboard />
            </AuthGuard>
          }
        />
        <Route
          path="/customer/:id"
          element={
            <AuthGuard requireAuth={true}>
              <CustomerConfirmPage />
            </AuthGuard>
          }
        />
        <Route path="/" element={<Navigate to="/driver" replace />} />
        <Route path="*" element={<Navigate to="/driver" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
