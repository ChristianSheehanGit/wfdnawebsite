/**
 * API configuration and helper functions for the Wolfpack DNA admin backend.
 * In development, the backend runs on localhost:3001.
 * In production, set VITE_API_BASE_URL to your deployed API URL.
 */

// In development, Vite proxies /api requests to the backend (see vite.config.ts).
// In production, set VITE_API_BASE_URL to your deployed API URL.
// Default to the Cloud Run deployed API URL for testing.
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://wolf2-616938642091.us-central1.run.app/api';

/**
 * Generic fetch wrapper with error handling.
 */
async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error || `Request failed with status ${res.status}`);
  }
  return body;
}

// ---------------------------------------------------------------------------
// Auth API
// ---------------------------------------------------------------------------

/**
 * Verify the admin password against the server-side env var.
 * @param {string} password
 * @returns {Promise<Object>} The API response
 */
export async function adminLogin(password) {
  const res = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
  return res;
}

// ---------------------------------------------------------------------------
// Inquiries API
// ---------------------------------------------------------------------------

/**
 * Submit an inquiry form. Sends all form data to the backend, which
 * sends a confirmation email to the address provided in the form.
 * @param {Object} data - All form fields plus derived { name, email, inquiryType }
 * @returns {Promise<Object>} The API response
 */
export async function submitInquiry(data) {
  const res = await request('/inquiries', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res;
}

// ---------------------------------------------------------------------------
// Team Members API
// ---------------------------------------------------------------------------

export async function fetchTeamMembers() {
  const res = await request('/team');
  return res.data;
}

export async function createTeamMember(data) {
  assertStorableImage(data);
  const res = await request('/team', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function updateTeamMember(id, data) {
  assertStorableImage(data);
  const res = await request(`/team/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return res;
}

export async function deleteTeamMember(id) {
  const res = await request(`/team/${id}`, { method: 'DELETE' });
  return res;
}

export async function reorderTeamMembers(orderedIds) {
  const res = await request('/team/reorder', {
    method: 'PUT',
    body: JSON.stringify({ orderedIds }),
  });
  return res;
}

// ---------------------------------------------------------------------------
// Cases API
// ---------------------------------------------------------------------------

export async function fetchCases() {
  const res = await request('/cases');
  return res.data;
}

export async function createCase(data) {
  assertStorableImage(data);
  const res = await request('/cases', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function updateCase(id, data) {
  assertStorableImage(data);
  const res = await request(`/cases/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return res;
}

export async function deleteCase(id) {
  const res = await request(`/cases/${id}`, { method: 'DELETE' });
  return res;
}

// ---------------------------------------------------------------------------
// Jobs API
// ---------------------------------------------------------------------------

export async function fetchJobs() {
  const res = await request('/jobs');
  return res.data;
}

export async function createJob(data) {
  const res = await request('/jobs', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return res.data;
}

export async function updateJob(id, data) {
  const res = await request(`/jobs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return res;
}

export async function deleteJob(id) {
  const res = await request(`/jobs/${id}`, { method: 'DELETE' });
  return res;
}

// ---------------------------------------------------------------------------
// Job Applications API
// ---------------------------------------------------------------------------

/**
 * Submit a job application. Uploads the resume file first, then sends
 * the application data to the backend which sends confirmation and
 * notification emails.
 * @param {Object} data - All form fields
 * @param {File|null} resumeFile - The resume file to upload
 * @returns {Promise<Object>} The API response
 */
export async function submitJobApplication(data, resumeFile) {
  let resumeUrl = '';

  // Upload resume file first if provided
  if (resumeFile) {
    const filename = `resumes/${Date.now()}-${resumeFile.name}`;
    resumeUrl = await uploadImage(resumeFile, filename);
  }

  const res = await request('/job-applications', {
    method: 'POST',
    body: JSON.stringify({
      ...data,
      resumeUrl,
    }),
  });
  return res;
}

/**
 * Safety guard: never allow a transient blob: preview URL to be persisted.
 * URL.createObjectURL() produces "blob:https://..." URLs that are only valid
 * within the current browser session, so they render blank once saved. If a
 * record is about to be written with one, abort with a clear error so the
 * caller falls back gracefully instead of silently saving a dead URL.
 */
function assertStorableImage(data) {
  if (data && typeof data.image === "string" && data.image.startsWith("blob:")) {
    throw new Error(
      "Image upload did not complete, so no saved image was stored. A blob: preview URL cannot be saved — please try uploading the image again."
    );
  }
}

/**
 * Upload a file to the GCS bucket and return its public URL.
 * @param {File} file - The image file to upload
 * @param {string} filename - Target filename in the bucket
 * @returns {Promise<string>} The public URL of the uploaded image
 */
export async function uploadImage(file, filename) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('filename', filename);

  const res = await fetch(`${API_BASE}/images/upload`, {
    method: 'POST',
    body: formData,
  });
  const body = await res.json();
  if (!res.ok || !body.success) {
    throw new Error(body.error || 'Image upload failed');
  }
  return body.data.url;
}

export async function deleteImage(filename) {
  const res = await request(`/images/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
  });
  return res;
}
