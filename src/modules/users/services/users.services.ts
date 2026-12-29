import type { UserRole, UserStatus } from "../../../generated/prisma/enums.js";
import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "../../../shared/errors/httpErrors.js";
import {
  hashPassword,
  verifyPassword,
} from "../../../shared/utils/password.js";
import {
  findSafeUserByIdDB,
  findUserByEmailDB,
  findUserByIdDB,
  listUsersDB,
  updateUserDB,
  type SafeUser,
} from "../repository/users.repository.js";
import type { UserFilter } from "../types/user.types.js";

export async function getUserProfile(userId: string): Promise<SafeUser> {
  const user = await findSafeUserByIdDB(userId);
  if (!user) {
    throw new NotFoundError("User not found");
  }
  return user;
}

export async function updateMyAccount(
  userId: string,
  input: { fullName?: string; email?: string },
): Promise<SafeUser> {
  if (input.email) {
    const existing = await findUserByEmailDB(input.email);
    if (existing && existing.id !== userId) {
      throw new ConflictError("Email is already in use by another account");
    }
  }
  return updateUserDB(userId, input);
}

export async function changeMyPassword(
  userId: string,
  input: { currentPassword: string; newPassword: string },
): Promise<void> {
  const user = await findUserByIdDB(userId);
  if (!user) {
    throw new NotFoundError("User not found");
  }

  const isMatch = await verifyPassword(
    input.currentPassword,
    user.passwordHash,
  );
  if (!isMatch) {
    throw new AuthenticationError("Current password is incorrect");
  }

  if (input.currentPassword === input.newPassword) {
    throw new ValidationError(
      "New password must be different from current password",
    );
  }

  const passwordHash = await hashPassword(input.newPassword);
  await updateUserDB(userId, { passwordHash });
}

export async function listAllUsers(filter?: UserFilter): Promise<SafeUser[]> {
  return listUsersDB(filter);
}

export async function updateUserAccountStatus(
  targetUserId: string,
  status: UserStatus,
  actorUserId?: string,
): Promise<SafeUser> {
  if (actorUserId && actorUserId === targetUserId && status !== "ACTIVE") {
    throw new AuthorizationError(
      "Administrators cannot suspend or deactivate their own account",
    );
  }

  const existing = await findUserByIdDB(targetUserId);
  if (!existing) {
    throw new NotFoundError("User not found");
  }
  return updateUserDB(targetUserId, { status });
}
