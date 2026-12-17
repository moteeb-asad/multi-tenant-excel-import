import { z } from "zod";
import { COMPANIES } from "./constants";

const MAX_LENGTH = 256;

// Shared by the sign-in action. The email is trimmed and lowercased here, so
// "User@Alpha.example " finds the same user as "user@alpha.example".
export const LoginSchema = z.object({
  company: z.enum(COMPANIES, { error: "Choose a company." }),
  email: z
    .string({ error: "Enter your email." })
    .trim()
    .toLowerCase()
    .min(1, "Enter your email.")
    .max(MAX_LENGTH, "That email is too long.")
    .pipe(z.email("Enter a valid email.")),
  password: z
    .string({ error: "Enter your password." })
    .min(1, "Enter your password.")
    .max(MAX_LENGTH, "That password is too long."),
});

export type LoginInput = z.infer<typeof LoginSchema>;
