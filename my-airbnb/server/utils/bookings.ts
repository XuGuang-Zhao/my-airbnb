import type { Prisma } from "@prisma/client";
import { conflict, covers, overlaps, today } from "./stay";

export const bookingSummary = {
  id: true, checkIn: true, checkOut: true, status: true, totalPrice: true,
  listing: { select: { id: true, title: true, published: true } },
} satisfies Prisma.BookingSelect;

export async function assertAvailable(
  tx: Prisma.TransactionClient, listingId: number, checkIn: Date, checkOut: Date,
) {
  if (checkIn < today()) conflict("入住日期已过");
  const slot = await tx.availability.findFirst({
    where: { listingId, ...covers(checkIn, checkOut) }, select: { id: true },
  });
  if (!slot) conflict("该入住区间不在可订日期内");
  const occupied = await tx.booking.findFirst({
    where: { listingId, status: "ACCEPTED", ...overlaps(checkIn, checkOut) }, select: { id: true },
  });
  if (occupied) conflict("该日期已被预订");
}
