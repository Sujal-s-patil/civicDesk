import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getApiErrorMessage, registerPolice, uploadPolicePhoto } from '../api/policeApi';
import ThemeToggleButton from './common/ThemeToggleButton';

const PoliceRegistration = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    police_id: '',
    aadharcardno: '',
    email: '',
    phoneno: '',
    address: '',
    city: '',
    state: '',
    password: '',
    confirmPassword: '',
    photo: null,
    blood_group: '',
    post: '',
    speciality: '',
    description: '',
  });

  const [showBackConfirmation, setShowBackConfirmation] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [selectedPhotoName, setSelectedPhotoName] = useState('');

  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      document.body.classList.add('dark');
      return true;
    }
    return false;
  });

  const backConfirmationRef = useRef(null);
  const navigate = useNavigate();
  const passwordMatch = formData.password === formData.confirmPassword;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        backConfirmationRef.current &&
        !backConfirmationRef.current.contains(event.target) &&
        !event.target.closest('.back-button')
      ) {
        setShowBackConfirmation(false);
      }
    };

    if (showBackConfirmation) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showBackConfirmation]);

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

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    if (name === 'photo') {
      const selectedFile = files?.[0] || null;
      setFormData((current) => ({ ...current, photo: selectedFile }));
      setSelectedPhotoName(selectedFile ? selectedFile.name : '');
      return;
    }

    if (name === 'aadharcardno' || name === 'phoneno') {
      setFormData((current) => ({
        ...current,
        [name]: value.replace(/\D/g, ''),
      }));
      return;
    }

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const isFormEmpty = () => {
    const { photo, ...fields } = formData;
    return Object.values(fields).every((val) => val === '') && photo === null;
  };

  const showBackConfirmationPopup = () => {
    if (!isFormEmpty()) {
      setShowBackConfirmation(true);
    } else {
      navigate('/');
    }
  };

  const cancelBack = () => setShowBackConfirmation(false);
  const confirmBack = () => navigate('/');

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!passwordMatch) {
      alert('Passwords do not match!');
      return;
    }

    if (formData.aadharcardno.length !== 12) {
      alert('Aadhar Card Number must be exactly 12 digits.');
      return;
    }

    if (formData.phoneno.length !== 10) {
      alert('Phone Number must be exactly 10 digits.');
      return;
    }

    try {
      let photoUrl;

      if (formData.photo) {
        setIsUploadingPhoto(true);

        const uploadResponse = await uploadPolicePhoto(formData.photo);
        photoUrl = uploadResponse?.url || uploadResponse?.data?.url;

        if (!photoUrl) {
          throw new Error('Photo upload failed. No photo URL returned.');
        }
      }

      const dataToSend = {
        police_id: formData.police_id,
        aadhar_card: formData.aadharcardno,
        password: formData.password,
        full_name: formData.fullName,
        phone_no: formData.phoneno,
        email: formData.email,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        blood_group: formData.blood_group || null,
        post: formData.post,
        speciality: formData.speciality,
        description: formData.description,
        ...(photoUrl ? { photo: photoUrl } : {}),
      };

      const result = await registerPolice(dataToSend);

      if (result?.message || result?.success) {
        alert('Registration successful!');
        navigate('/');
      } else {
        alert(result?.message || 'Failed to register.');
      }
    } catch (error) {
      console.error('Error during registration:', error);
      alert(getApiErrorMessage(error, 'An error occurred while submitting the form.'));
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const inputs = [
    { label: 'Full Name', name: 'fullName', type: 'text' },
    { label: 'Police ID', name: 'police_id', type: 'text' },
    { label: 'Aadhar Card No', name: 'aadharcardno', type: 'text' },
    { label: 'Email', name: 'email', type: 'email' },
    { label: 'Phone No', name: 'phoneno', type: 'text' },
    { label: 'Address', name: 'address', type: 'text' },
    { label: 'City', name: 'city', type: 'text' },
    { label: 'State', name: 'state', type: 'text' },
    { label: 'Blood Group', name: 'blood_group', type: 'text' },
    { label: 'Post', name: 'post', type: 'text' },
    { label: 'Speciality', name: 'speciality', type: 'text' },
    { label: 'Description', name: 'description', type: 'text' },
    { label: 'Password', name: 'password', type: 'password' },
    { label: 'Re-enter Password', name: 'confirmPassword', type: 'password' },
  ];

  return (
    <>
      <ThemeToggleButton isDarkMode={isDarkMode} onToggle={toggleTheme} />

      <div className="min-h-screen bg-slate-100 px-4 py-10 transition-colors duration-300 dark:bg-slate-950">
        <div className="mx-auto max-w-3xl rounded-[28px] bg-white p-10 shadow-2xl shadow-slate-200 transition duration-300 hover:-translate-y-1 dark:bg-slate-900">
          <h2 className="mb-8 text-center text-3xl font-semibold text-slate-900 dark:text-white">Registration</h2>
          <form onSubmit={handleSubmit} className="grid gap-6">
            {inputs.map((input) => (
              <div key={input.name} className="space-y-2 text-left">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">{input.label}</label>
                <input
                  className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-400 dark:focus:ring-blue-900/50"
                  type={input.type}
                  name={input.name}
                  placeholder={input.label}
                  value={formData[input.name] || ''}
                  onChange={handleChange}
                />
                {input.name === 'confirmPassword' && !passwordMatch && (
                  <p className="text-sm font-semibold text-red-600">Passwords do not match!</p>
                )}
              </div>
            ))}
            <div className="space-y-2 text-left">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Upload Photo</label>
              <input
                className="w-full rounded-3xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none transition file:mr-4 file:rounded-full file:border-0 file:bg-slate-200 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                type="file"
                name="photo"
                accept="image/*"
                onChange={handleChange}
              />
              {selectedPhotoName && (
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Selected: {selectedPhotoName}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-4 sm:flex-row">
              <button
                type="button"
                onClick={showBackConfirmationPopup}
                className="rounded-3xl bg-slate-500 px-6 py-3 text-base font-semibold text-white transition hover:bg-slate-600"
              >
                Back to Login
              </button>
              <button
                type="submit"
                disabled={isUploadingPhoto}
                className="rounded-3xl bg-emerald-600 px-6 py-3 text-base font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isUploadingPhoto ? 'Uploading photo...' : 'Register'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {showBackConfirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6">
          <div
            ref={backConfirmationRef}
            className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl dark:bg-slate-900"
          >
            <h3 className="mb-4 text-xl font-semibold text-slate-900 dark:text-white">Confirm Navigation</h3>
            <p className="text-slate-600 dark:text-slate-300">Your changes will not be saved. Are you sure you want to go back?</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                className="rounded-3xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 dark:border-slate-700 dark:text-slate-200"
                onClick={cancelBack}
              >
                Cancel
              </button>
              <button
                className="rounded-3xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700"
                onClick={confirmBack}
              >
                Go Back
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PoliceRegistration;