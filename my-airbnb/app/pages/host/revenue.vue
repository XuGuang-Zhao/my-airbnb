<script setup lang="ts">
const { t, localizedError, currency } = useLocale();
definePageMeta({ middleware: "auth" });

const query = ref<{ start?: string; end?: string }>({});
const { data, error, status, execute } = await useFetch("/api/host/revenue", { query, watch: false });
const start = ref(data.value?.[0]?.date ?? "");
const end = ref(data.value?.length
  ? new Date(Date.parse(data.value.at(-1)!.date) + 86400000).toISOString().slice(0, 10) : "");
const points = computed(() => data.value ?? []);
const chartMax = computed(() => Math.max(1, ...points.value.map((point) => Number(point.amount))));
const chartTotal = computed(() => points.value.reduce((sum, point) => sum + Number(point.amount), 0));

async function search() {
  query.value = { start: start.value, end: end.value };
  await execute();
}
</script>

<template>
  <main class="page">
    <h1>{{ t('收入图') }}</h1>
    <HostNav />
    <form class="actions" @submit.prevent="search">
      <label>{{ t('开始日期') }} <input v-model="start" type="date" required></label>
      <label>{{ t('结束日期（不含）') }} <input v-model="end" type="date" :min="start" required></label>
      <button class="primary" :disabled="status === 'pending'">{{ t('查询') }}</button>
    </form>
    <p v-if="error" class="error section-space" role="alert">{{ localizedError(error) }}</p>
    <div v-if="points.length" class="panel section-space">
      <h2 class="no-top-margin">{{ t('预订收入') }} · {{ currency(chartTotal) }}</h2>
      <p class="muted">{{ t('按已确认订单的住宿夜数计算。') }}</p>
      <div class="revenue-chart" role="img" :aria-label="t('每日收入，合计 {amount}', { amount: currency(chartTotal) })">
        <div v-for="point in points" :key="point.date" class="revenue-column"
          :title="point.date + ' · ' + currency(point.amount)">
          <div class="revenue-bar" :style="{ height: (Number(point.amount) / chartMax * 100) + '%' }" />
        </div>
      </div>
      <div class="summary-row muted"><span>{{ points[0]?.date }}</span><span>{{ points.at(-1)?.date }}</span></div>
      <details class="section-space">
        <summary>{{ t('查看每日金额') }}</summary>
        <table><thead><tr><th scope="col">{{ t('日期') }}</th><th scope="col">{{ t('金额') }}</th></tr></thead>
          <tbody><tr v-for="point in points" :key="point.date"><td>{{ point.date }}</td><td>{{ currency(point.amount) }}</td></tr></tbody>
        </table>
      </details>
    </div>
  </main>
</template>
