import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import { JwtPayloadSchema, type JwtUserPayload } from "../types/types.js";
import { JWTExpiredError, JWTInvalidError } from "../errors/httpErrors.js";

type JwtExpiresIn = Exclude<SignOptions["expiresIn"], undefined>;

export function signAccessToken(payload: JwtUserPayload): string {
  const options: SignOptions = {
    algorithm: "HS256",
    expiresIn: env.JWT_EXPIRES_IN as JwtExpiresIn,
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options);
}

export function verifyAccessToken(token: string): JwtUserPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
    });

    const result = JwtPayloadSchema.safeParse(decoded);
    if (!result.success) {
      throw new JWTInvalidError("Malformed access token payload");
    }

    return result.data;
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new JWTExpiredError("Access token has expired");
    }
    if (err instanceof JWTExpiredError || err instanceof JWTInvalidError) {
      throw err;
    }
    throw new JWTInvalidError("Invalid access token");
  }
}
