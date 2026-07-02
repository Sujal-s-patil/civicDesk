import { Navigate, useLocation } from 'react-router-dom';
import { getSessionUser } from '../api/client';

function ProtectedRoute({ children }) {
  const location = useLocation();
  const user = getSessionUser();

  if (!user) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return children;
}

export default ProtectedRoute;
