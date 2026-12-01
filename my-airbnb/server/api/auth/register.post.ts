import prisma from "#server/utils/prisma";
import { hashPassword, validPassword } from "#server/utils/auth";
import { resSuccess, resFail } from "#server/utils/response";

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const password = body?.password;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 191) {
    return resFail(400, "请输入有效的邮箱");
  }
  if (name.length > 191) return resFail(400, "姓名过长");
  if (!validPassword(password)) {
    return resFail(400, "密码至少 6 个字符，最多 72 字节");
  }

  try {
    const user = await prisma.user.create({
      data: { email, name: name || email.split("@")[0], password: await hashPassword(password) },
      select: { id: true, email: true, name: true, avatar: true, createdAt: true },
    });
    return resSuccess(user, "账号创建成功");
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return resFail(409, "邮箱已注册，请直接登录");
    throw error;
  }
});
