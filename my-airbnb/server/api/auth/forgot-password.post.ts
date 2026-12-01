import { randomBytes } from "node:crypto";
import prisma from "#server/utils/prisma";
import { hashResetToken, resetMailer } from "#server/utils/password-reset";
import { resSuccess } from "#server/utils/response";
import { lockUser } from "#server/utils/auth";

export default defineEventHandler(async (event) => {
  setResponseHeader(event, "Cache-Control", "no-store");
  const send = resetMailer();
  const body = await readBody(event);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const response = resSuccess(null);
  if (email.length > 191 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return response;
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return response;

  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashResetToken(token);
  const created = await prisma.$transaction(async (tx) => {
    if (!(await lockUser(tx, user.id))) return false;
    const previous = await tx.passwordReset.findUnique({ where: { userId: user.id } });
    const now = new Date();
    if (previous && +now - +previous.createdAt < 60_000) return false;
    const data = { tokenHash, createdAt: now, expiresAt: new Date(+now + 30 * 60_000) };
    await tx.passwordReset.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
    return true;
  });
  if (created) {
    // Keep the HTTP response independent of account existence and mail delivery.
    event.waitUntil(send(email, token, body.locale === "en").catch(async () => {
      console.error("Password reset email delivery failed");
      try {
        await prisma.passwordReset.deleteMany({ where: { userId: user.id, tokenHash } });
      } catch {
        console.error("Failed to remove undelivered password reset token");
      }
    }));
  }
  return response;
});
