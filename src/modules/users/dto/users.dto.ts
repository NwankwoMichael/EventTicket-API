import { z } from "zod";
import { UserRole, UserStatus } from "../../../generated/prisma/enums.js";
import { normalizedEmail } from "../../auth/dto/auth.dto.js";

export const UpdateMeSchema = z
  .object({
    fullName: z.string().min(2).max(100).optional(),
    email: normalizedEmail.optional(),
  })
  .strict()
  .refine((data) => data.fullName !== undefined || data.email !== undefined, {
    message: "At least one field (fullName or email) must be provided",
  });

export const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(128),
  })
  .strict();

export const UpdateUserStatusSchema = z
  .object({
    status: z.enum([
      UserStatus.ACTIVE,
      UserStatus.SUSPENDED,
      UserStatus.DEACTIVATED,
    ]),
  })
  .strict();

export const UserIdParamSchema = z.object({
  id: z.uuid("Invalid user ID format"),
});

export const ListUsersQuerySchema = z.object({
  role: z
    .enum([UserRole.CUSTOMER, UserRole.ORGANIZER, UserRole.ADMIN])
    .optional(),
  status: z
    .enum([UserStatus.ACTIVE, UserStatus.SUSPENDED, UserStatus.DEACTIVATED])
    .optional(),
});

export type UpdateMeInput = z.infer<typeof UpdateMeSchema>;
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
export type UpdateUserStatusInput = z.infer<typeof UpdateUserStatusSchema>;
export type UserIdParam = z.infer<typeof UserIdParamSchema>;
export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;
