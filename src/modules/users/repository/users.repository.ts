import type { Prisma, User } from "../../../generated/prisma/client.js";
import type { UserRole, UserStatus } from "../../../generated/prisma/client.js";
import { prisma } from "../../../shared/lib/prisma.js";
import type { UserFilter } from "../types/user.types.js";

export const safeUserSelect = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type SafeUser = Prisma.UserGetPayload<{ select: typeof safeUserSelect }>;

export async function findUserByEmailDB(email: string): Promise<User | null> {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase().trim() },
  });
}

export async function findUserByIdDB(id: string): Promise<User | null> {
  return prisma.user.findUnique({
    where: { id },
  });
}

export async function findSafeUserByIdDB(id: string): Promise<SafeUser | null> {
  return prisma.user.findUnique({
    where: { id },
    select: safeUserSelect,
  });
}

export async function createUserDB(data: {
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
}): Promise<SafeUser> {
  return prisma.user.create({
    data: {
      email: data.email.toLowerCase().trim(),
      passwordHash: data.passwordHash,
      fullName: data.fullName.trim(),
      role: data.role,
    },
    select: safeUserSelect,
  });
}

export async function updateUserDB(
  id: string,
  data: {
    fullName?: string;
    email?: string;
    passwordHash?: string;
    status?: UserStatus;
  },
): Promise<SafeUser> {
  return prisma.user.update({
    where: { id },
    data: {
      ...(data.fullName !== undefined
        ? { fullName: data.fullName?.trim() }
        : {}),
      ...(data.email !== undefined
        ? { email: data.email.toLowerCase().trim() }
        : {}),
      ...(data.passwordHash !== undefined
        ? { passwordHash: data.passwordHash }
        : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
    },
    select: safeUserSelect,
  });
}

export async function listUsersDB(filter?: UserFilter): Promise<SafeUser[]> {
  return prisma.user.findMany({
    where: {
      ...(filter?.role !== undefined ? { role: filter.role } : {}),
      ...(filter?.status !== undefined ? { status: filter.status } : {}),
    },
    select: safeUserSelect,
    orderBy: { createdAt: "desc" },
  });
}
