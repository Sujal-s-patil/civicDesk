import { useEffect, useRef, useState } from 'react';
import { getSessionUser } from '../api/client';
import { getCriminalRecords, getPoliceTeam } from '../api/policeApi';

const fallbackAvatar = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#cbd5e1"/><circle cx="32" cy="28" r="14" fill="#64748b"/><path d="M16 56c4-10 12-15 16-15s12 5 16 15" fill="#64748b"/></svg>')}`;

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(true);
  const sidebarRef = useRef(null);
  const profilePopupRef = useRef(null);
  const userData = getSessionUser();
  const [selectedItem, setSelectedItem] = useState(null);
  const [policeTeam, setPoliceTeam] = useState([]);
  const [criminals, setCriminals] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [showProfilePopup, setShowProfilePopup] = useState(false);
  const safeUserData = userData ?? {};
  const profileName = safeUserData.full_name || 'Police User';
  const profileId = safeUserData.police_id || 'N/A';

  const closeProfilePopup = () => {
    setShowProfilePopup(false);
  };

  const toggleProfilePopup = () => {
    if (showProfilePopup) {
      closeProfilePopup();
    } else {
      setShowProfilePopup(true);
    }
  };

  useEffect(() => {
    getPoliceTeam()
      .then((data) => setPoliceTeam(Array.isArray(data) ? data : []))
      .catch((error) => console.error('Error fetching police team data:', error));

    getCriminalRecords()
      .then((data) => setCriminals(Array.isArray(data) ? data : []))
      .catch((error) => console.error('Error fetching criminal records:', error));
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        setCollapsed(true);
        setSelectedItem(null);
        setSelectedPerson(null);
      }

      const isClickInPopup = profilePopupRef.current && profilePopupRef.current.contains(event.target);
      const isClickInProfileToggle = event.target.closest('.user-profile');

      if (showProfilePopup && !isClickInPopup && !isClickInProfileToggle) {
        closeProfilePopup();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showProfilePopup]);

  useEffect(() => {
    const event = new CustomEvent('sidebarStateChange', {
      detail: { expanded: !collapsed },
    });
    window.dispatchEvent(event);
  }, [collapsed]);

  const handleBackClick = () => {
    setSelectedItem(null);
    setSearchQuery('');
  };

  const renderDetails = (data) => {
    const filteredData = data.filter((item) =>
      (item.full_name || item.name).toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div className="flex h-full flex-col gap-4 overflow-hidden rounded-[28px] bg-white/10 p-4 backdrop-blur-xl dark:bg-slate-950/60">
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 rounded-3xl border border-slate-300 bg-white/90 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-900/50"
          />
          <button
            type="button"
            onClick={handleBackClick}
            className="h-12 w-12 rounded-3xl border border-slate-200 bg-white text-slate-900 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            aria-label="Back"
          >
            ←
          </button>
        </div>
        <div className="flex grow flex-col gap-3 overflow-y-auto">
          {filteredData.map((item, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setSelectedPerson(item)}
              className={`flex items-center gap-3 rounded-[28px] border p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${selectedPerson === item ? 'border-blue-500 bg-slate-100 dark:border-blue-400 dark:bg-slate-800' : 'border-slate-200 bg-white/80 dark:border-slate-700 dark:bg-slate-900/80'}`}
            >
              <img
                src={item.photo}
                alt={item.full_name || item.name}
                className="h-16 w-16 rounded-full object-cover"
              />
              {!collapsed && (
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">{item.full_name || item.name}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {selectedItem === 'Police' ? item.post : `Crime: ${item.crime}`}
                  </p>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div
      ref={sidebarRef}
      className={`fixed inset-y-0 left-0 z-40 flex flex-col justify-between overflow-hidden bg-gradient-to-b from-sky-700 to-slate-900 text-white transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}`}
    >
      <div className="flex flex-col gap-4 px-2 py-4">
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              const nextCollapsed = !collapsed;
              setCollapsed(nextCollapsed);
              if (nextCollapsed) {
                setSelectedPerson(null);
                setShowProfilePopup(false);
              } else if (!collapsed) {
                setSelectedPerson(null);
                setSelectedItem(null);
                setShowProfilePopup(false);
              }
            }}
            className="inline-flex h-12 w-12 items-center justify-center rounded-3xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <span className="text-xl">{collapsed ? '☰' : '✕'}</span>
          </button>
        </div>

        <nav className={`flex flex-col gap-3 ${collapsed ? 'items-center' : 'items-stretch'}`}>
          <SidebarItem
            icon={<span className="text-lg">👮</span>}
            label="Police"
            collapsed={collapsed}
            isActive={selectedItem === 'Police'}
            onClick={() => {
              setCollapsed(false);
              setSelectedItem(selectedItem === 'Police' ? null : 'Police');
              setSearchQuery('');
              setSelectedPerson(null);
              setShowProfilePopup(false);
            }}
          />
          {!collapsed && selectedItem === 'Police' && renderDetails(policeTeam)}

          <SidebarItem
            icon={<span className="text-lg">🧑‍⚖️</span>}
            label="Criminals"
            collapsed={collapsed}
            isActive={selectedItem === 'Criminals'}
            onClick={() => {
              setCollapsed(false);
              setSelectedItem(selectedItem === 'Criminals' ? null : 'Criminals');
              setSearchQuery('');
              setSelectedPerson(null);
              setShowProfilePopup(false);
            }}
          />
          {!collapsed && selectedItem === 'Criminals' && renderDetails(criminals)}
        </nav>
      </div>

      <div className="relative border-t border-white/10 p-4">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleProfilePopup();
          }}
          className="user-profile flex w-full items-center gap-3 rounded-3xl border border-white/10 bg-white/10 px-3 py-3 transition hover:bg-white/20"
        >
          <img
            src={safeUserData.photo || fallbackAvatar}
            alt={profileName}
            className="h-12 w-12 rounded-full object-cover"
          />
          {!collapsed && (
            <div>
              <p className="text-sm font-semibold">{profileName}</p>
              <p className="text-xs text-slate-200">{profileId}</p>
            </div>
          )}
        </button>

        {showProfilePopup && (
          <div
            ref={profilePopupRef}
            className={`absolute top-4 z-50 ${collapsed ? 'left-full ml-3' : 'right-0'} w-[320px] rounded-[28px] border border-white/10 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-950`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={safeUserData.photo || fallbackAvatar}
                  alt={profileName}
                  className="h-16 w-16 rounded-full object-cover"
                />
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{profileName}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{profileId}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeProfilePopup}
                className="rounded-full border border-slate-200 px-3 py-2 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>
            <div className="mt-5 grid gap-3 text-sm text-slate-700 dark:text-slate-300">
              {[
                ['Post', safeUserData.post || 'N/A'],
                ['Aadhar Card', safeUserData.aadhar_card || 'N/A'],
                ['Email', safeUserData.email || 'N/A'],
                ['Phone', safeUserData.phone_no || 'N/A'],
                ['City', safeUserData.city || 'N/A'],
                ['Address', safeUserData.address || 'N/A'],
              ].map(([label, value]) => (
                <div key={label} className="grid grid-cols-[110px_1fr] gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{label}</span>
                  <span>{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SidebarItem = ({ icon, label, collapsed, onClick, isActive }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 rounded-3xl px-4 py-3 text-left transition ${isActive ? 'bg-white/20 text-white' : 'bg-white/5 text-slate-100 hover:bg-white/10'
        } ${collapsed ? 'justify-center' : ''}`}
    >
      <span className="text-lg">{icon}</span>
      {!collapsed && <span className="font-medium">{label}</span>}
    </button>
  );
};

export default Sidebar;
