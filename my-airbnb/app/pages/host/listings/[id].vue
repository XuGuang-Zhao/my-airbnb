<script setup lang="ts">
const { t, localizedError } = useLocale();
definePageMeta({ middleware: "auth", key: (route) => route.path });
const store = useUserStore();
const id = Number(useRoute().params.id);
const { data, error } = await useFetch("/api/listings/" + id);
const initial = computed(() => {
  const item = data.value;
  if (!item || item.hostId !== store.user?.id) return undefined;
  return {
    title: item.title, address: item.address, description: item.description, propertyType: item.propertyType,
    nightlyRate: String(item.nightlyRate), bedrooms: item.bedrooms, beds: item.beds, bathrooms: item.bathrooms,
    amenities: Array.isArray(item.amenities) ? item.amenities.join(", ") : "",
    images: item.images.map(({ url }) => url),
    availability: item.availability.map(({ start, end }) => ({ start: dateLabel(start), end: dateLabel(end) })),
    published: item.published,
  };
});
</script>

<template>
  <main class="page narrow">
    <h1>{{ t('编辑房源') }}</h1>
    <ListingEditor v-if="initial" :listing-id="id" :initial="initial" />
    <p v-else class="error" role="alert">{{ localizedError(error, "找不到可编辑的房源") }}</p>
  </main>
</template>
