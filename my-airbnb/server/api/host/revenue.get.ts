import { Prisma } from "@prisma/client";
import prisma from "#server/utils/prisma";
import { requireUser } from "#server/utils/session";
import { DAY, dateRange, invalid, overlaps, today } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const query = getQuery(event);
  const tomorrow = new Date(+today() + DAY);
  const { checkIn, checkOut } = query.start || query.end
    ? dateRange(query.start, query.end)
    : { checkIn: new Date(+tomorrow - DAY * 30), checkOut: tomorrow };
  const days = (+checkOut - +checkIn) / DAY;
  if (days > 366) invalid("最多查询 366 天");
  const amounts = Array.from({ length: days }, () => new Prisma.Decimal(0));
  const bookings = await prisma.booking.findMany({
    where: { listing: { hostId: user.id }, status: "ACCEPTED", ...overlaps(checkIn, checkOut) },
    select: { checkIn: true, checkOut: true, totalPrice: true },
  });
  for (const booking of bookings) {
    const rate = booking.totalPrice.div((+booking.checkOut - +booking.checkIn) / DAY);
    const first = Math.max(0, (+booking.checkIn - +checkIn) / DAY);
    const last = Math.min(days, (+booking.checkOut - +checkIn) / DAY);
    for (let day = first; day < last; day++) amounts[day] = amounts[day]!.plus(rate);
  }
  return amounts.map((amount, index) => ({
    date: new Date(+checkIn + index * DAY).toISOString().slice(0, 10), amount: amount.toFixed(2),
  }));
});
