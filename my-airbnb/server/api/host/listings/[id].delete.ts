import { requireUser } from "#server/utils/session";
import { conflict, listingTransaction, missing, positiveId } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const id = positiveId(getRouterParam(event, "id"));
  return listingTransaction(id, async (tx) => {
    const listing = await tx.listing.findFirst({
      where: { id, hostId: user.id }, select: { _count: { select: { bookings: true } } },
    });
    if (!listing) missing();
    if (listing._count.bookings) conflict("房源已有预订记录，可下架保留历史");
    await tx.listing.delete({ where: { id } });
    return { id };
  });
});
