import { test, expect } from "@playwright/test";
import {
  RegisterSchema,
  LoginSchema,
  UpdateProfileSchema,
  ChangePasswordSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  splitName,
} from "../../lib/validations/auth-schemas";

const validUser = {
  name: "Pratap Rai",
  email: "pratap@example.com",
  password: "Password123",
};

/** The text key of what is wrong with one field. */
const problemOf = (field: "name" | "email" | "password", value: string) => {
  const result = RegisterSchema.safeParse({ ...validUser, [field]: value });
  return result.success ? null : result.error.issues[0].message;
};

test.describe("RegisterSchema", () => {
  test("accepts valid registration data and trims it", () => {
    const result = RegisterSchema.safeParse({ ...validUser, name: "  Pratap Rai ", email: " pratap@example.com " });
    expect(result.data).toEqual(validUser);
  });

  test("asks for a first and a last name", () => {
    expect(problemOf("name", "  ")).toBe("auth.nameMissing");
    expect(problemOf("name", "Pratap ")).toBe("auth.nameShort");
    expect(splitName(" Ram  Bahadur Thapa ")).toEqual({ firstName: "Ram Bahadur", lastName: "Thapa" });
  });

  test("tells an empty email from a wrong one", () => {
    expect(problemOf("email", "")).toBe("auth.emailMissing");
    expect(problemOf("email", "not-an-email")).toBe("auth.emailWrong");
  });

  test("asks for 8 characters, a capital letter and a number", () => {
    expect(problemOf("password", "")).toBe("auth.newPasswordMissing");
    for (const weak of ["Abcdef1", "password123", "PasswordOnly"]) expect(problemOf("password", weak)).toBe("auth.passwordWeak");
    expect(problemOf("password", "Abcdefg1")).toBeNull();
  });
});

test.describe("LoginSchema", () => {
  test("accepts a valid email and non-empty password", () => {
    const result = LoginSchema.safeParse({ email: "pratap@example.com", password: "anything" });
    expect(result.success).toBe(true);
  });

  test("rejects an empty password", () => {
    const result = LoginSchema.safeParse({ email: "pratap@example.com", password: "" });
    expect(result.success).toBe(false);
  });

  test("rejects a malformed email", () => {
    const result = LoginSchema.safeParse({ email: "not-an-email", password: "anything" });
    expect(result.success).toBe(false);
  });
});

test.describe("UpdateProfileSchema", () => {
  test("accepts an empty object since all fields are optional", () => {
    const result = UpdateProfileSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  test("rejects an invalid email when provided", () => {
    const result = UpdateProfileSchema.safeParse({ email: "bad-email" });
    expect(result.success).toBe(false);
  });

  test("rejects an empty first name when explicitly provided", () => {
    const result = UpdateProfileSchema.safeParse({ firstName: "" });
    expect(result.success).toBe(false);
  });
});

test.describe("ChangePasswordSchema", () => {
  test("accepts matching valid passwords", () => {
    const result = ChangePasswordSchema.safeParse({
      password: "NewPass123",
      confirmPassword: "NewPass123",
    });
    expect(result.success).toBe(true);
  });

  test("rejects mismatched passwords", () => {
    const result = ChangePasswordSchema.safeParse({
      password: "NewPass123",
      confirmPassword: "Different123",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some(i => i.message.includes("do not match"))).toBe(true);
    }
  });

  test("rejects a weak new password even if confirmed correctly", () => {
    const result = ChangePasswordSchema.safeParse({
      password: "weak",
      confirmPassword: "weak",
    });
    expect(result.success).toBe(false);
  });
});

test.describe("ForgotPasswordSchema", () => {
  test("accepts a valid email", () => {
    const result = ForgotPasswordSchema.safeParse({ email: "pratap@example.com" });
    expect(result.success).toBe(true);
  });

  test("rejects an invalid email", () => {
    const result = ForgotPasswordSchema.safeParse({ email: "invalid" });
    expect(result.success).toBe(false);
  });
});

test.describe("ResetPasswordSchema", () => {
  test("asks for the same as a new account", () => {
    expect(ResetPasswordSchema.safeParse({ password: "ResetPass1" }).success).toBe(true);
    expect(ResetPasswordSchema.safeParse({ password: "resetpass" }).success).toBe(false);
  });
});
