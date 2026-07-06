import { useState, useEffect } from 'react';
import Proof from './Proof';
import { getSessionUser } from '../api/client';
import {
  assignOfficer,
  getApiErrorMessage,
  getComplaintComments,
  getPoliceTeam,
  submitComplaintComment,
  updateComplaintSeverity
} from '../api/policeApi';

const SEVERITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

function getDaysAgo(dateString) {
  const now = new Date();
  const created = new Date(dateString);
  const diffTime = now - created;
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

const fallbackAvatar = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#cbd5e1"/><circle cx="32" cy="28" r="14" fill="#64748b"/><path d="M16 56c4-10 12-15 16-15s12 5 16 15" fill="#64748b"/></svg>')}`;

function getAgePillClasses(days, status) {
  if (status === 'Pending' || status === 'In Progress') {
    if (days <= 1) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300';
    if (days <= 4) return 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
    return 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300';
  }
  if (status === 'Resolved') {
    if (days <= 1) return 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300';
    if (days <= 4) return 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300';
  }
  if (status === 'Closed') {
    return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
  if (days <= 2) return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300';
  if (days <= 5) return 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300';
  return 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300';
}

function getSeverityBadgeClasses(severity) {
  switch (severity) {
    case 'Low':
      return 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300';
    case 'Medium':
      return 'border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300';
    case 'High':
      return 'border border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-300';
    case 'Critical':
      return 'border border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300';
    default:
      return 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

function getStatusBadgeClasses(status) {
  switch (status) {
    case 'Pending':
      return 'border border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300';
    case 'In Progress':
      return 'border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300';
    case 'Resolved':
      return 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300';
    case 'Closed':
      return 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
    default:
      return 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
}

const DetailItem = ({ label, value, full = false }) => (
  <div
    className={`rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/70 ${
      full ? 'md:col-span-2' : ''
    }`}
  >
    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
      {label}
    </p>
    <p className="mt-2 text-sm font-medium leading-6 text-slate-900 dark:text-slate-100">
      {value}
    </p>
  </div>
);

const PanelCard = ({ title, subtitle, right, children }) => (
  <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
        {subtitle ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        ) : null}
      </div>
      {right}
    </div>
    {children}
  </section>
);

const TaskModal = ({ task, onClose }) => {
  const [showAssignPopup, setShowAssignPopup] = useState(false);
  const [policeTeam, setPoliceTeam] = useState([]);
  const [selectedOfficers, setSelectedOfficers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCommentInput, setShowCommentInput] = useState(false);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [severity, setSeverity] = useState(task?.reported_severity || '');
  const [originalSeverity, setOriginalSeverity] = useState(task?.reported_severity || '');
  const [isUpdatingSeverity, setIsUpdatingSeverity] = useState(false);
  const [severityMessage, setSeverityMessage] = useState('');
  const [severityError, setSeverityError] = useState('');

  useEffect(() => {
    if (showAssignPopup) {
      getPoliceTeam()
        .then((data) => {
          const availableOfficers = (Array.isArray(data) ? data : []).filter(
            (officer) => officer.is_busy !== 1 && officer.is_busy !== true
          );
          setPoliceTeam(availableOfficers);
        })
        .catch((error) => console.error('Error fetching police team:', error));
    }
  }, [showAssignPopup]);

  useEffect(() => {
    const complaintId = task?.id ?? task?.complaint_id;
    if (!complaintId) return;

    getComplaintComments(complaintId)
      .then((data) => setComments(Array.isArray(data) ? data : []))
      .catch((error) => {
        console.error('Error loading comments:', error);
        setComments([]);
      });
  }, [task?.complaint_id, task?.id]);

  useEffect(() => {
    const reportedSeverity = task?.reported_severity || '';
    setSeverity(reportedSeverity);
    setOriginalSeverity(reportedSeverity);
    setSeverityMessage('');
    setSeverityError('');
  }, [task?.complaint_id, task?.id, task?.reported_severity]);

  const handleAssignClick = () => setShowAssignPopup(true);

  const handleCloseAssignPopup = () => {
    setShowAssignPopup(false);
    setSelectedOfficers([]);
    setSearchTerm('');
  };

  const handleOfficerSelect = (officerId) => {
    const normalizedId = Number(officerId);
    if (!Number.isInteger(normalizedId) || normalizedId <= 0) return;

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
    if (!trimmedComment) return;

    try {
      const currentUser = getSessionUser();
      await submitComplaintComment(
        task.id ?? task.complaint_id,
        currentUser?.id ?? currentUser?.police_id,
        trimmedComment
      );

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

  const handleSeverityReset = () => {
    setSeverity(originalSeverity);
    setSeverityMessage('');
    setSeverityError('');
  };

  const handleSeverityUpdate = async () => {
    const complaintId = task.id ?? task.complaint_id;
    if (!complaintId || !severity || severity === originalSeverity) return;

    try {
      setIsUpdatingSeverity(true);
      setSeverityMessage('');
      setSeverityError('');
      await updateComplaintSeverity(complaintId, severity);
      setOriginalSeverity(severity);
      setSeverityMessage('Severity updated successfully.');
    } catch (error) {
      console.error('Error updating severity:', error);
      setSeverityError(getApiErrorMessage(error, 'Failed to update severity'));
    } finally {
      setIsUpdatingSeverity(false);
    }
  };

  const filteredPoliceTeam = policeTeam.filter((officer) =>
    officer.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    officer.speciality.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const hasSeverityChanged = severity && severity !== originalSeverity;

  if (!task) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 flex h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-[32px] border border-slate-200 bg-slate-50 shadow-[0_30px_80px_rgba(15,23,42,0.28)] dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white/80 px-7 py-5 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClasses(task.status)}`}>
                {task.status}
              </span>
              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getSeverityBadgeClasses(task.reported_severity)}`}>
                {task.reported_severity || 'Not set'}
              </span>
              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getAgePillClasses(getDaysAgo(task.date_filed), task.status)}`}>
                {getDaysAgo(task.date_filed)} days old
              </span>
            </div>

            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {task.crime_type}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {task.crime_location}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>

        <div className="grid min-h-0 flex-1 gap-0 xl:grid-cols-[1.7fr_1fr]">
          <div className="min-h-0 overflow-y-auto p-7">
            <div className="grid gap-4 md:grid-cols-2">
              <DetailItem label="Complainant Name" value={task.complainant_name || 'Not available'} />
              <DetailItem label="City" value={task.city || 'Not available'} />
              <DetailItem label="State" value={task.state || 'Not available'} />
              <DetailItem label="Crime Date" value={task.crime_date ? new Date(task.crime_date).toLocaleString() : 'Not available'} />
              <DetailItem label="Date Filed" value={task.date_filed ? new Date(task.date_filed).toLocaleString() : 'Not available'} />
              <DetailItem label="Last Updated" value={task.last_updated ? new Date(task.last_updated).toLocaleString() : 'Not available'} />
              <DetailItem label="Status Note" value={task.comment || 'No comment added yet'} full />
              <DetailItem label="Crime Description" value={task.crime_description || 'No description available'} full />
            </div>
          </div>

          <aside className="min-h-0 overflow-y-auto border-t border-slate-200 bg-white/70 p-6 backdrop-blur dark:border-slate-800 dark:bg-slate-900/50 xl:border-l xl:border-t-0">
            <div className="space-y-4">
              <PanelCard
                title="Severity"
                subtitle="Review and update severity."
                right={
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getSeverityBadgeClasses(originalSeverity)}`}>
                    {originalSeverity || 'Not set'}
                  </span>
                }
              >
                <label
                  htmlFor="severity"
                  className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Select severity
                </label>

                <select
                  id="severity"
                  value={severity}
                  onChange={(e) => {
                    setSeverity(e.target.value);
                    setSeverityMessage('');
                    setSeverityError('');
                  }}
                  className={`w-full rounded-2xl border bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-950/50 ${
                    severityError
                      ? 'border-red-400 dark:border-red-500'
                      : hasSeverityChanged
                        ? 'border-blue-400 dark:border-blue-500'
                        : 'border-slate-300 dark:border-slate-700'
                  }`}
                >
                  <option value="" disabled>
                    Select severity
                  </option>
                  {SEVERITY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Selected</span>
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getSeverityBadgeClasses(severity)}`}>
                    {severity || 'Not selected'}
                  </span>
                  {hasSeverityChanged && (
                    <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300">
                      Unsaved changes
                    </span>
                  )}
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={handleSeverityUpdate}
                    disabled={!hasSeverityChanged || isUpdatingSeverity}
                    aria-busy={isUpdatingSeverity}
                    className="flex-1 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                  >
                    {isUpdatingSeverity ? 'Saving...' : 'Save Changes'}
                  </button>

                  {hasSeverityChanged && !isUpdatingSeverity && (
                    <button
                      type="button"
                      onClick={handleSeverityReset}
                      className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div role="status" aria-live="polite" className="mt-3 min-h-[20px]">
                  {severityMessage && (
                    <p className="text-sm text-emerald-600 dark:text-emerald-400">
                      {severityMessage}
                    </p>
                  )}
                  {severityError && (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {severityError}
                    </p>
                  )}
                </div>
              </PanelCard>

              <PanelCard title="Evidence" subtitle="Attached complaint proof.">
                <Proof complaintId={task.id ?? task.complaint_id} />
              </PanelCard>

              <PanelCard
                title="Comments"
                subtitle={`${comments.length} total comment${comments.length !== 1 ? 's' : ''}.`}
              >
                {comments.length > 0 ? (
                  <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
                    {comments.map((entry) => (
                      <div
                        key={entry.id ?? `${entry.created_at}-${entry.comment}`}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950"
                      >
                        <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">
                          {entry.comment}
                        </p>
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                          {entry.created_at ? new Date(entry.created_at).toLocaleString() : 'Just now'}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center dark:border-slate-700 dark:bg-slate-950">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">No comments yet</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Add an operational note for this complaint.
                    </p>
                  </div>
                )}

                {showCommentInput ? (
                  <div className="mt-4 space-y-3">
                    <textarea
                      placeholder="Write a short operational note..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      rows={3}
                      className="w-full resize-none rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-950/50"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleCommentSubmit}
                        className="flex-1 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                      >
                        Save Comment
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowCommentInput(false);
                          setComment('');
                        }}
                        className="rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCommentInput(true)}
                    className="mt-4 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    Add Comment
                  </button>
                )}
              </PanelCard>

              <PanelCard title="Actions" subtitle="Complaint workflow controls.">
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleAssignClick}
                    className="w-full rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Assign Officer
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    Close Panel
                  </button>
                </div>
              </PanelCard>
            </div>
          </aside>
        </div>

        {showAssignPopup && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
            <div
              className="w-full max-w-xl rounded-[28px] border border-slate-200 bg-white p-6 shadow-[0_24px_60px_rgba(15,23,42,0.24)] dark:border-slate-800 dark:bg-slate-950"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                    Assign Officer
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Search and select available officers for this complaint.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseAssignPopup}
                  className="rounded-2xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  Close
                </button>
              </div>

              <input
                type="text"
                placeholder="Search by name or speciality"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="mt-5 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-950/50"
              />

              <div className="mt-4 max-h-[52vh] space-y-3 overflow-y-auto pr-1">
                {filteredPoliceTeam.length > 0 ? (
                  filteredPoliceTeam.map((officer) => (
                    <label
                      key={officer.id}
                      className="flex cursor-pointer items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-950"
                    >
                      <img
                        src={officer.photo || fallbackAvatar}
                        alt={officer.full_name}
                        className="h-12 w-12 rounded-full object-cover"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {officer.full_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {officer.speciality}
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={selectedOfficers.includes(Number(officer.id ?? officer.police_id))}
                        onChange={() => handleOfficerSelect(officer.id ?? officer.police_id)}
                        className="h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </label>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-900">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                      No available officers found
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Try another search term or check team availability.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={handleConfirmAssignment}
                  className="w-full rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:w-auto"
                >
                  Confirm Assignment
                </button>

                <button
                  type="button"
                  onClick={handleCloseAssignPopup}
                  className="w-full rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:w-auto"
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

  const isHighlighted =
    (task.id ?? task.complaint_id) === userData?.complaint_id &&
    task.status !== 'Closed';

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
        className={`group cursor-pointer rounded-[22px] border bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:bg-slate-900 ${
          isHighlighted
            ? 'border-blue-400 ring-2 ring-blue-200 dark:border-blue-500 dark:ring-blue-900/50'
            : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
        }`}
        data-task-id={task.id}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
              {task.crime_type}
            </p>
            <p
              className={`mt-1 truncate text-sm ${
                task.status === 'Closed'
                  ? 'line-through text-slate-400 dark:text-slate-500'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {task.crime_location}
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${getSeverityBadgeClasses(
              task.reported_severity
            )}`}
          >
            {task.reported_severity || 'Not set'}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getAgePillClasses(
              getDaysAgo(task.date_filed),
              task.status
            )}`}
          >
            {getDaysAgo(task.date_filed)} days
          </span>

          {assignedOfficers.length > 0 ? (
            <div className="flex items-center">
              {assignedOfficers.slice(0, 3).map((officer, index) => (
                <img
                  key={officer.police_id}
                  src={officer.photo || fallbackAvatar}
                  alt={officer.full_name}
                  className="h-8 w-8 rounded-full border-2 border-white object-cover shadow-sm dark:border-slate-900"
                  style={{ marginLeft: index === 0 ? 0 : -10, zIndex: 10 - index }}
                  title={officer.full_name}
                />
              ))}
              {assignedOfficers.length > 3 && (
                <span className="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  +{assignedOfficers.length - 3}
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
              No officers
            </span>
          )}
        </div>
      </div>

      {showModal && <TaskModal task={task} onClose={handleCloseModal} />}
    </>
  );
};

export { TaskCard };  