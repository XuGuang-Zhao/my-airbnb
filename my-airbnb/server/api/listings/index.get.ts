import type { Prisma } from "@prisma/client";
import prisma from "#server/utils/prisma";
import { count, listingCard, money } from "#server/utils/listings";
import { covers, dateRange, invalid, overlaps, positiveId } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const query = getQuery(event);
  const filters: Prisma.ListingWhereInput = { published: true };
  if (typeof query.q === "string" && query.q.trim()) {
    const contains = query.q.trim().slice(0, 191);
    filters.OR = [{ title: { contains } }, { address: { contains } }];
  }
  if (query.beds !== undefined && query.beds !== "") filters.beds = { gte: count(query.beds) };
  const min = query.min ? money(query.min) : undefined;
  const max = query.max ? money(query.max) : undefined;
  if (min && max && min.gt(max)) invalid("最低价不能高于最高价");
  if (min || max) filters.nightlyRate = { gte: min, lte: max };
  if (query.checkIn || query.checkOut) {
    const { checkIn, checkOut } = dateRange(query.checkIn, query.checkOut);
    filters.availability = { some: covers(checkIn, checkOut) };
    filters.bookings = { none: { status: "ACCEPTED", ...overlaps(checkIn, checkOut) } };
  }
  const page = query.page === undefined ? 1 : positiveId(query.page);
  if (page > 10000) invalid("页数超出范围");
  const pageSize = 12;
  const results = await prisma.listing.findMany({
    where: filters, select: listingCard,
    orderBy: [{ title: "asc" }, { id: "asc" }],
    skip: (page - 1) * pageSize, take: pageSize + 1,
  });
  return { items: results.slice(0, pageSize), hasMore: results.length > pageSize };
});
