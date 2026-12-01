import { currentUser } from "#server/utils/session";
import { resSuccess, resFail } from "#server/utils/response";

export default defineEventHandler(async (event) => {
  setResponseHeader(event, "Cache-Control", "no-store");
  const user = await currentUser(event);
  return user ? resSuccess(user) : resFail(401, "未登录");
});
