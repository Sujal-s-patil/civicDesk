import { useEffect, useState } from 'react';
import { getPoliceTeam } from '../api/policeApi';

const PoliceTeamCard = ({ complaintId }) => {
  const [officers, setOfficers] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const fetchOfficers = async () => {
      try {
        const data = await getPoliceTeam();
        setOfficers(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Error loading officers:', error);
        setOfficers([]);
      }
    };

    if (complaintId) {
      fetchOfficers();
    }
  }, [complaintId]);

  const handleCardClick = () => {
    if (officers.length > 0) {
      setIsModalOpen(true);
    }
  };

  return (
    <>
      <div
        onClick={handleCardClick}
        className="mx-auto w-full max-w-xs cursor-pointer overflow-hidden rounded-[28px] border border-slate-200 bg-white p-5 text-center shadow-lg transition hover:-translate-y-1 hover:shadow-xl dark:border-slate-700 dark:bg-slate-950"
      >
        <div className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Assigned Police Team</div>
        <div className="flex justify-center gap-[-14px]">
          {officers.length > 0 ? (
            officers.map((officer, index) => (
              <img
                key={officer.police_id || index}
                src={officer.photo}
                alt={officer.full_name}
                className="h-16 w-16 rounded-full border-4 border-white object-cover shadow-md dark:border-slate-900"
                style={{ marginLeft: index === 0 ? 0 : -18, zIndex: 10 - index }}
              />
            ))
          ) : (
            <div className="rounded-3xl bg-slate-100 px-4 py-5 text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-300">
              No officers assigned to this complaint.
            </div>
          )}
        </div>
      </div>

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg overflow-hidden rounded-[28px] bg-white p-6 shadow-2xl dark:bg-slate-950">
            <h2 className="mb-4 text-2xl font-semibold text-slate-900 dark:text-white">Police Officers</h2>
            <div className="space-y-4">
              {officers.map((officer) => (
                <div key={officer.police_id} className="flex items-center gap-4 rounded-3xl border border-slate-200 p-4 transition hover:border-slate-300 dark:border-slate-700">
                  <img
                    src={officer.photo}
                    alt={officer.full_name}
                    className="h-16 w-16 rounded-full object-cover"
                  />
                  <div>
                    <div className="text-lg font-semibold text-slate-900 dark:text-white">{officer.full_name}</div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">{officer.speciality}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PoliceTeamCard;
