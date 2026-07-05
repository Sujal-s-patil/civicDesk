import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { registerCitizen, uploadProfilePhoto } from '../api/publicApi.js';
import ConfirmationModal from './common/ConfirmationModal.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const Registration = () => {
  const [formData, setFormData] = useState({
    full_name: '',
    aadhar_card: '',
    email: '',
    phone_no: '',
    address: '',
    city: '',
    state: '',
    password: '',
    confirmPassword: '',
    photo: null,
  });
  const [showBackConfirmation, setShowBackConfirmation] = useState(false);
  const navigate = useNavigate();
  const passwordMatch = formData.password === formData.confirmPassword;

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    if (name === 'photo') {
      setFormData((current) => ({ ...current, photo: files?.[0] || null }));
      return;
    }

    if (name === 'aadhar_card' || name === 'phone_no') {
      setFormData((current) => ({ ...current, [name]: value.replace(/\D/g, '') }));
      return;
    }

    setFormData((current) => ({ ...current, [name]: value }));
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

  const cancelBack = () => {
    setShowBackConfirmation(false);
  };

  const confirmBack = () => {
    navigate('/');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!passwordMatch) {
      alert('Passwords do not match!');
      return;
    }

    if (formData.aadhar_card.length !== 12) {
      alert('Aadhar Card Number must be exactly 12 digits.');
      return;
    }

    if (formData.phone_no.length !== 10) {
      alert('Phone Number must be exactly 10 digits.');
      return;
    }

    try {
      let photoUrl;

      if (formData.photo) {
        const uploadResponse = await uploadProfilePhoto(formData.photo);
        photoUrl = uploadResponse?.url;
      }

      const dataToSend = {
        full_name: formData.full_name,
        aadhar_card: formData.aadhar_card,
        email: formData.email,
        phone_no: formData.phone_no,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        password: formData.password,
        ...(photoUrl ? { photo: photoUrl } : {}),
      };

      const data = await registerCitizen(dataToSend);

      if (data?.success) {
        alert('Registration successful!');
        navigate('/');
      } else {
        alert(data?.message || 'Failed to register.');
      }
    } catch (error) {
      console.error('Error during registration:', error);
      alert(error.message || 'An error occurred while submitting the form.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <ThemeToggle />
      <div className="mx-auto flex max-w-5xl justify-center">
        <div className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white/80 p-8 shadow-2xl shadow-slate-200/70 backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-slate-950/40">
          <div className="mb-6 text-center">
            <h2 className="text-3xl font-semibold">Registration</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Create your citizen account to file complaints and track them.</p>
          </div>
          <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2">
            {[
              { label: 'Full Name', name: 'full_name', type: 'text' },
              { label: 'Aadhar Card No', name: 'aadhar_card', type: 'text' },
              { label: 'Email', name: 'email', type: 'email' },
              { label: 'Phone No', name: 'phone_no', type: 'text' },
              { label: 'Address', name: 'address', type: 'text' },
              { label: 'City', name: 'city', type: 'text' },
              { label: 'State', name: 'state', type: 'text' },
              { label: 'Password', name: 'password', type: 'password' },
              { label: 'Re-enter Password', name: 'confirmPassword', type: 'password' },
            ].map((input) => (
              <div key={input.name} className="md:col-span-1">
                <input
                  type={input.type}
                  name={input.name}
                  placeholder={input.label}
                  value={formData[input.name] || ''}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-800 dark:focus:ring-blue-900"
                />
                {input.name === 'confirmPassword' && !passwordMatch && <div className="mt-2 text-sm text-red-600 dark:text-red-400">Passwords do not match!</div>}
              </div>
            ))}
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">Upload Profile Photo (optional)</label>
              <input type="file" name="photo" accept="image/*" onChange={handleChange} className="block w-full text-sm text-slate-500 file:mr-4 file:rounded-full file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100 dark:text-slate-400 dark:file:bg-slate-800 dark:file:text-blue-300" />
            </div>
            <div className="md:col-span-2 flex flex-col gap-3 pt-2 sm:flex-row">
              <button type="submit" className="flex-1 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700">
                Register
              </button>
              <button type="button" onClick={showBackConfirmationPopup} data-back-trigger="true" className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                Back to Login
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
    </div>
  );
};

export default Registration;
