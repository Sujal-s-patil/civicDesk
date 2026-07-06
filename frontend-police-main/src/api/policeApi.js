import { api } from './client';

export function getApiErrorMessage(error, fallback = 'Request failed') {
  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message;
  }

  if (typeof error?.response?.data?.message === 'string' && error.response.data.message.trim()) {
    return error.response.data.message;
  }

  return fallback;
}

export async function loginPolice(payload) {
  return api.post('/police/login', payload);
}

export async function registerPolice(payload) {
  return api.post('/police/register', payload);
}

export async function uploadPolicePhoto(file) {
  const formData = new FormData();
  formData.append('photo', file);
  return api.post('/complaint/photo', formData);
}

export async function getPoliceTeam() {
  return api.get('/police/team');
}

export async function getCriminalRecords() {
  return api.get('/criminal/records');
}

export async function getComplaints() {
  return api.get('/complaint/get');
}

export async function updateComplaintStatus(complaintId, status) {
  return api.put('/complaint/status', {
    complaint_id: complaintId,
    status,
  });
}

export async function updateComplaintSeverity(complaintId, assignedSeverity) {
  return api.put('/complaint/severity', {
    complaint_id: complaintId,
    assigned_severity: assignedSeverity
  });
}

export async function assignOfficer(complaintId, policeId) {
  return api.put('/police/assign', {
    police_id: policeId,
    complaint_id: complaintId,
  });
}

export async function unassignOfficer(complaintId) {
  return api.put('/police/unassign', { complaint_id: complaintId });
}

export async function submitComplaintComment(complaintId, policeId, comment) {
  return api.put('/complaint/comment', {
    complaint_id: complaintId,
    police_id: policeId,
    comment,
  });
}

export async function getComplaintComments(complaintId) {
  return api.get(`/complaint/${complaintId}/comments`);
}

export async function getComplaintEvidence(complaintId) {
  return api.get(`/complaint/${complaintId}/evidence`);
}
