import prisma from "#server/utils/prisma";
import { assertAvailable } from "#server/utils/bookings";
import { requireUser } from "#server/utils/session";
import { conflict, invalid, listingTransaction, missing, positiveId } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const id = positiveId(getRouterParam(event, "id"));
  const { status } = (await readBody(event)) ?? {};
  if (status !== "ACCEPTED" && status !== "DECLINED") invalid("请选择接受或拒绝");
  const match = await prisma.booking.findFirst({
    where: { id, listing: { hostId: user.id } }, select: { listingId: true },
  });
  if (!match) missing();
  return listingTransaction(match.listingId, async (tx) => {
    const booking = await tx.booking.findUniqueOrThrow({ where: { id }, include: { listing: true } });
    if (booking.status === status) return { id, status };
    if (booking.status !== "PENDING") conflict("该预订已处理");
    if (status === "ACCEPTED") {
      if (!booking.listing.published) conflict("房源已下架");
      await assertAvailable(tx, booking.listingId, booking.checkIn, booking.checkOut);
    }
    return tx.booking.update({ where: { id }, data: { status }, select: { id: true, status: true } });
  });
});
