import { compare } from "bcryptjs";
import { cookies } from "next/headers";
import { normalizeIndianMobile } from "@/lib/mobile";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  homeForRole,
  signSession,
  verifySessionToken,
  type SessionUser,
} from "@/lib/session-token";

export { SESSION_COOKIE, homeForRole, type SessionUser };

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  const session = await verifySessionToken(token);
  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      mobile: true,
      fullName: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return {
    id: user.id,
    mobile: user.mobile,
    fullName: user.fullName,
    role: user.role,
  };
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new Error("You must be signed in.");
  }
  return session;
}

export async function requireAdmin(): Promise<SessionUser> {
  const session = await requireSession();
  if (session.role !== "ADMIN") {
    throw new Error("Admin access is required.");
  }
  return session;
}

export async function authenticateUser(identifier: string, password: string) {
  const value = identifier.trim();
  const mobile = normalizeIndianMobile(value);
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        ...(mobile ? [{ mobile }] : []),
        { fullName: { equals: value, mode: "insensitive" } },
      ],
    },
  });

  if (!user) {
    return { error: "Invalid name or password." };
  }

  const valid = await compare(password, user.passwordHash);
  if (!valid) {
    return { error: "Invalid name or password." };
  }

  if (!user.isActive) {
    return { error: "This account is inactive. Contact the administrator." };
  }

  return {
    user: {
      id: user.id,
      mobile: user.mobile,
      fullName: user.fullName,
      role: user.role,
    } satisfies SessionUser,
  };
}

export { signSession };
