import { requireUser } from "#server/utils/session";
import { assertAvailable } from "#server/utils/bookings";
import { conflict, dateRange, DAY, invalid, listingTransaction, missing, positiveId } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const body = await readBody(event);
  const listingId = positiveId(body?.listingId);
  const { checkIn, checkOut } = dateRange(body?.checkIn, body?.checkOut);
  const nights = (+checkOut - +checkIn) / DAY;
  if (nights > 365) invalid("单次预订最多 365 晚");

  const booking = await listingTransaction(listingId, async (tx) => {
    const listing = await tx.listing.findUnique({ where: { id: listingId } });
    if (!listing?.published) missing();
    if (listing.hostId === user.id) conflict("不能预订自己的房源");
    await assertAvailable(tx, listingId, checkIn, checkOut);
    const pending = await tx.booking.findFirst({
      where: { listingId, guestId: user.id, checkIn, checkOut, status: "PENDING" },
      select: { id: true },
    });
    if (pending) conflict("已有相同日期的待处理申请");
    return tx.booking.create({
      data: { listingId, guestId: user.id, checkIn, checkOut, totalPrice: listing.nightlyRate.mul(nights) },
      select: { id: true, status: true, totalPrice: true },
    });
  });
  setResponseStatus(event, 201);
  return booking;
});
