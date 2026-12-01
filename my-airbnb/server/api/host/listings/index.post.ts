import prisma from "#server/utils/prisma";
import { listingInput } from "#server/utils/listings";
import { requireUser } from "#server/utils/session";

export default defineEventHandler(async (event) => {
  const user = await requireUser(event);
  const { fields, images, availability } = listingInput(await readBody(event));
  const listing = await prisma.listing.create({
    data: { ...fields, hostId: user.id, images: { create: images }, availability: { create: availability } },
    select: { id: true },
  });
  setResponseStatus(event, 201);
  return listing;
});
