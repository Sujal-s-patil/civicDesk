import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearStoredUser, getStoredUser } from '../utils/auth.js';

const UserNav = () => {
  const [showProfilePopup, setShowProfilePopup] = useState(false);
  const [showLogoutConfirmation, setShowLogoutConfirmation] = useState(false);
  const profilePopupRef = useRef(null);
  const logoutConfirmationRef = useRef(null);
  const navigate = useNavigate();
  const userData = getStoredUser();

  const toggleProfilePopup = () => {
    setShowProfilePopup((current) => !current);
  };

  const closeProfilePopup = () => {
    setShowProfilePopup(false);
  };

  const showLogoutConfirmationPopup = () => {
    setShowLogoutConfirmation(true);
  };

  const cancelLogout = () => {
    setShowLogoutConfirmation(false);
  };

  const handleLogout = () => {
    clearStoredUser();
    navigate('/');
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profilePopupRef.current && !profilePopupRef.current.contains(event.target) && !event.target.closest('[data-profile-trigger]')) {
        setShowProfilePopup(false);
      }
    };

    if (showProfilePopup) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfilePopup]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profilePopupRef.current &&
        !profilePopupRef.current.contains(event.target) &&
        !event.target.closest('[data-profile-trigger]')
      ) {
        setShowProfilePopup(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowProfilePopup(false);
      }
    };

    if (showProfilePopup) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showProfilePopup]);

  return (
    <div className="mx-auto flex max-w-6xl justify-end px-2">
      <div className="relative flex items-center gap-3">
        <div className="relative">
          <button data-profile-trigger="true" className="flex items-center gap-3 rounded-full border border-slate-300 bg-white px-3 py-2 shadow-sm transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800" onClick={toggleProfilePopup}>
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              {userData?.photo ? (
                <img src={userData.photo} alt={userData.full_name || 'Profile'} className="h-full w-full object-cover" />
              ) : (
                <svg className="h-6 w-6 text-slate-600 dark:text-slate-300" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
              )}
            </div>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Profile</span>
          </button>
          {showProfilePopup && (
            <div className="absolute right-0 z-40 mt-3 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900" ref={profilePopupRef}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-semibold">User Profile</h3>
                <button className="rounded-full p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" onClick={closeProfilePopup}>✖</button>
              </div>
              <div className="mb-4 flex justify-center">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  {userData?.photo ? (
                    <img src={userData.photo} alt={userData.full_name || 'Profile'} className="h-full w-full object-cover" />
                  ) : (
                    <svg className="h-10 w-10 text-slate-600 dark:text-slate-300" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                    </svg>
                  )}
                </div>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="font-medium text-slate-500 dark:text-slate-400">Name</span>
                  <span className="text-right text-slate-700 dark:text-slate-200">{userData?.full_name || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="font-medium text-slate-500 dark:text-slate-400">Aadhar No</span>
                  <span className="text-right text-slate-700 dark:text-slate-200">{userData?.aadhar_card || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="font-medium text-slate-500 dark:text-slate-400">Phone No</span>
                  <span className="text-right text-slate-700 dark:text-slate-200">{userData?.phone_no || 'N/A'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="font-medium text-slate-500 dark:text-slate-400">Address</span>
                  <span className="text-right text-slate-700 dark:text-slate-200">{[userData?.address, userData?.city, userData?.state].filter(Boolean).join(', ')}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <button data-logout-trigger="true" className="rounded-full border border-slate-300 bg-white p-3 shadow-sm transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800" onClick={showLogoutConfirmationPopup}>
          <span className="text-xl text-slate-700 dark:text-slate-200">⏻</span>
        </button>
      </div>

      {showLogoutConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900" ref={logoutConfirmationRef}>
            <h3 className="text-lg font-semibold">Confirm Logout</h3>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">Are you sure you want to log out?</p>
            <div className="mt-6 flex justify-end gap-3">
              <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300" onClick={cancelLogout}>Cancel</button>
              <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white" onClick={handleLogout}>Logout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserNav;
