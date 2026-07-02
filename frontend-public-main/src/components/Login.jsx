import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginCitizen } from '../api/publicApi.js';
import { setStoredUser } from '../utils/auth.js';
import ThemeToggle from './ThemeToggle.jsx';

const Login = () => {
  const [aadharCardNo, setAadharCardNo] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    const loginData = {
      aadhar_card: aadharCardNo,
      password,
    };

    try {
      const data = await loginCitizen(loginData);

      if (data?.success) {
        setStoredUser(data.data);
        navigate('/home');
      } else {
        setErrorMessage(data?.message || 'Login failed');
        setPassword('');
      }
    } catch (error) {
      console.error('Error during login:', error);
      setErrorMessage(error.message || 'An error occurred while trying to log in.');
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <ThemeToggle />
      <div className="mx-auto flex min-h-[80vh] max-w-5xl items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white/80 p-8 shadow-2xl shadow-slate-200/70 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-slate-950/40">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-semibold">Login</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Access your citizen dashboard securely.</p>
          </div>
          <form onSubmit={handleLogin} autoComplete="off" className="space-y-4">
            <div>
              <input
                type="text"
                inputMode="numeric"
                value={aadharCardNo}
                onChange={(e) => setAadharCardNo(e.target.value.replace(/\D/g, '').slice(0, 12))}
                placeholder="Aadhar Card Number"
                autoComplete="off"
                maxLength="12"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:focus:ring-blue-900"
              />
            </div>
            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoComplete="off"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:focus:ring-blue-900"
              />
            </div>
            {errorMessage && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{errorMessage}</div>}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
              <button type="submit" className="flex-1 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700">
                Login
              </button>
              <button type="button" onClick={() => navigate('/register')} className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                Register
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
