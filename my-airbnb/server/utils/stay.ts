import { Prisma } from "@prisma/client";
import prisma from "./prisma";

export const DAY = 86400000;

export function invalid(message: string): never {
  throw createError({ statusCode: 400, message });
}

export function conflict(message: string): never {
  throw createError({ statusCode: 409, message });
}

export function missing(): never {
  throw createError({ statusCode: 404, message: "记录不存在" });
}

export function positiveId(value: unknown) {
  const number = typeof value === "string" || typeof value === "number" ? Number(value) : NaN;
  if (!Number.isInteger(number) || number < 1 || number > 2147483647) invalid("无效的记录编号");
  return number;
}

export function dateOnly(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1000-01-01") {
    invalid("请输入有效的日期");
  }
  const date = new Date(value + "T00:00:00.000Z");
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== value) invalid("请输入有效的日期");
  return date;
}

export function today() {
  return dateOnly(new Date().toISOString().slice(0, 10));
}

export function dateRange(start: unknown, end: unknown) {
  const checkIn = dateOnly(start);
  const checkOut = dateOnly(end);
  if (checkOut <= checkIn) invalid("退房日期必须晚于入住日期");
  return { checkIn, checkOut };
}

export function covers(checkIn: Date, checkOut: Date) {
  return { start: { lte: checkIn }, end: { gte: checkOut } };
}

export function overlaps(checkIn: Date, checkOut: Date) {
  return { checkIn: { lt: checkOut }, checkOut: { gt: checkIn } };
}

export function listingTransaction<T>(
  listingId: number,
  action: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: number }[]>(
      Prisma.sql`SELECT id FROM Listing WHERE id = ${listingId} FOR UPDATE`,
    );
    if (!rows.length) missing();
    return action(tx);
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
}
