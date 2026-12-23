import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "ledgerx_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export type SessionUser = {
  id: string;
  mobile: string;
  fullName: string;
  role: "ADMIN" | "INVESTOR";
};

const BLOCKED_JWT_SECRETS = new Set([
  "replace-with-a-long-random-secret",
  "ledgerx-dev-secret-change-me-before-production-use",
]);

export function assertJwtSecret(secret: string | undefined) {
  const value = secret?.trim() ?? "";
  if (value.length < 32 || BLOCKED_JWT_SECRETS.has(value)) {
    throw new Error("JWT_SECRET must be a random string of at least 32 characters.");
  }
  return value;
}

function getJwtSecret() {
  return new TextEncoder().encode(assertJwtSecret(process.env.JWT_SECRET));
}

export async function signSession(user: SessionUser): Promise<string> {
  return new SignJWT({
    mobile: user.mobile,
    fullName: user.fullName,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || (payload.role !== "ADMIN" && payload.role !== "INVESTOR")) {
      return null;
    }

    return {
      id: payload.sub,
      mobile: String(payload.mobile ?? payload.email ?? ""),
      fullName: String(payload.fullName ?? ""),
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export function homeForRole(role: SessionUser["role"]) {
  return role === "ADMIN" ? "/admin" : "/dashboard";
}
