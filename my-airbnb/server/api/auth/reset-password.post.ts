import prisma from "#server/utils/prisma";
import { hashResetToken } from "#server/utils/password-reset";
import { hashPassword, lockUser, validPassword } from "#server/utils/auth";
import { resSuccess } from "#server/utils/response";
import { invalid } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  setResponseHeader(event, "Cache-Control", "no-store");
  const body = await readBody(event);
  const token = body?.token;
  const password = body?.password;
  if (!validPassword(password)) invalid("密码至少 6 个字符，最多 72 字节");
  const invalidLink = "重置链接无效或已过期，请重新申请";
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(token)) invalid(invalidLink);
  const tokenHash = hashResetToken(token);
  const request = await prisma.passwordReset.findUnique({ where: { tokenHash } });
  if (!request || request.expiresAt <= new Date()) invalid(invalidLink);

  const hash = await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    if (!(await lockUser(tx, request.userId))) invalid(invalidLink);
    const consumed = await tx.passwordReset.deleteMany({
      where: { userId: request.userId, tokenHash, expiresAt: { gt: new Date() } },
    });
    if (!consumed.count) invalid(invalidLink);
    await tx.user.update({ where: { id: request.userId }, data: { password: hash } });
    await tx.userSession.deleteMany({ where: { userId: request.userId } });
  });
  deleteCookie(event, "airbnb_token", { path: "/" });
  return resSuccess(null);
});
