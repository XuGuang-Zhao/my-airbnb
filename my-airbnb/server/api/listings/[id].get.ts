import prisma from "#server/utils/prisma";
import { listingContent } from "#server/utils/listings";
import { currentUser } from "#server/utils/session";
import { missing, positiveId } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const id = positiveId(getRouterParam(event, "id"));
  const listing = await prisma.listing.findUnique({ where: { id }, include: listingContent });
  if (!listing || (!listing.published && (await currentUser(event))?.id !== listing.hostId)) missing();
  const where = { booking: { listingId: id } };
  const [reviews, summary] = await Promise.all([
    prisma.review.findMany({
      where, orderBy: { createdAt: "desc" }, take: 50,
      select: {
        id: true, rating: true, comment: true, createdAt: true,
        booking: { select: { guest: { select: { name: true } } } },
      },
    }),
    prisma.review.aggregate({ where, _avg: { rating: true }, _count: true }),
  ]);
  return { ...listing, reviews, rating: summary._avg.rating, reviewCount: summary._count };
});
