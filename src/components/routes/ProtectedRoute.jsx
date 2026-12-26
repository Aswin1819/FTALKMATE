import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import { consumeReturnTo, peekReturnTo, rememberReturnTo } from '@/features/auth/returnTo';
import { LogoMark } from '@/components/brand/Logo';
import { syncSession } from '@/features/auth/authThunks';

let synced = false; // once per page load

export default function ProtectedRoute({ children }) {
  const dispatch = useDispatch();
  const { user, isInitialized, loading } = useSelector((s) => s.auth);
  const location = useLocation();

  useEffect(() => {
    if (user && !synced) { synced = true; dispatch(syncSession()); }
  }, [user, dispatch]);

  if (!isInitialized || loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <LogoMark className="h-10 w-10 animate-pulse" />
      </div>
    );
  }
  if (user && peekReturnTo() === location.pathname + location.search) consumeReturnTo(); // arrived
  if (!user) {
    rememberReturnTo(location.pathname + location.search);
    return <Navigate to="/auth" replace />;
  }
  return children;
}
