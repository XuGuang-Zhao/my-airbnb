import { Prisma } from "@prisma/client";
import { dateRange, invalid } from "./stay";

export const listingCard = {
  id: true, title: true, address: true, nightlyRate: true, propertyType: true, beds: true,
  images: { select: { url: true }, orderBy: { id: "asc" }, take: 1 },
} satisfies Prisma.ListingSelect;

export const listingContent = {
  images: { select: { url: true }, orderBy: { id: "asc" } },
  availability: { select: { start: true, end: true }, orderBy: { start: "asc" } },
} satisfies Prisma.ListingInclude;

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid("房源数据格式无效");
  return value as Record<string, unknown>;
}

function word(value: unknown, field: string, max = 191, optional = false) {
  if (typeof value !== "string") invalid(field + "格式不正确");
  const text = value.trim();
  if ((!optional && !text) || text.length > max) invalid(field + "长度不符合要求");
  return text;
}

export function money(value: unknown) {
  if ((typeof value !== "number" && typeof value !== "string") ||
      !/^\d{1,10}(\.\d{1,2})?$/.test(String(value))) invalid("价格格式不正确");
  return new Prisma.Decimal(value);
}

export function count(value: unknown) {
  const number = typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value))
    ? Number(value) : NaN;
  if (!Number.isInteger(number) || number < 0 || number > 999) invalid("数量须为 0 至 999 的整数");
  return number;
}

function image(value: unknown) {
  const url = word(value, "图片", 2800000);
  if (/^https?:\/\/[^\s]+$/i.test(url) ||
      /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i.test(url)) return { url };
  invalid("请使用 HTTP(S) 图片地址或 JPEG、PNG、WebP、GIF 图片");
}

export function listingInput(value: unknown) {
  const input = record(value);
  if (!Array.isArray(input.images) || input.images.length > 8) invalid("最多添加 8 张图片");
  if (!Array.isArray(input.amenities) || input.amenities.length > 40) invalid("最多添加 40 项设施");
  if (!Array.isArray(input.availability) || input.availability.length > 30) invalid("最多添加 30 个可订时段");
  if (typeof input.published !== "boolean") invalid("房源发布状态无效");
  const slots = input.availability.map((value) => {
    const slot = record(value);
    const { checkIn, checkOut } = dateRange(slot.start, slot.end);
    return { start: checkIn, end: checkOut };
  }).sort((a, b) => +a.start - +b.start);
  const availability: typeof slots = [];
  for (const slot of slots) {
    const last = availability.at(-1);
    if (last && slot.start <= last.end) {
      if (slot.end > last.end) last.end = slot.end;
    } else {
      availability.push(slot);
    }
  }
  const images = input.images.map(image);
  if (images.reduce((size, item) => size + item.url.length, 0) > 6000000) invalid("房源图片总大小超出限制");
  if (input.published && (!images.length || !availability.length)) invalid("发布前请添加图片和可订日期");
  const nightlyRate = money(input.nightlyRate);
  if (nightlyRate.lte(0)) invalid("每晚价格须大于零");

  return {
    fields: {
      title: word(input.title, "标题"),
      address: word(input.address, "地址"),
      description: word(input.description ?? "", "描述", 4000, true),
      propertyType: word(input.propertyType, "房型"),
      nightlyRate,
      bedrooms: count(input.bedrooms),
      beds: count(input.beds),
      bathrooms: count(input.bathrooms),
      amenities: [...new Set(input.amenities.map((item) => word(item, "设施", 80)))],
      published: input.published,
    },
    images,
    availability,
  };
}

export function legacyListing(value: unknown) {
  const item = record(value);
  const details = record(item.metadata ?? {});
  const beds = Array.isArray(details.beds) ? details.beds : [];
  return listingInput({
    title: item.title, address: item.address, nightlyRate: item.price,
    propertyType: details.propertyType ?? "其他",
    bedrooms: beds.length, beds: details.numOfBed ?? 0, bathrooms: details.numOfBathroom ?? 0,
    amenities: details.amenities ?? details.amenties ?? [],
    images: Array.isArray(item.thumbnail) ? item.thumbnail : item.thumbnail ? [item.thumbnail] : [],
    availability: [], published: false,
  });
}
