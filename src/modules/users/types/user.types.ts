import type { UserRole, UserStatus } from "../../../generated/prisma/enums.js";

export type UserFilter = {
  role?: UserRole;
  status?: UserStatus;
};
