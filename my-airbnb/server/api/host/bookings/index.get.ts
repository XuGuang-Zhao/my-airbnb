import prisma from "#server/utils/prisma";
import { bookingSummary } from "#server/utils/bookings";
import { requireUser } from "#server/utils/session";

export default defineEventHandler(async (event) => {
  const { id } = await requireUser(event);
  return prisma.booking.findMany({
    where: { listing: { hostId: id } }, orderBy: { id: "desc" },
    select: { ...bookingSummary, guest: { select: { name: true } } },
  });
});
