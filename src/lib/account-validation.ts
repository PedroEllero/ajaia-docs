import { z } from "zod";
import { validatePassword } from "./register-validation";

export const NAME_MAX_LENGTH = 80;

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

export const nameSchema = z
  .string()
  .transform((value) => value.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, "Enter your name.")
      .max(NAME_MAX_LENGTH, `Name must be at most ${NAME_MAX_LENGTH} characters.`)
      .refine((value) => !CONTROL_CHARS.test(value), "Name contains invalid characters."),
  );

/** Emails are stored lowercase (login lowercases before lookup). */
export const emailSchema = z
  .string()
  .transform((value) => value.trim().toLowerCase())
  .pipe(z.string().max(254, "Enter a valid email address.").email("Enter a valid email address."));

/** Same rules as sign-up (length, 72-byte cap, letter + number) so a change can't weaken the password. */
export const newPasswordSchema = z.string().superRefine((value, ctx) => {
  const problem = validatePassword(value);
  if (problem) ctx.addIssue({ code: "custom", message: problem });
});

const currentPasswordSchema = z.string().min(1, "Enter your current password.").max(1024);

export const accountUpdateSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("name"), name: nameSchema }),
  z.object({
    type: z.literal("email"),
    email: emailSchema,
    currentPassword: currentPasswordSchema,
  }),
  z.object({
    type: z.literal("password"),
    currentPassword: currentPasswordSchema,
    newPassword: newPasswordSchema,
  }),
]);

export type AccountUpdate = z.infer<typeof accountUpdateSchema>;

/** First human-readable issue, suitable for a 400 response. */
export function firstIssueMessage(error: z.ZodError): string {
  return error.issues[0]?.message || "Invalid request.";
}
