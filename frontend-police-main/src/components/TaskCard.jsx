import { useState, useEffect } from 'react';
import Proof from './Proof';
import { getSessionUser } from '../api/client';
import {
  assignOfficer,
  getApiErrorMessage,
  getComplaintComments,
  getPoliceTeam,
  submitComplaintComment,
} from '../api/policeApi';

function getDaysAgo(dateString) {
  const now = new Date();
  const created = new Date(dateString);
  const diffTime = now - created;
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

const fallbackAvatar = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#cbd5e1"/><circle cx="32" cy="28" r="14" fill="#64748b"/><path d="M16 56c4-10 12-15 16-15s12 5 16 15" fill="#64748b"/></svg>')}`;

function getAgePillClasses(days, status) {
  if (status === 'Pending' || status === 'In Progress') {
    if (days <= 1) return 'bg-emerald-100 text-emerald-800';
    if (days <= 4) return 'bg-amber-100 text-amber-800';
    return 'bg-red-100 text-red-700';
  }
  if (status === 'Resolved') {
    if (days <= 1) return 'bg-red-100 text-red-700';
    if (days <= 4) return 'bg-amber-100 text-amber-800';
    return 'bg-emerald-100 text-emerald-800';
  }
  if (status === 'Closed') {
    return 'bg-slate-100 text-slate-700';
  }
  if (days <= 2) return 'bg-emerald-100 text-emerald-800';
  if (days <= 5) return 'bg-amber-100 text-amber-800';
  return 'bg-red-100 text-red-700';
}

const TaskModal = ({ task, onClose }) => {
  const [showAssignPopup, setShowAssignPopup] = useState(false);
  const [policeTeam, setPoliceTeam] = useState([]);
  const [selectedOfficers, setSelectedOfficers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCommentInput, setShowCommentInput] = useState(false);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);

  useEffect(() => {
    if (showAssignPopup) {
      getPoliceTeam()
        .then((data) => {
          const availableOfficers = (Array.isArray(data) ? data : []).filter((officer) => officer.is_busy !== 1 && officer.is_busy !== true);
          setPoliceTeam(availableOfficers);
        })
        .catch((error) => console.error('Error fetching police team:', error));
    }
  }, [showAssignPopup]);

  useEffect(() => {
    const complaintId = task.id ?? task.complaint_id;
    if (!complaintId) return;

    getComplaintComments(complaintId)
      .then((data) => setComments(Array.isArray(data) ? data : []))
      .catch((error) => {
        console.error('Error loading comments:', error);
        setComments([]);
      });
  }, [task.complaint_id, task.id]);

  const handleAssignClick = () => setShowAssignPopup(true);
  const handleCloseAssignPopup = () => {
    setShowAssignPopup(false);
    setSelectedOfficers([]);
    setSearchTerm('');
  };

  const handleOfficerSelect = (officerId) => {
    const normalizedId = Number(officerId);
    if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
      return;
    }

    setSelectedOfficers((prevSelected) =>
      prevSelected.includes(normalizedId)
        ? prevSelected.filter((id) => id !== normalizedId)
        : [...prevSelected, normalizedId]
    );
  };

  const handleConfirmAssignment = () => {
    selectedOfficers.forEach((policeId) => {
      assignOfficer(task.id ?? task.complaint_id, policeId)
        .then(() => {
          const userData = getSessionUser();
          if (userData?.id === policeId || userData?.police_id === policeId) {
            sessionStorage.setItem(
              'userData',
              JSON.stringify({
                ...userData,
                complaint_id: task.id ?? task.complaint_id,
                occupied: 1,
              })
            );
          }
        })
        .catch((error) => console.error('Error assigning officer:', error));
    });
    handleCloseAssignPopup();
  };

  const handleCommentSubmit = async () => {
    const trimmedComment = comment.trim();
    if (!trimmedComment) {
      return;
    }

    try {
      const currentUser = getSessionUser();
      await submitComplaintComment(task.id ?? task.complaint_id, currentUser?.id ?? currentUser?.police_id, trimmedComment);
      setComments((prevComments) => [
        ...prevComments,
        {
          id: Date.now(),
          comment: trimmedComment,
          police_id: currentUser?.id ?? currentUser?.police_id ?? null,
          created_at: new Date().toISOString(),
        },
      ]);
      setComment('');
      setShowCommentInput(false);
    } catch (error) {
      console.error('Error submitting comment:', error);
      alert(getApiErrorMessage(error, 'Failed to submit comment'));
    }
  };

  const filteredPoliceTeam = policeTeam.filter((officer) =>
    officer.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    officer.speciality.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!task) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 mx-auto w-full max-w-2xl overflow-hidden rounded-[28px] bg-white p-6 shadow-2xl dark:bg-slate-950">
        <h2 className="mb-5 text-2xl font-semibold text-slate-900 dark:text-white">Complaint Details</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <table className="w-full border-collapse text-sm">
            <tbody>
              {[
                ['Status', task.status],
                ['Complainant Name', task.complainant_name],
                ['Crime Type', task.crime_type],
                ['Crime Location', task.crime_location],
                ['Crime Description', task.crime_description],
              ].map(([label, value]) => (
                <tr key={label} className="border-b border-slate-200 dark:border-slate-700">
                  <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">{label}</td>
                  <td className="py-3 text-slate-800 dark:text-slate-100">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="w-full border-collapse text-sm">
            <tbody>
              {[
                ['City', task.city],
                ['State', task.state],
                ['Crime Date', new Date(task.crime_date).toLocaleString()],
                ['Date Filed', new Date(task.date_filed).toLocaleString()],
                ['Last Updated', new Date(task.last_updated).toLocaleString()],
                ['Comment', task.comment || 'No comment added yet'],
              ].map(([label, value]) => (
                <tr key={label} className="border-b border-slate-200 dark:border-slate-700">
                  <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">{label}</td>
                  <td className="py-3 text-slate-800 dark:text-slate-100">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getAgePillClasses(getDaysAgo(task.date_filed), task.status)}`}>
            {getDaysAgo(task.date_filed)} days
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Proof complaintId={task.id ?? task.complaint_id} />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={handleAssignClick}
            className="w-full rounded-3xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:w-auto"
          >
            Assign
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-3xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:w-auto"
          >
            Close
          </button>
        </div>

        <div className="mt-6 rounded-[24px] border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Comments</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">{comments.length}</span>
          </div>
          {comments.length > 0 ? (
            <div className="space-y-3">
              {comments.map((entry) => (
                <div key={entry.id ?? `${entry.created_at}-${entry.comment}`} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-950">
                  <p className="text-sm text-slate-700 dark:text-slate-200">{entry.comment}</p>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {entry.created_at ? new Date(entry.created_at).toLocaleString() : 'Just now'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">No comments yet.</p>
          )}
        </div>

        {showCommentInput ? (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              placeholder="Enter your comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCommentSubmit()}
              className="w-full rounded-3xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-900/50"
            />
            <button
              type="button"
              onClick={handleCommentSubmit}
              className="w-full rounded-3xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
            >
              Submit
            </button>
          </div>
        ) : (
          <div className="mt-6">
            <button
              type="button"
              onClick={() => setShowCommentInput(true)}
              className="rounded-3xl bg-slate-200 px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              Add Comment
            </button>
          </div>
        )}

        {showAssignPopup && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div
              className="w-full max-w-lg overflow-hidden rounded-[28px] bg-white p-6 shadow-2xl dark:bg-slate-950"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="mb-4 text-xl font-semibold text-slate-900 dark:text-white">Assign Task</h3>
              <input
                type="text"
                placeholder="Search by name or speciality"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-3xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-900/50"
              />
              <div className="mt-4 max-h-[60vh] space-y-3 overflow-y-auto border-t border-slate-200 pt-4 dark:border-slate-700">
                {filteredPoliceTeam.map((officer) => (
                  <label
                    key={officer.id}
                    className="flex cursor-pointer items-center gap-4 rounded-3xl border border-slate-200 bg-slate-50 p-3 transition hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <img
                      src={officer.photo || fallbackAvatar}
                      alt={officer.full_name}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900 dark:text-white">{officer.full_name}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{officer.speciality}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedOfficers.includes(Number(officer.id ?? officer.police_id))}
                      onChange={() => handleOfficerSelect(officer.id ?? officer.police_id)}
                      className="h-5 w-5 rounded border-slate-300 text-blue-600 transition focus:ring-blue-500"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleConfirmAssignment}
                  className="w-full rounded-3xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:w-auto"
                >
                  Confirm Assignment
                </button>
                <button
                  type="button"
                  onClick={handleCloseAssignPopup}
                  className="w-full rounded-3xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:w-auto"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const TaskCard = ({ task }) => {
  const [showModal, setShowModal] = useState(false);
  const [assignedOfficers, setAssignedOfficers] = useState([]);
  const userData = getSessionUser();

  useEffect(() => {
    getComplaintComments(task.id ?? task.complaint_id)
      .then(() => setAssignedOfficers([]))
      .catch((error) => console.error('Error loading officers:', error));
  }, [task.complaint_id, task.id]);

  const handleCardClick = () => setShowModal(true);
  const handleCloseModal = () => setShowModal(false);

  const isHighlighted = (task.id ?? task.complaint_id) === userData?.complaint_id && task.status !== 'Closed';

  return (
    <>
      <div
        draggable
        onDragStart={(e) => {
          if (task && task.id !== undefined) {
            e.dataTransfer.setData('application/json', JSON.stringify({ id: task.id }));
            e.currentTarget.style.opacity = '0.5';
          } else {
            e.preventDefault();
          }
        }}
        onDragEnd={(e) => {
          e.currentTarget.style.opacity = '1';
        }}
        onClick={handleCardClick}
        className={`cursor-pointer rounded-[24px] border border-transparent bg-white p-4 shadow-lg transition duration-200 hover:-translate-y-1 hover:shadow-2xl dark:border-slate-700 dark:bg-slate-900 ${isHighlighted ? 'ring-2 ring-blue-500' : ''}`}
        data-task-id={task.id}
      >
        <p className="mb-3 text-base font-semibold text-slate-900 dark:text-slate-100">{task.crime_type}</p>
        <p className={`truncate text-sm ${task.status === 'Closed' ? 'line-through text-slate-500' : 'text-slate-600 dark:text-slate-300'}`}>{task.crime_location}</p>
        <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getAgePillClasses(getDaysAgo(task.date_filed), task.status)}`}>
          {getDaysAgo(task.date_filed)} days
        </span>
        <div className="mt-4 flex items-center gap-2">
          {assignedOfficers.map((officer, index) => (
            <img
              key={officer.police_id}
              src={officer.photo || fallbackAvatar}
              alt={officer.full_name}
              className="h-8 w-8 rounded-full border-2 border-white object-cover shadow-sm dark:border-slate-900"
              style={{ marginLeft: index === 0 ? 0 : -12, zIndex: 10 - index }}
              title={officer.full_name}
            />
          ))}
        </div>
      </div>
      {showModal && <TaskModal task={task} onClose={handleCloseModal} />}
    </>
  );
};

export { TaskCard };
