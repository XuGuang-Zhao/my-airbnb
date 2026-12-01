import prisma from "#server/utils/prisma";
import { readSessionToken } from "#server/utils/session";
import { resSuccess } from "#server/utils/response";

export default defineEventHandler(async (event) => {
  try {
    const token = await readSessionToken(event);
    if (token) {
      await prisma.userSession.deleteMany({ where: { tokenKey: token.sessionKey, userId: token.sub } });
    }
  } finally {
    deleteCookie(event, "airbnb_token", { path: "/" });
  }
  return resSuccess(null, "登出成功");
});
