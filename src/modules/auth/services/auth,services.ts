import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
} from "../../../shared/errors/httpErrors.js";
import { signAccessToken } from "../../../shared/utils/jwt.js";
import {
  hashPassword,
  verifyPassword,
} from "../../../shared/utils/password.js";
import {
  createUserDB,
  findUserByEmailDB,
  type SafeUser,
} from "../../users/repository/users.repository.js";
import type { LoginInput, RegisterInput } from "../dto/auth.dto.js";
import type { AuthResponse } from "../types/auth.types.js";

export async function registerUser(
  input: RegisterInput,
): Promise<AuthResponse> {
  const existing = await findUserByEmailDB(input.email);
  if (existing) {
    throw new ConflictError("An account with this email already exists");
  }

  const passwordHash = await hashPassword(input.password);
  const derivedName = input.fullName ?? input.email.split("@")[0] ?? "User";

  const user = await createUserDB({
    email: input.email,
    passwordHash,
    fullName: derivedName,
    role: input.role,
  });

  const accessToken = signAccessToken({
    userId: user.id,
    role: user.role,
  });

  return { user, accessToken };
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const user = await findUserByEmailDB(input.email);
  if (!user) {
    throw new AuthenticationError("Invalid email or password");
  }

  const isValidPassword = await verifyPassword(
    input.password,
    user.passwordHash,
  );

  if (!isValidPassword) {
    throw new AuthenticationError("Invalid email or password");
  }

  if (user.status !== "ACTIVE") {
    throw new AuthorizationError(
      `Your account is ${user.status.toLowerCase()}. Please contact support`,
    );
  }

  const accessToken = signAccessToken({
    userId: user.id,
    role: user.role,
  });

  const { passwordHash: _omitted, ...safeUser } = user;

  return { user: safeUser, accessToken };
}
