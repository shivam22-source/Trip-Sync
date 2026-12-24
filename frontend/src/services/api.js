const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, "");
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_ORIGIN || "http://localhost:5000";
const TOKEN_KEY = "tripSyncToken";
const USER_KEY = "tripSyncUser";
const LEGACY_TOKEN_KEY = "travelBuddyToken";
const LEGACY_USER_KEY = "travelBuddyUser";

export function getToken() {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token) {
    return token;
  }

  const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);
  if (legacyToken) {
    localStorage.setItem(TOKEN_KEY, legacyToken);
  }

  return legacyToken;
}

export function setSession({ token, user }) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_USER_KEY);
  window.dispatchEvent(new Event("tripsync:auth-change"));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_USER_KEY);
  window.dispatchEvent(new Event("tripsync:auth-change"));
}

export function getStoredUser() {
  const rawUser =
    localStorage.getItem(USER_KEY) || localStorage.getItem(LEGACY_USER_KEY);

  if (!rawUser) {
    return null;
  }

  try {
    return JSON.parse(rawUser);
  } catch {
    return null;
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  // Most APIs send JSON. Upload flows send FormData, and the browser must set
  // the multipart boundary itself, so we skip Content-Type for FormData.
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const isAuthEndpoint = path.startsWith("/auth/login") || path.startsWith("/auth/register");
    if (response.status === 401 && token && !isAuthEndpoint) {
      clearSession();
      if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}

function toQueryString(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== "all" && value !== undefined && value !== null) {
      query.set(key, value);
    }
  });

  const queryString = query.toString();
  return queryString ? `?${queryString}` : "";
}

export const api = {
  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  register: (payload) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  forgotPassword: (email) =>
    request("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (payload) =>
    request("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getProfile: () => request("/users/profile"),

  updateProfile: (payload) =>
    request("/users/profile", {
      method: "PATCH",
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  getTrips: (params) => request(`/trips${toQueryString(params)}`),

  getTrip: (tripId) => request(`/trips/${tripId}`),

  createTrip: (payload) =>
    request("/trips", {
      method: "POST",
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  updateTrip: (tripId, payload) =>
    request(`/trips/${tripId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  joinTrip: (tripId) =>
    request(`/trips/${tripId}/join`, {
      method: "POST",
    }),

  getPendingRequests: (tripId) => request(`/trips/${tripId}/requests`),

  acceptRequest: (tripId, memberId) =>
    request(`/trips/${tripId}/accept/${memberId}`, {
      method: "PATCH",
    }),

  rejectRequest: (tripId, memberId) =>
    request(`/trips/${tripId}/reject/${memberId}`, {
      method: "PATCH",
    }),

  deleteTrip: (tripId) =>
    request(`/trips/${tripId}`, {
      method: "DELETE",
    }),

  getMessages: (tripId) => request(`/messages/${tripId}`),

  markMessagesRead: (tripId) =>
    request(`/messages/read/${tripId}`, {
      method: "PATCH",
    }),

  getChatMembers: (tripId) => request(`/messages/${tripId}/members`),

  getDirectMessages: (tripId, targetUserId) =>
    request(`/messages/${tripId}/dm/${targetUserId}`),

  markDirectMessagesRead: (tripId, targetUserId) =>
    request(`/messages/${tripId}/dm/${targetUserId}/read`, {
      method: "PATCH",
    }),

  getExpenses: (tripId) => request(`/expenses/${tripId}`),

  createExpense: (tripId, payload) =>
    request(`/expenses/${tripId}`, {
      method: "POST",
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  updateExpense: (tripId, expenseId, payload) =>
    request(`/expenses/${tripId}/${expenseId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteExpense: (tripId, expenseId) =>
    request(`/expenses/${tripId}/${expenseId}`, {
      method: "DELETE",
    }),

  settlePayment: (tripId, payload) =>
    request(`/expenses/${tripId}/settle`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  generateTripPlan: (payload) =>
    request("/ai/plan-trip", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  regenerateItineraryDay: (payload) =>
    request("/ai/plan-day", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateItineraryDay: (tripId, payload) =>
    request(`/ai/itinerary/${tripId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
