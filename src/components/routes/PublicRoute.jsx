import React from 'react';
import { useSelector } from 'react-redux';
import { Navigate} from 'react-router-dom';
import { peekReturnTo } from '@/features/auth/returnTo';
import { LogoMark } from '@/components/brand/Logo';

const PublicRoute = ({ children }) => {
  const { user, isInitialized, loading } = useSelector((state) => state.auth);
  // console.log("User-PublicRoute:",user)
 

  // Show loading while checking authentication status
   if (!isInitialized || loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <LogoMark className="h-10 w-10 animate-pulse" />
      </div>
    );
  }

  // Redirect to dashboard if user is already logged in
  if (user && user.is_verified) {
    return <Navigate to={peekReturnTo() || '/dashboard'} replace />;
  }

  // Render the public component if no user is logged in
  return children;
};

export default PublicRoute;