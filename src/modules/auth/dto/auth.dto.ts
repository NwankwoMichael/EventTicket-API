import { z } from "zod";
import { UserRole } from "../../../generated/prisma/enums.js";

export const normalizedEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Invalid email address"));

export const RegisterSchema = z
  .object({
    email: normalizedEmail,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long")
      .max(128, "Password must not exceed 128 characters"),
    fullName: z.string().min(2).max(100).optional(),
    role: z
      .enum([UserRole.CUSTOMER, UserRole.ORGANIZER], {
        message: "Role must be either CUSTOMER or ORGANIZER",
      })
      .default(UserRole.CUSTOMER),
  })
  .strict();

export const LoginSchema = z
  .object({
    email: normalizedEmail,
    password: z.string().min(1, "Password is required"),
  })
  .strict();

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
