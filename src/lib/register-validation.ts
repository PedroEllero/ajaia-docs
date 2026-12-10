import { z } from "zod";

/**
 * Shared registration rules. Imported by the register page (UX hints only) and
 * POST /api/auth/register (source of truth).
 */
export const NAME_MAX = 80;
export const EMAIL_MAX = 254;
export const PASSWORD_MIN = 8;
/** bcrypt only uses the first 72 bytes; reject longer input instead of silently truncating. */
export const PASSWORD_MAX_BYTES = 72;

export function passwordByteLength(password: string): number {
  return new TextEncoder().encode(password).length;
}

/** Returns a human-readable problem, or null when the password is acceptable. */
export function validatePassword(password: string): string | null {
  if (password.length < PASSWORD_MIN) {
    return `Password must be at least ${PASSWORD_MIN} characters.`;
  }
  if (passwordByteLength(password) > PASSWORD_MAX_BYTES) {
    return `Password must be at most ${PASSWORD_MAX_BYTES} bytes.`;
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Password must include at least one letter and one number.";
  }
  return null;
}

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(NAME_MAX, `Name must be at most ${NAME_MAX} characters.`)
    .refine((v) => !/[\u0000-\u001f\u007f<>]/.test(v), "Name contains invalid characters."),
  email: z
    .string()
    .trim()
    .max(EMAIL_MAX, "Enter a valid email address.")
    .email("Enter a valid email address.")
    .transform((v) => v.toLowerCase()),
  password: z.string().superRefine((value, ctx) => {
    const problem = validatePassword(value);
    if (problem) ctx.addIssue({ code: "custom", message: problem });
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>;

/** First validation message, safe to show to the user. */
export function firstRegisterError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check your details and try again.";
}
