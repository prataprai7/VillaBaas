import { z } from "zod";
import type { MessageKey } from "../i18n/messages";

/** The forms show a problem in the visitor's language, so a problem is the key of its text. */
const problem = (key: MessageKey) => key;

const email = z.string().trim().min(1, problem("auth.emailMissing")).email(problem("auth.emailWrong"));

/** What the server asks of a new password, and 8 characters instead of its 6. */
export const PASSWORD_RULES = [
  { key: "auth.rule.length", test: (password: string) => password.length >= 8 },
  { key: "auth.rule.capital", test: (password: string) => /[A-Z]/.test(password) },
  { key: "auth.rule.number", test: (password: string) => /[0-9]/.test(password) },
] as const satisfies readonly { key: MessageKey; test: (password: string) => boolean }[];

const newPassword = z
  .string()
  .min(1, problem("auth.newPasswordMissing"))
  .refine((password) => PASSWORD_RULES.every((rule) => rule.test(password)), problem("auth.passwordWeak"));

/** The server keeps two names. The last word is the last name, as in "Ram Bahadur Thapa". */
export function splitName(name: string) {
  const words = name.trim().split(/\s+/);
  return { firstName: words.slice(0, -1).join(" "), lastName: words[words.length - 1] };
}

export const RegisterSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, problem("auth.nameMissing"))
    .refine((name) => splitName(name).firstName !== "", problem("auth.nameShort")),
  email,
  password: newPassword,
});

export const LoginSchema = z.object({
  email,
  password: z.string().min(1, problem("auth.passwordMissing")),
});

export const ForgotPasswordSchema = z.object({ email });

export const ResetPasswordSchema = z.object({ password: newPassword });

// The older profile page, in English only.

export const UpdateProfileSchema = z.object({
  firstName: z.string().min(1, "First name is required").optional(),
  lastName:  z.string().min(1, "Last name is required").optional(),
  email:     z.string().email("Invalid email").optional(),
});

export const ChangePasswordSchema = z.object({
  password:        z.string().min(6, "Min 6 characters").regex(/[A-Z]/, "Need uppercase").regex(/[0-9]/, "Need number"),
  confirmPassword: z.string().min(1, "Required"),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});
