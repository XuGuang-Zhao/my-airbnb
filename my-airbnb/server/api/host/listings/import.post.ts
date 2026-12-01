import prisma from "#server/utils/prisma";
import { legacyListing } from "#server/utils/listings";
import { requireUser } from "#server/utils/session";
import { invalid } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const payload = await readBody(event);
  if (!Array.isArray(payload) || !payload.length || payload.length > 50) invalid("一次可导入 1 至 50 套房源");

  const results: { row: number; id?: number; error?: string }[] = [];
  for (const [index, entry] of payload.entries()) {
    try {
      const { fields, images } = legacyListing(entry);
      const { id } = await prisma.listing.create({
        data: { ...fields, hostId: user.id, images: { create: images } },
        select: { id: true },
      });
      results.push({ row: index + 1, id });
    } catch (error) {
      const failure = error as { statusCode?: number; message?: string };
      results.push({ row: index + 1, error: failure.statusCode === 400 ? failure.message : "保存失败" });
    }
  }
  return results;
});
