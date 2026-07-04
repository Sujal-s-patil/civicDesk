import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UserNav from './UserNav';
import { getCitizenComplaints, getComplaintEvidence } from '../api/publicApi.js';
import ThemeToggle from './ThemeToggle.jsx';

const Complaints = () => {
  const [complaints, setComplaints] = useState([]);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [error, setError] = useState(null);
  const [proofLinks, setProofLinks] = useState([]);
  const [isProofPopupVisible, setIsProofPopupVisible] = useState(false);
  const navigate = useNavigate();

  const fetchComplaints = async () => {
    try {
      const data = await getCitizenComplaints();
      setComplaints(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching complaints:', err);
      setError(err.message || 'An error occurred while fetching complaints.');
    }
  };

  const handleRowClick = (complaint) => {
    setSelectedComplaint(complaint);
  };

  const closePopup = () => {
    setSelectedComplaint(null);
  };

  const fetchProofLinks = async (complaintId) => {
    try {
      const data = await getComplaintEvidence(complaintId);
      setProofLinks(Array.isArray(data) ? data : []);
      setIsProofPopupVisible(true);
    } catch (err) {
      console.error('Error fetching proof links:', err);
    }
  };

  const closeProofPopup = () => {
    setIsProofPopupVisible(false);
    setProofLinks([]);
  };

  useEffect(() => {
    void (async () => {
      await fetchComplaints();
    })();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') {
        return;
      }

      if (isProofPopupVisible) {
        closeProofPopup();
        return;
      }

      if (selectedComplaint) {
        closePopup();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProofPopupVisible, selectedComplaint]);

  const getProofFileType = (fileLink) => {
    const fileExtension = fileLink.split('.').pop()?.toLowerCase() || '';

    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(fileExtension)) {
      return 'Image File';
    }

    if (['mp4', 'webm', 'ogg', 'mov', 'mkv'].includes(fileExtension)) {
      return 'Video File';
    }

    if (fileExtension === 'pdf') {
      return 'PDF File';
    }

    if (['doc', 'docx'].includes(fileExtension)) {
      return 'Word File';
    }

    return `${fileExtension.toUpperCase()} File`;
  };

  const renderedProofFiles = proofLinks
    .sort((a, b) => {
      const getTypePriority = (file) => {
        const extension = file.link.split('.').pop().toLowerCase();
        if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(extension)) return 1;
        if (['mp4', 'webm', 'ogg', 'mov', 'mkv'].includes(extension)) return 2;
        return 3;
      };
      return getTypePriority(a) - getTypePriority(b);
    })
    .reduce((acc, file) => {
      acc.push({ ...file, type: getProofFileType(file.link) });
      return acc;
    }, [])
    .map((file, index, array) => {
      const typeCount = array.filter((f) => f.type === file.type).indexOf(file) + 1;
      if (file.type === 'Image File') {
        return (
          <div key={index} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
            <img src={file.link} alt={`Proof ${index + 1}`} className="h-48 w-full cursor-pointer object-cover" onClick={() => window.open(file.link, '_blank')} />
          </div>
        );
      }

      return (
        <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
          <a href={file.link} target="_blank" rel="noopener noreferrer" download className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
            {`${file.type} ${typeCount}`}
          </a>
        </div>
      );
    });

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <ThemeToggle />
      <UserNav />
      <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-slate-200 bg-white/80 p-8 shadow-2xl shadow-slate-200/70 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-slate-950/40">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-semibold">Your Complaints</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Review your filed cases and their current status.</p>
          </div>
        </div>
        {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
        {complaints.length > 0 ? (
          <>
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-800/80">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Crime Type</th>
                    <th className="px-4 py-3 font-semibold">Crime Location</th>
                    <th className="px-4 py-3 font-semibold">Date Filed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-700 dark:bg-slate-900">
                  {complaints.map((complaint) => (
                    <tr key={complaint.id} onClick={() => handleRowClick(complaint)} className="cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {complaint.status?.toLowerCase() === 'resolved' && '✓'}
                            {complaint.status?.toLowerCase() === 'in progress' && '↻'}
                            {complaint.status?.toLowerCase() === 'pending' && '•'}
                            {complaint.status?.toLowerCase() === 'closed' && '◌'}
                          </span>
                          {complaint.status}
                        </div>
                      </td>
                      <td className="px-4 py-3">{complaint.crime_type}</td>
                      <td className="px-4 py-3">{complaint.crime_location}</td>
                      <td className="px-4 py-3">{complaint.crime_date ? new Date(complaint.crime_date).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6">
              <button className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800" onClick={() => navigate('/home')}>
                Back to Dashboard
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">No complaints found.</p>
            <div className="mt-6">
              <button className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800" onClick={() => navigate('/home')}>
                Back to Dashboard
              </button>
            </div>
          </>
        )}

        {selectedComplaint && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/55 px-4 backdrop-blur-sm dark:bg-slate-950/50" onClick={closePopup}>
            <div className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xl font-semibold">Complaint Details</h3>
                <button className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" onClick={closePopup}>
                  ✖
                </button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-700">
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    <tr>
                      <th className="bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-800/80">Complainant</th>
                      <td className="px-4 py-3">{selectedComplaint.complainant_name}</td>
                      <th className="bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-800/80">Status</th>
                      <td className="px-4 py-3">{selectedComplaint.status}</td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-800/80">Crime Type</th>
                      <td className="px-4 py-3">{selectedComplaint.crime_type}</td>
                      <th className="bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-800/80">Crime Date</th>
                      <td className="px-4 py-3">{selectedComplaint.crime_date ? new Date(selectedComplaint.crime_date).toLocaleDateString() : '—'}</td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-800/80">Crime Location</th>
                      <td className="px-4 py-3">{selectedComplaint.crime_location}</td>
                      <th className="bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-800/80">City</th>
                      <td className="px-4 py-3">{selectedComplaint.city}</td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-800/80">State</th>
                      <td className="px-4 py-3">{selectedComplaint.state}</td>
                      <th className="bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-800/80">Filed On</th>
                      <td className="px-4 py-3">{selectedComplaint.created_at ? new Date(selectedComplaint.created_at).toLocaleString() : '—'}</td>
                    </tr>
                    <tr>
                      <th className="bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-800/80">Crime Description</th>
                      <td className="px-4 py-3" colSpan="3">{selectedComplaint.crime_description || 'No description provided.'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                <p className="font-semibold">Uploaded Proof:</p>
                <button className="mt-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700" onClick={() => fetchProofLinks(selectedComplaint.id)}>
                  Download Proof
                </button>
              </div>
            </div>
          </div>
        )}

        {isProofPopupVisible && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/55 px-4 backdrop-blur-sm dark:bg-slate-950/50" onClick={closeProofPopup}>
            <div className="w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xl font-semibold">Proof Files</h3>
                <button className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800" onClick={closeProofPopup}>
                  ✖
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {proofLinks.length > 0 ? renderedProofFiles : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No proof files available.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Complaints;
