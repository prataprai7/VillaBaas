"use server";

import type { ZodType } from "zod";
import { apiForgotPassword, apiLogin, apiRegister, apiResetPassword, apiUpdateProfile, apiWhoami } from "../api/auth";
import { ApiError } from "../api/bookings-api";
import { getServerToken, setServerAuthCookies } from "../api/server-cookies";
import type { MessageKey } from "../i18n/messages";
import { afterLogin, safeNext, withNext } from "../next-path";
import {
  ChangePasswordSchema,
  ForgotPasswordSchema,
  LoginSchema,
  RegisterSchema,
  ResetPasswordSchema,
  splitName,
  UpdateProfileSchema,
} from "../validations/auth-schemas";

/** How a log in or sign up form went. Texts are keys, so the form can show them in the visitor's language. */
export interface FormAnswer {
  ok: boolean;
  /** Where to go now. */
  to?: string;
  /** Per field. */
  problems?: Record<string, MessageKey>;
  /** About the whole form. */
  failure?: MessageKey;
}

/** Checks what came in, then does it. `refused` says what it means when the server says no. */
async function answer<T>(
  schema: ZodType<T, any, unknown>,
  input: unknown,
  act: (data: T) => Promise<{ to?: string } | void>,
  refused: (error: ApiError) => Omit<FormAnswer, "ok">
): Promise<FormAnswer> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const problems: Record<string, MessageKey> = {};
    for (const issue of parsed.error.issues) problems[String(issue.path[0])] ??= issue.message as MessageKey;
    return { ok: false, problems };
  }
  try {
    return { ok: true, ...(await act(parsed.data)) };
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) return { ok: false, ...refused(error) };
    console.error("The API did not answer a log in or sign up form", error);
    return { ok: false, failure: "error.text" };
  }
}

async function logIn(email: string, password: string, keep: boolean, next: string | null): Promise<string> {
  const { user, token } = (await apiLogin({ email, password })).data;
  await setServerAuthCookies(token, user, keep);
  return afterLogin(next, user.role);
}

export async function loginAction(input: unknown, keep: boolean, next: string | null): Promise<FormAnswer> {
  return answer(
    LoginSchema,
    input,
    async ({ email, password }) => ({ to: await logIn(email, password, keep === true, safeNext(next)) }),
    () => ({ failure: "auth.wrong" })
  );
}

/** Makes the account and logs in to it. */
export async function registerAction(input: unknown, next: string | null): Promise<FormAnswer> {
  return answer(
    RegisterSchema,
    input,
    async ({ name, email, password }) => {
      await apiRegister({ ...splitName(name), email, password });
      const back = safeNext(next);
      try {
        return { to: await logIn(email, password, true, back) };
      } catch (error) {
        // The account is there, so sending the form again would only say that the email is taken.
        console.error("A new account could not be logged in", error);
        return { to: withNext("/login", back) };
      }
    },
    (error) =>
      /already exists/i.test(error.message)
        ? { problems: { email: "auth.emailTaken" } }
        : { failure: "auth.signupRefused" }
  );
}

export async function forgotPasswordAction(input: unknown): Promise<FormAnswer> {
  return answer(
    ForgotPasswordSchema,
    input,
    async ({ email }) => void (await apiForgotPassword(email)),
    () => ({ problems: { email: "auth.emailWrong" } })
  );
}

export async function resetPasswordAction(token: string, input: unknown): Promise<FormAnswer> {
  return answer(
    ResetPasswordSchema,
    input,
    async ({ password }) => void (await apiResetPassword(token, { password, confirmPassword: password })),
    () => ({ failure: "auth.linkOld" })
  );
}

// The older profile page

export interface ActionResult {
  success: boolean;
  message?: string;
  error?: string;
  data?: unknown;
  fieldErrors?: Record<string, string>;
}

export async function whoamiAction(): Promise<ActionResult> {
  try {
    const token = await getServerToken();
    if (!token) return { success: false, message: "Not authenticated" };
    const response = await apiWhoami(token);
    return { success: true, data: response.data };
  } catch (err: unknown) {
    return { success: false, message: err instanceof Error ? err.message : "Failed to fetch user" };
  }
}

export async function updateProfileAction(formData: FormData): Promise<ActionResult> {
  const token = await getServerToken();
  if (!token) return { success: false, message: "Not authenticated" };

  const textFields = {
    firstName: formData.get("firstName") as string | undefined,
    lastName:  formData.get("lastName")  as string | undefined,
    email:     formData.get("email")     as string | undefined,
  };

  const parsed = UpdateProfileSchema.safeParse(textFields);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    parsed.error.issues.forEach((i) => {
      const f = i.path[0] as string;
      if (!fieldErrors[f]) fieldErrors[f] = i.message;
    });
    return { success: false, fieldErrors };
  }

  try {
    const response = await apiUpdateProfile(token, formData);
    await setServerAuthCookies(token, response.data);
    return { success: true, data: response.data, message: "Profile updated successfully" };
  } catch (err: unknown) {
    return { success: false, message: err instanceof Error ? err.message : "Update failed" };
  }
}

export async function changePasswordAction(input: {
  password: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const token = await getServerToken();
  if (!token) return { success: false, message: "Not authenticated" };

  const parsed = ChangePasswordSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    parsed.error.issues.forEach((i) => {
      const f = i.path[0] as string;
      if (!fieldErrors[f]) fieldErrors[f] = i.message;
    });
    return { success: false, fieldErrors };
  }

  try {
    const fd = new FormData();
    fd.append("password", parsed.data.password);
    await apiUpdateProfile(token, fd);
    return { success: true, message: "Password changed successfully" };
  } catch (err: unknown) {
    return { success: false, message: err instanceof Error ? err.message : "Password change failed" };
  }
}
