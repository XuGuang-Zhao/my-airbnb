import prisma from "#server/utils/prisma";
import { requireUser } from "#server/utils/session";
import { conflict, listingTransaction, missing, positiveId, today } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const id = positiveId(getRouterParam(event, "id"));
  const match = await prisma.booking.findFirst({ where: { id, guestId: user.id }, select: { listingId: true } });
  if (!match) missing();
  return listingTransaction(match.listingId, async (tx) => {
    const booking = await tx.booking.findUniqueOrThrow({ where: { id } });
    if (booking.status === "CANCELLED") return { id, status: booking.status };
    if (booking.status !== "PENDING" && !(booking.status === "ACCEPTED" && booking.checkIn > today())) {
      conflict("该订单当前无法取消");
    }
    return tx.booking.update({ where: { id }, data: { status: "CANCELLED" }, select: { id: true, status: true } });
  });
});
