import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("foodbridge_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractErrorMessage(err, fallback = "Something went wrong") {
  if (err?.code === "ERR_NETWORK" || err?.code === "ECONNABORTED") {
    return "We couldn’t reach FoodBridge. Check your connection and try again.";
  }
  return (
    err?.response?.data?.error ||
    err?.response?.data?.message ||
    err?.message ||
    fallback
  );
}

export const authApi = {
  register: (payload) => apiClient.post("/api/auth/register", payload).then((r) => r.data),
  login: (payload) => apiClient.post("/api/auth/login", payload).then((r) => r.data),
  resendVerification: (email) => apiClient.post("/api/auth/resend-verification", { email }).then(r => r.data),
  verifyEmail: (payload) => apiClient.post("/api/auth/verify-email", payload).then((r) => r.data),
  forgotPassword: (payload) =>
    apiClient.post("/api/auth/forgot-password", payload).then((r) => r.data),
  resetPassword: (payload) =>
    apiClient.post("/api/auth/reset-password", payload).then((r) => r.data),
  me: () => apiClient.get("/api/auth/me").then((r) => r.data),
};

export const donationApi = {
  list: (params = {}) => apiClient.get("/api/donations", { params }).then((r) => r.data),
  myDonations: () => apiClient.get("/api/donations/my").then((r) => r.data),
  get: (id) => apiClient.get(`/api/donations/${id}`).then((r) => r.data),
  create: (payload) => apiClient.post("/api/donations", payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/api/donations/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/api/donations/${id}`).then((r) => r.data),
  matches: (id) => apiClient.get(`/api/donations/${id}/matches`).then((r) => r.data),
  reportUnsafe: (id, payload) =>
    apiClient.post(`/api/donations/${id}/report`, payload).then((r) => r.data),
};

export const requestApi = {
  create: (payload) => apiClient.post("/api/requests", payload).then((r) => r.data),
  my: () => apiClient.get("/api/requests/my").then((r) => r.data),
  donorIncoming: () => apiClient.get("/api/requests/donor").then((r) => r.data),
  accept: (id) => apiClient.put(`/api/requests/${id}/accept`).then((r) => r.data),
  reject: (id) => apiClient.put(`/api/requests/${id}/reject`).then((r) => r.data),
  confirmCollection: (id) =>
    apiClient.put(`/api/requests/${id}/collect`).then((r) => r.data),
  confirmDistribution: (id) =>
    apiClient.put(`/api/requests/${id}/distribute`).then((r) => r.data),
};

export const volunteerApi = {
  tasks: () => apiClient.get("/api/volunteers/tasks").then((r) => r.data),
  assign: (payload) => apiClient.post("/api/volunteers/assign", payload).then((r) => r.data),
  acceptTask: (id) => apiClient.put(`/api/volunteers/tasks/${id}/accept`).then((r) => r.data),
  rejectTask: (id) => apiClient.put(`/api/volunteers/tasks/${id}/reject`).then((r) => r.data),
  pickup: (id) => apiClient.put(`/api/volunteers/tasks/${id}/pickup`).then((r) => r.data),
  complete: (id) => apiClient.put(`/api/volunteers/tasks/${id}/complete`).then((r) => r.data),
};

export const receiverApi = {
  distributions: () => apiClient.get("/api/distributions").then((r) => r.data),
  createDistribution: (payload) =>
    apiClient.post("/api/distributions", payload).then((r) => r.data),
  registerInterest: (payload) =>
    apiClient.post("/api/receivers/requests", payload).then((r) => r.data),
  myRequests: () => apiClient.get("/api/receivers/requests/my").then((r) => r.data),
};

export const adminApi = {
  dashboard: () => apiClient.get("/api/admin/dashboard").then((r) => r.data),
  users: (params = {}) => apiClient.get("/api/admin/users", { params }).then((r) => r.data),
  approveUser: (id) => apiClient.put(`/api/admin/users/${id}/approve`).then((r) => r.data),
  rejectUser: (id) => apiClient.put(`/api/admin/users/${id}/reject`).then((r) => r.data),
  suspendUser: (id) => apiClient.put(`/api/admin/users/${id}/suspend`).then((r) => r.data),
  reports: () => apiClient.get("/api/admin/reports").then((r) => r.data),
  resolveReport: (id, resolutionNotes) =>
    apiClient.put(`/api/admin/reports/${id}/resolve`, { resolutionNotes }).then((r) => r.data),
  allDonations: () => apiClient.get("/api/admin/donations").then((r) => r.data),
  allRequests: () => apiClient.get("/api/admin/requests").then((r) => r.data),
};

export const analyticsApi = {
  overview: () => apiClient.get("/api/analytics/overview").then((r) => r.data),
  monthly: () => apiClient.get("/api/analytics/monthly").then((r) => r.data),
  impact: () => apiClient.get("/api/analytics/impact").then((r) => r.data),
};

export const notificationApi = {
  list: () => apiClient.get("/api/notifications").then((r) => r.data),
  markRead: (id) => apiClient.patch(`/api/notifications/${id}/read`).then((r) => r.data),
};

export const mediaApi = {
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient
      .post("/api/media/upload", formData, {
        timeout: 60000,
      })
      .then((r) => r.data);
  },
};

export const userApi = {
  ngos: () => apiClient.get("/api/users/ngos").then((r) => r.data),
  volunteers: () => apiClient.get("/api/users/volunteers").then((r) => r.data),
};
