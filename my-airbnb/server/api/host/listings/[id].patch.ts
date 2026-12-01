import { requireUser } from "#server/utils/session";
import { invalid, listingTransaction, missing, positiveId } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const id = positiveId(getRouterParam(event, "id"));
  const { published } = (await readBody(event)) ?? {};
  if (typeof published !== "boolean") invalid("房源发布状态无效");
  return listingTransaction(id, async (tx) => {
    const listing = await tx.listing.findFirst({
      where: { id, hostId: user.id },
      select: { _count: { select: { images: true, availability: true } } },
    });
    if (!listing) missing();
    if (published && (!listing._count.images || !listing._count.availability)) {
      invalid("发布前请添加图片和可订日期");
    }
    return tx.listing.update({ where: { id }, data: { published }, select: { id: true, published: true } });
  });
});
