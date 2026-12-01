import prisma from "#server/utils/prisma";
import { comparePassword, createToken, genSessionKey, lockUser } from "#server/utils/auth";
import { resSuccess, resFail } from "#server/utils/response";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = body?.password;
  if (!email || typeof password !== "string" || !password) return resFail(400, "请输入邮箱和密码");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !comparePassword(password, user.password)) return resFail(401, "邮箱或密码错误");

  const config = useRuntimeConfig();
  const maxAge = (Number(config.SESSION_MAX_DAYS) || 7) * 86400;
  const sessionKey = genSessionKey();
  const token = await createToken(user.id, sessionKey);
  const created = await prisma.$transaction(async (tx) => {
    const current = await lockUser(tx, user.id);
    if (current?.password !== user.password) return false;
    await tx.userSession.create({
      data: {
        userId: user.id,
        tokenKey: sessionKey,
        expiresAt: new Date(Date.now() + maxAge * 1000),
        ipAddress: getRequestIP(event)?.slice(0, 191),
        userAgent: getRequestHeader(event, "user-agent")?.slice(0, 191),
      },
    });
    return true;
  });
  if (!created) return resFail(401, "邮箱或密码错误");
  setCookie(event, "airbnb_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  const { id, name, avatar } = user;
  return resSuccess({ id, email: user.email, name, avatar }, "登录成功");
});
