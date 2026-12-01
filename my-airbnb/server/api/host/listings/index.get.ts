import prisma from "#server/utils/prisma";
import { listingCard } from "#server/utils/listings";
import { requireUser } from "#server/utils/session";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  return prisma.listing.findMany({
    where: { hostId: user.id }, orderBy: { id: "desc" },
    select: { ...listingCard, published: true },
  });
});
