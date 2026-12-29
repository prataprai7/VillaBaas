// Inside Docker the website's server reaches the API by another address than visitors do.
const BASE_URL = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8089";
export const API_BASE = `${BASE_URL}/api/v1`;

export const AUTH_ENDPOINTS = {
  register: `${API_BASE}/auth/register`,
  login:    `${API_BASE}/auth/login`,
  whoami:   `${API_BASE}/auth/whoami`,
  update:   `${API_BASE}/auth/update`,
  forgotPassword: `${API_BASE}/auth/forgot-password`,
  resetPassword: (token: string) => `${API_BASE}/auth/reset-password/${encodeURIComponent(token)}`,
};