<script setup lang="ts">
const { t, localizedError, currency } = useLocale();
const route = useRoute();
const store = useUserStore();
const url = computed(() => "/api/listings/" + route.params.id);
const { data: listing, error } = await useFetch(url);
const dateFromQuery = (key: string) => {
  const value = route.query[key];
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
};
const checkIn = ref(dateFromQuery("checkIn"));
const checkOut = ref(dateFromQuery("checkOut"));
const nights = computed(() => Math.max(0, (Date.parse(checkOut.value) - Date.parse(checkIn.value)) / 86400000) || 0);
const busy = ref(false);
const bookingError = ref("");
const amenities = computed(() => Array.isArray(listing.value?.amenities) ? listing.value.amenities : []);

async function reserve() {
  if (!store.isLogin) {
    await navigateTo({ path: route.path, query: { ...route.query, checkIn: checkIn.value, checkOut: checkOut.value, login: "1" } });
    return;
  }
  busy.value = true;
  bookingError.value = "";
  try {
    await $fetch("/api/bookings", {
      method: "POST",
      body: { listingId: listing.value?.id, checkIn: checkIn.value, checkOut: checkOut.value },
    });
    await navigateTo("/trips");
  } catch (error) {
    bookingError.value = localizedError(error);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="page">
    <p v-if="error" class="error" role="alert">{{ localizedError(error, "找不到该房源") }}</p>
    <template v-if="listing">
      <h1>{{ listing.title }}</h1>
      <p>{{ listing.address }} · {{ listing.propertyType }}</p>
      <p v-if="!listing.published" class="muted">{{ t('此房源尚未发布。') }}</p>
      <div class="detail-layout">
        <div>
          <div v-if="listing.images.length" class="media">
            <el-carousel v-if="listing.images.length > 1" class="listing-carousel" height="min(55vw, 440px)" :autoplay="false">
              <el-carousel-item v-for="(image, index) in listing.images" :key="index">
                <img :src="image.url" :alt="t('{title}，图片 {number}', { title: listing.title, number: index + 1 })">
              </el-carousel-item>
            </el-carousel>
            <img v-else class="listing-main-photo" :src="listing.images[0]?.url" :alt="listing.title">
          </div>
          <h2>{{ t('房源详情') }}</h2>
          <p>{{ t('{count} 间卧室', { count: listing.bedrooms }) }} · {{ t('{count} 张床', { count: listing.beds }) }} · {{ t('{count} 间浴室', { count: listing.bathrooms }) }}</p>
          <p v-if="listing.description" class="description">{{ listing.description }}</p>
          <template v-if="amenities.length">
            <h3>{{ t('设施') }}</h3>
            <p>{{ amenities.join(" · ") }}</p>
          </template>
          <h2>{{ t('住客评价') }}</h2>
          <p v-if="listing.rating !== null">{{ listing.rating.toFixed(1) }} / 5 · {{ t('{count} 条评价', { count: listing.reviewCount }) }}</p>
          <p v-else class="muted">{{ t('暂无住客评价。') }}</p>
          <div class="list-rows">
            <article v-for="review in listing.reviews" :key="review.id" class="panel">
              <h3>{{ review.booking.guest.name || t("住客") }} · {{ t('{count} 星', { count: review.rating }) }}</h3>
              <p class="muted">{{ dateLabel(review.createdAt) }}</p>
              <p class="description">{{ review.comment }}</p>
            </article>
          </div>
        </div>
        <aside class="panel booking-panel">
          <h2 class="no-top-margin">{{ currency(listing.nightlyRate) }} <small class="muted">{{ t('每晚') }}</small></h2>
          <form v-if="listing.published && store.user?.id !== listing.hostId" class="form-stack" @submit.prevent="reserve">
            <label>{{ t('入住') }} <input v-model="checkIn" type="date" :min="todayLabel()" required></label>
            <label>{{ t('退房') }} <input v-model="checkOut" type="date" :min="checkIn || todayLabel()" required></label>
            <p v-if="nights">{{ t('{nights} 晚 · 预计 {total}', { nights, total: currency(nights * Number(listing.nightlyRate)) }) }}</p>
            <p v-if="bookingError" class="error" role="alert">{{ bookingError }}</p>
            <button class="primary" :disabled="busy">{{ store.isLogin ? t("提交预订申请") : t("登录后预订") }}</button>
          </form>
          <p v-else-if="store.user?.id === listing.hostId">{{ t('这是你发布的房源。') }}</p>
          <template v-if="listing.availability.length">
            <h3 class="section-space">{{ t('可订时段') }}</h3>
            <p v-for="slot in listing.availability" :key="slot.start" class="muted">
              {{ t('{start} 至 {end}', { start: dateLabel(slot.start), end: dateLabel(slot.end) }) }}
            </p>
          </template>
        </aside>
      </div>
    </template>
  </main>
</template>
