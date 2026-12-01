import { verifyToken } from "./auth";
import prisma from "./prisma";

type RequestEvent = Parameters<typeof getCookie>[0];

export async function readSessionToken(event: RequestEvent) {
  const token = getCookie(event, "airbnb_token");
  if (!token) return null;
  try {
    const decoded = await verifyToken(token);
    return Number.isSafeInteger(decoded.sub) && decoded.sub > 0 && typeof decoded.sessionKey === "string"
      ? decoded : null;
  } catch {
    return null;
  }
}

export async function currentUser(event: RequestEvent) {
  const token = await readSessionToken(event);
  if (!token) return null;
  const session = await prisma.userSession.findFirst({
    where: { userId: token.sub, tokenKey: token.sessionKey, expiresAt: { gt: new Date() } },
    select: { user: { select: { id: true, email: true, name: true, avatar: true } } },
  });
  return session?.user ?? null;
}

export async function requireUser(event: RequestEvent) {
  const user = await currentUser(event);
  if (!user) throw createError({ statusCode: 401, message: "请先登录" });
  return user;
}
