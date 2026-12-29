import { ApiError } from "./bookings-api";
import { AUTH_ENDPOINTS } from "./endpoint";

export interface AuthUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  /** Has a villa on VillaKhoj, and may use the pages under /host. */
  isHost?: boolean;
  profileImage?: string;
  createdAt: string;
}

export interface ApiResponse<T = unknown> {
  status: number;
  success: boolean;
  message: string;
  data: T;
}

async function handleResponse<T>(res: Response): Promise<ApiResponse<T>> {
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new ApiError(data.message || "Something went wrong", res.status);
  }
  return data as ApiResponse<T>;
}

export async function apiRegister(body: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}): Promise<ApiResponse<AuthUser>> {
  const res = await fetch(AUTH_ENDPOINTS.register, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return handleResponse<AuthUser>(res);
}

export async function apiLogin(body: {
  email: string;
  password: string;
}): Promise<ApiResponse<{ user: AuthUser; token: string }>> {
  const res = await fetch(AUTH_ENDPOINTS.login, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return handleResponse<{ user: AuthUser; token: string }>(res);
}

export async function apiWhoami(token: string): Promise<ApiResponse<AuthUser>> {
  const res = await fetch(AUTH_ENDPOINTS.whoami, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
    cache: "no-store",
  });
  return handleResponse<AuthUser>(res);
}

// Uses FormData for multipart (profile image support)
export async function apiUpdateProfile(
  token: string,
  formData: FormData
): Promise<ApiResponse<AuthUser>> {
  const res = await fetch(AUTH_ENDPOINTS.update, {
    method: "PUT",
    headers: {
      "Authorization": `Bearer ${token}`,
      // Do NOT set Content-Type — browser sets it with boundary for multipart
    },
    body: formData,
  });
  return handleResponse<AuthUser>(res);
}

export async function apiForgotPassword(email: string): Promise<ApiResponse<null>> {
  const res = await fetch(AUTH_ENDPOINTS.forgotPassword, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return handleResponse<null>(res);
}

export async function apiResetPassword(
  token: string,
  body: { password: string; confirmPassword: string }
): Promise<ApiResponse<null>> {
  const res = await fetch(AUTH_ENDPOINTS.resetPassword(token), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return handleResponse<null>(res);
}