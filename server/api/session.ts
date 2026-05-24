import { parse, serialize } from "cookie";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";

export const SESSION_COOKIE = "refurbico_session";

function secret() {
  return process.env.JWT_ACCESS_SECRET ?? "change-me-access";
}

export function signSessionToken(userId: string) {
  return jwt.sign({ sub: userId }, secret(), { expiresIn: "7d" });
}

export function verifySessionToken(token: string): { sub: string } | null {
  try {
    return jwt.verify(token, secret()) as { sub: string };
  } catch {
    return null;
  }
}

export function getSessionUserId(req: Pick<Request, "headers">): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  const cookies = parse(raw);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const v = verifySessionToken(token);
  return v?.sub ?? null;
}

export function setSessionCookie(res: Response, token: string) {
  res.setHeader(
    "Set-Cookie",
    serialize(SESSION_COOKIE, token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7
    })
  );
}

export function clearSessionCookie(res: Response) {
  res.setHeader(
    "Set-Cookie",
    serialize(SESSION_COOKIE, "", {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 0
    })
  );
}
