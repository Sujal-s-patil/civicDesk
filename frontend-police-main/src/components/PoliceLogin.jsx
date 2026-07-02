import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApiErrorMessage, loginPolice } from '../api/policeApi';
import ThemeToggleButton from './common/ThemeToggleButton';

const PoliceLogin = () => {
  const [policeId, setPoliceId] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      document.body.classList.add('dark');
      return true;
    }
    return false;
  });
  const navigate = useNavigate();

  const toggleTheme = () => {
    const nextMode = !isDarkMode;
    setIsDarkMode(nextMode);
    if (nextMode) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const loginData = {
      police_id: policeId,
      password,
    };

    try {
      const data = await loginPolice(loginData);
      const user = data?.data || data?.[0] || null;
      if (user) {
        sessionStorage.setItem('userData', JSON.stringify(user));
        navigate('/home');
      } else {
        setErrorMessage(data?.message || 'Login failed');
        setPassword('');
      }
    } catch (error) {
      console.error('Error during login:', error);
      setErrorMessage(getApiErrorMessage(error, 'An error occurred while trying to log in.'));
      setPassword('');
    }
  };

  return (
    <>
      <ThemeToggleButton isDarkMode={isDarkMode} onToggle={toggleTheme} />
      <div className="min-h-screen bg-slate-100 px-4 py-10 transition-colors duration-300 dark:bg-slate-950">
        <div className="mx-auto max-w-md rounded-[28px] bg-white p-10 shadow-2xl shadow-slate-200 transition duration-300 hover:-translate-y-1 dark:bg-slate-900">
          <h2 className="mb-8 text-center text-3xl font-semibold text-slate-900 dark:text-white">Police Login</h2>
          <form onSubmit={handleLogin} autoComplete="off" className="flex flex-col gap-4">
            <input
              className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-900/50"
              type="text"
              value={policeId}
              onChange={(e) => setPoliceId(e.target.value)}
              placeholder="Police ID"
              autoComplete="off"
              maxLength="12"
            />
            <input
              className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-900/50"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              autoComplete="off"
            />
            {errorMessage && (
              <div className="rounded-3xl bg-red-100 px-4 py-3 text-sm font-semibold text-red-700 dark:bg-red-900/80 dark:text-red-200">
                {errorMessage}
              </div>
            )}
            <button
              type="submit"
              className="rounded-3xl bg-blue-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-blue-700"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="rounded-3xl bg-emerald-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-emerald-700"
            >
              Register
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

export default PoliceLogin;
