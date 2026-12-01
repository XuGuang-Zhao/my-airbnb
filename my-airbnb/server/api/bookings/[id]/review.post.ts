import prisma from "#server/utils/prisma";
import { requireUser } from "#server/utils/session";
import { conflict, invalid, missing, positiveId, today } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const id = positiveId(getRouterParam(event, "id"));
  const body = await readBody(event);
  const rating = body?.rating;
  const comment = typeof body?.comment === "string" ? body.comment.trim() : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment || comment.length > 250) {
    invalid("请输入 1 至 5 星评分和 1 至 250 字的评价");
  }
  const booking = await prisma.booking.findFirst({ where: { id, guestId: user.id } });
  if (!booking) missing();
  if (booking.status !== "ACCEPTED" || booking.checkOut > today()) conflict("完成入住后才能评价");
  try {
    const review = await prisma.review.create({ data: { bookingId: id, rating, comment } });
    setResponseStatus(event, 201);
    return review;
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") conflict("该预订已评价");
    throw error;
  }
});
