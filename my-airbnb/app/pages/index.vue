<script setup lang="ts">
import heroImage from "~/assets/stay-hero.jpg";

const { t, localizedError, currency } = useLocale();
const route = useRoute();
const filters = reactive({ q: "", checkIn: "", checkOut: "", beds: "", min: "", max: "" });
const queryText = (key: string) => typeof route.query[key] === "string" ? route.query[key] as string : "";
watch(() => route.query, () => {
  for (const key of Object.keys(filters) as (keyof typeof filters)[]) filters[key] = queryText(key);
}, { immediate: true });

const page = computed(() => Number(queryText("page")) || 1);
const query = computed(() => ({
  q: queryText("q"), checkIn: queryText("checkIn"), checkOut: queryText("checkOut"),
  beds: queryText("beds"), min: queryText("min"), max: queryText("max"), page: page.value,
}));
const { data, status, error } = await useFetch("/api/listings", { query });

function search() {
  return navigateTo({ path: "/", query: Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "")) });
}

function changePage(offset: number) {
  return navigateTo({ path: "/", query: { ...route.query, page: page.value + offset } });
}
</script>

<template>
  <main class="page explore-page">
    <section class="search-panel">
      <div class="search-heading">
        <h1>{{ t('寻找下一处住处') }}</h1>
      </div>
      <img class="search-photo" :src="heroImage" alt="" fetchpriority="high" width="790" height="585">
    </section>
    <section class="search-box" :aria-label="t('搜索')">
      <form class="search-fields" @submit.prevent="search">
        <label class="search-location">{{ t('目的地') }} <input v-model.trim="filters.q" :placeholder="t('城市、地址或房源名称')"></label>
        <label>{{ t('入住') }} <input v-model="filters.checkIn" type="date" :required="!!filters.checkOut"></label>
        <label>{{ t('退房') }} <input v-model="filters.checkOut" type="date" :min="filters.checkIn" :required="!!filters.checkIn"></label>
        <label>{{ t('最少床位') }} <input v-model="filters.beds" type="number" min="0" max="999" :placeholder="t('不限')"></label>
        <label>{{ t('最低价') }} <input v-model="filters.min" type="number" min="0" step=".01" :placeholder="t('不限')"></label>
        <label>{{ t('最高价') }} <input v-model="filters.max" type="number" min="0" step=".01" :placeholder="t('不限')"></label>
        <button class="primary">{{ t('搜索') }}</button>
      </form>
    </section>
    <h2>{{ t('可选房源') }}</h2>
    <p v-if="status === 'pending'" role="status">{{ t('正在加载房源…') }}</p>
    <p v-else-if="error" class="error" role="alert">{{ localizedError(error) }}</p>
    <div v-else-if="!data?.items.length" class="empty">
      <p>{{ t('没有符合条件的房源。') }}</p>
      <NuxtLink v-if="page > 1 || Object.values(filters).some(value => value !== '')" class="button" to="/">
        {{ t('清除筛选') }}
      </NuxtLink>
    </div>
    <div v-else class="listing-grid">
      <NuxtLink v-for="listing in data.items" :key="listing.id" class="listing-card"
        :to="{ path: '/listings/' + listing.id, query: { checkIn: query.checkIn || undefined, checkOut: query.checkOut || undefined } }">
        <img v-if="listing.images[0]" :src="listing.images[0].url" :alt="listing.title" loading="lazy">
        <div v-else class="photo-placeholder">{{ t('暂无图片') }}</div>
        <div class="card-body">
          <h3>{{ listing.title }}</h3>
          <p>{{ listing.address }} · {{ listing.propertyType }} · {{ t('{count} 张床', { count: listing.beds }) }}</p>
          <strong>{{ currency(listing.nightlyRate) }}</strong> <span class="muted">{{ t('每晚') }}</span>
        </div>
      </NuxtLink>
    </div>
    <div v-if="page > 1 || data?.hasMore" class="actions pagination">
      <button v-if="page > 1" @click="changePage(-1)">{{ t('上一页') }}</button>
      <button v-if="data?.hasMore" @click="changePage(1)">{{ t('下一页') }}</button>
    </div>
  </main>
</template>
