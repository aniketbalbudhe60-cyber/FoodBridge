const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";
const AI_BASE = import.meta.env.VITE_AI_BASE_URL || "http://localhost:5001";

export function getAuthToken() {
  return localStorage.getItem("foodbridge_token");
}

export function setAuthToken(token) {
  if (token) localStorage.setItem("foodbridge_token", token);
  else localStorage.removeItem("foodbridge_token");
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore non-json errors
    }
    throw new Error(message);
  }

  if (response.status === 204) return null;
  return response.json();
}

export const authApi = {
  login: (email, password) =>
    request("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (payload) =>
    request("/api/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  me: () => request("/api/auth/me"),
};

export const donationApi = {
  list: (status) => request(status ? `/api/donations?status=${status}` : "/api/donations"),
  create: (payload) =>
    request("/api/donations", { method: "POST", body: JSON.stringify(payload) }),
  getMatches: (id) => request(`/api/donations/${id}/matches`),
  claim: (id) => request(`/api/donations/${id}/claim`, { method: "POST" }),
  dispatch: (id, volunteerId) =>
    request(`/api/donations/${id}/dispatch`, {
      method: "POST",
      body: JSON.stringify(volunteerId ? { volunteerId } : {}),
    }),
  updateStatus: (id, status) =>
    request(`/api/donations/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};

export const impactApi = {
  summary: () => request("/api/impact/summary"),
};

export const userApi = {
  ngos: () => request("/api/users/ngos"),
  volunteers: () => request("/api/users/volunteers"),
};

export const notificationApi = {
  list: () => request("/api/notifications"),
  markRead: (id) => request(`/api/notifications/${id}/read`, { method: "PATCH" }),
};

export const mediaApi = {
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request("/api/media/upload", { method: "POST", body: formData });
  },
};

export async function previewSpoilageAi(payload) {
  const res = await fetch(`${AI_BASE}/api/ai/spoilage-risk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("AI preview unavailable");
  return res.json();
}
