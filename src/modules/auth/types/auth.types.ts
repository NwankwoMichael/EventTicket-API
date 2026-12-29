import type { SafeUser } from "../../users/repository/users.repository.js";

export interface AuthResponse {
  user: SafeUser;
  accessToken: string;
}
