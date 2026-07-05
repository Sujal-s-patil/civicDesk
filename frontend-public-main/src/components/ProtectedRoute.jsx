import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { getCitizenProfile } from '../api/publicApi.js';
import { clearStoredUser } from '../utils/auth.js';

const ProtectedRoute = ({ children }) => {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let isMounted = true;

    async function verifySession() {
      try {
        await getCitizenProfile();

        if (isMounted) {
          setStatus('allowed');
        }
      } catch (error) {
        clearStoredUser();

        if (isMounted) {
          setStatus('blocked');
        }
      }
    }

    verifySession();

    return () => {
      isMounted = false;
    };
  }, []);

  if (status === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-slate-700 dark:bg-slate-950 dark:text-slate-200">
        Verifying session...
      </div>
    );
  }

  if (status === 'blocked') {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
