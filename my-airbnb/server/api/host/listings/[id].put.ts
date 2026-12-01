import { listingInput } from "#server/utils/listings";
import { requireUser } from "#server/utils/session";
import { listingTransaction, missing, positiveId } from "#server/utils/stay";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const id = positiveId(getRouterParam(event, "id"));
  const { fields, images, availability } = listingInput(await readBody(event));
  return listingTransaction(id, async (tx) => {
    const owned = await tx.listing.findFirst({ where: { id, hostId: user.id }, select: { id: true } });
    if (!owned) missing();
    await tx.listingImage.deleteMany({ where: { listingId: id } });
    await tx.availability.deleteMany({ where: { listingId: id } });
    return tx.listing.update({
      where: { id },
      data: { ...fields, images: { create: images }, availability: { create: availability } },
      select: { id: true },
    });
  });
});
