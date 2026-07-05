import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UserNav from './UserNav';
import { createComplaint, uploadComplaintEvidence } from '../api/publicApi.js';
import ConfirmationModal from './common/ConfirmationModal.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const SEVERITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

const FileComplaint = () => {
  const navigate = useNavigate();
  const [showBackConfirmation, setShowBackConfirmation] = useState(false);
  const [complaintData, setComplaintData] = useState({
    crime_type: '',
    crime_description: '',
    crime_location: '',
    city: '',
    state: '',
    crime_date: '',
    reported_severity: '',
  });

  const [files, setFiles] = useState([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  const showBackConfirmationPopup = () => {
    setShowBackConfirmation(true);
  };

  const cancelBack = () => {
    setShowBackConfirmation(false);
  };

  const confirmBack = () => {
    navigate('/home');
  };

  const validateForm = () => {
    const errors = {};

    if (!complaintData.crime_type.trim()) {
      errors.crime_type = 'Crime type is required';
    }

    if (!complaintData.crime_description.trim()) {
      errors.crime_description = 'Crime description is required';
    } else if (complaintData.crime_description.length < 20) {
      errors.crime_description = 'Description must be at least 20 characters';
    }

    if (!complaintData.crime_location.trim()) {
      errors.crime_location = 'Crime location is required';
    }

    if (!complaintData.city.trim()) {
      errors.city = 'City is required';
    }

    if (!complaintData.state.trim()) {
      errors.state = 'State is required';
    }

    if (!complaintData.crime_date) {
      errors.crime_date = 'Crime date is required';
    } else {
      const selectedDate = new Date(complaintData.crime_date);
      const today = new Date();

      if (selectedDate > today) {
        errors.crime_date = 'Crime date cannot be in the future';
      }
    }

    if (!complaintData.reported_severity) {
      errors.reported_severity = 'Severity is required';
    } else if (!SEVERITY_OPTIONS.includes(complaintData.reported_severity)) {
      errors.reported_severity = 'Severity must be Low, Medium, High, or Critical';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, files: selectedFiles } = e.target;

    if (name === 'file') {
      setFiles(Array.from(selectedFiles || []));
      setFileName(selectedFiles?.length > 0 ? `${selectedFiles.length} files selected` : '');
      return;
    }

    setComplaintData((current) => ({ ...current, [name]: value }));

    if (validationErrors[name]) {
      setValidationErrors((current) => ({ ...current, [name]: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      setError('Please correct the errors in the form');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setSuccessMessage('');

    try {
      const payload = {
        crime_type: complaintData.crime_type,
        crime_description: complaintData.crime_description,
        crime_location: complaintData.crime_location,
        city: complaintData.city,
        state: complaintData.state,
        crime_date: complaintData.crime_date,
        reported_severity: complaintData.reported_severity,
      };

      const response = await createComplaint(payload);

      if (!response?.id) {
        throw new Error('Failed to file complaint. Please try again.');
      }

      if (files.length > 0) {
        await uploadComplaintEvidence(response.id, files);
      }

      setSuccessMessage('Your complaint has been successfully filed!');
      setComplaintData({
        crime_type: '',
        crime_description: '',
        crime_location: '',
        city: '',
        state: '',
        crime_date: '',
        reported_severity: '',
      });
      setFiles([]);
      setFileName('');

      setTimeout(() => {
        navigate('/home');
      }, 1200);
    } catch (err) {
      console.error('Error filing complaint:', err);
      setError(err.message || 'An error occurred while filing the complaint. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formInputs = [
    {
      label: 'Crime Type',
      name: 'crime_type',
      type: 'text',
      placeholder: 'e.g., Theft, Assault, Fraud',
    },
    {
      label: 'Crime Description',
      name: 'crime_description',
      type: 'textarea',
      placeholder: 'Provide detailed information about the crime (minimum 20 characters)',
    },
    {
      label: 'Crime Location',
      name: 'crime_location',
      type: 'text',
      placeholder: 'Specific location where the crime occurred',
    },
    {
      label: 'City',
      name: 'city',
      type: 'text',
      placeholder: 'Enter city name',
    },
    {
      label: 'State',
      name: 'state',
      type: 'text',
      placeholder: 'Enter state name',
    },
    {
      label: 'Severity',
      name: 'reported_severity',
      type: 'select',
      options: SEVERITY_OPTIONS,
      placeholder: 'Select severity',
    },
    {
      label: 'Crime Date',
      name: 'crime_date',
      type: 'date',
      placeholder: 'Select the date when the crime occurred',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <ThemeToggle />
      <UserNav />
      <div className="mx-auto mt-6 max-w-5xl rounded-2xl border border-slate-200 bg-white/80 p-8 shadow-2xl shadow-slate-200/70 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-slate-950/40">
        <h2 className="text-3xl font-semibold">File a Complaint</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Please fill out the form below to file your complaint. All fields marked with an asterisk (*) are required.
        </p>

        {successMessage && (<div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">{successMessage}</div>)}
        {error && (<p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</p>)}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            {formInputs.map((input) => (
              <div key={input.name} className="md:col-span-1">
                <label htmlFor={input.name} className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {input.label} <span className="text-red-500">*</span>
                </label>

                {input.type === 'textarea' ? (
                  <textarea
                    name={input.name}
                    value={complaintData[input.name] || ''}
                    onChange={handleChange}
                    required
                    id={input.name}
                    placeholder={input.placeholder}
                    className={`min-h-32 w-full rounded-xl border bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:bg-slate-800 dark:focus:ring-blue-900 ${validationErrors[input.name] ? 'border-red-400' : 'border-slate-300 dark:border-slate-700'
                      }`}
                  />
                ) : input.type === 'select' ? (
                  <select
                    name={input.name}
                    value={complaintData[input.name] || ''}
                    onChange={handleChange}
                    required
                    id={input.name}
                    className={`w-full rounded-xl border bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:bg-slate-800 dark:focus:ring-blue-900 ${validationErrors[input.name] ? 'border-red-400' : 'border-slate-300 dark:border-slate-700'
                      }`}
                  >
                    <option value="" disabled>
                      {input.placeholder}
                    </option>
                    {input.options.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={input.type}
                    name={input.name}
                    value={complaintData[input.name] || ''}
                    onChange={handleChange}
                    required
                    id={input.name}
                    placeholder={input.placeholder}
                    className={`w-full rounded-xl border bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:bg-slate-800 dark:focus:ring-blue-900 ${validationErrors[input.name] ? 'border-red-400' : 'border-slate-300 dark:border-slate-700'
                      }`}
                  />
                )}

                {validationErrors[input.name] && (
                  <div className="mt-2 text-sm text-red-600 dark:text-red-400">
                    {validationErrors[input.name]}
                  </div>
                )}
              </div>
            ))}

            <div className="md:col-span-2">
              <label htmlFor="file" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Upload Proof (optional)
              </label>
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                <label
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  htmlFor="file"
                >
                  <span>📁</span> Choose a file
                </label>
                <input type="file" name="file" onChange={handleChange} id="file" multiple className="sr-only" />
                {fileName && <div className="mt-3 text-sm text-slate-600 dark:text-slate-300">Selected: {fileName}</div>}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <button
              type="button"
              data-back-trigger="true"
              className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={showBackConfirmationPopup}
            >
              Back to Dashboard
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>

        <ConfirmationModal
          isOpen={showBackConfirmation}
          onCancel={cancelBack}
          onConfirm={confirmBack}
          title="Confirm Navigation"
          description="Your changes will not be saved. Are you sure you want to go back?"
        />
      </div>
    </div>
  );
};

export default FileComplaint;