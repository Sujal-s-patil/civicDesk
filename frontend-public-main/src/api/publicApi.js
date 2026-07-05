import { request } from '../utils/api.js';

export async function loginCitizen(credentials) {
  return request('/citizen/login', {
    method: 'POST',
    body: credentials,
  });
}

export async function registerCitizen(userData) {
  return request('/citizen/register', {
    method: 'POST',
    body: userData,
  });
}

export async function getCitizenProfile() {
  return request('/citizen/profile');
}

export async function uploadProfilePhoto(photoFile) {
  const formData = new FormData();
  formData.append("photo", photoFile);

  return request("/complaint/photo", {
    method: "POST",
    body: formData,
  });
}

export async function createComplaint(payload) {
  return request('/complaint/create', {
    method: 'POST',
    body: payload,
  });
}

export async function uploadComplaintEvidence(complaintId, files) {
  const formData = new FormData();
  formData.append('complaint_id', String(complaintId));
  files.forEach((file) => formData.append('photos', file));

  return request('/complaint/evidence', {
    method: 'POST',
    body: formData,
  });
}

export async function getCitizenComplaints() {
  return request('/complaint/mine');
}

export async function getComplaintEvidence(complaintId) {
  return request(`/complaint/${complaintId}/evidence`);
}
