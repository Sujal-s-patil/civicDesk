import { useNavigate } from 'react-router-dom';
import UserNav from './UserNav';
import ThemeToggle from './ThemeToggle.jsx';

const Dashboard = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <ThemeToggle />
      <UserNav />

      <div className="mx-auto mt-8 flex max-w-3xl flex-col items-center rounded-2xl border border-slate-200 bg-white/80 px-8 py-12 text-center shadow-2xl shadow-slate-200/70 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-slate-950/40">
        <h2 className="text-3xl font-semibold">Dashboard</h2>
        <p className="mt-3 text-lg text-slate-600 dark:text-slate-300">Welcome to the Dashboard. Please select an action:</p>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row">
          <button className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700" onClick={() => navigate('/complaints')}>
            Check Complaint
          </button>
          <button className="rounded-xl border border-slate-300 px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800" onClick={() => navigate('/file-complaint')}>
            File a Complaint
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
