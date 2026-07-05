import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Navigate, Routes, Route } from 'react-router-dom';
import { getCitizenProfile } from './api/publicApi';
import Login from './components/Login';
import Registration from './components/Registration';
import Dashboard from './components/Dashboard';
import Complaints from './components/Complaints';
import FileComplaint from './components/FileComplaint';
import ProtectedRoute from './components/ProtectedRoute';

const SessionGate = () => {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    let isMounted = true;

    async function verifySession() {
      try {
        await getCitizenProfile();

        if (isMounted) {
          setStatus('authenticated');
        }
      } catch (error) {
        if (isMounted) {
          setStatus('anonymous');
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
        Checking session...
      </div>
    );
  }

  if (status === 'authenticated') {
    return <Navigate to="/home" replace />;
  }

  return <Login />;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<SessionGate />} />
        <Route path="/register" element={<Registration />} />
        <Route path="/home" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/complaints" element={<ProtectedRoute><Complaints /></ProtectedRoute>} />
        <Route path="/file-complaint" element={<ProtectedRoute><FileComplaint /></ProtectedRoute>} />
      </Routes>
    </Router>
  );
}

export default App;
