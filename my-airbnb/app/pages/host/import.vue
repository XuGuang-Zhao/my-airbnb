<script setup lang="ts">
const { t, localizedError, translateMessage } = useLocale();
definePageMeta({ middleware: "auth" });
const rows = shallowRef<unknown[]>([]);
const results = ref<{ row: number; id?: number; error?: string }[]>([]);
const busy = ref(false);
const error = ref("");

async function loadFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  rows.value = [];
  results.value = [];
  error.value = "";
  if (!file) return;
  try {
    if (file.size > 10 * 1024 * 1024) throw new Error();
    const parsed: unknown = JSON.parse(await file.text());
    if (!Array.isArray(parsed) || !parsed.length || parsed.length > 50) throw new Error();
    rows.value = parsed;
  } catch {
    error.value = t("请选择包含 1 至 50 套房源的 JSON 数组文件，最大 10 MB");
  }
}

async function submit() {
  const input = rows.value;
  busy.value = true;
  error.value = "";
  try {
    results.value = await $fetch("/api/host/listings/import", { method: "POST", body: input });
    rows.value = [];
  } catch (failure) {
    error.value = localizedError(failure);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="page narrow">
    <h1>{{ t('批量导入房源') }}</h1>
    <HostNav />
    <form class="panel form-stack" @submit.prevent="submit">
      <p>{{ t('选择旧版房源 JSON 文件。每条记录应包含 title、address、price，图片和房型等字段会随记录导入。导入的房源保存为草稿。') }}</p>
      <label>{{ t('JSON 文件') }} <input type="file" accept=".json,application/json" :disabled="busy" @change="loadFile"></label>
      <p v-if="rows.length">{{ t('待导入 {count} 套房源', { count: rows.length }) }}</p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button class="primary" :disabled="busy || !rows.length">{{ t('导入') }}</button>
    </form>
    <div v-if="results.length" class="panel section-space" aria-live="polite">
      <h2 class="no-top-margin">{{ t('导入结果') }}</h2>
      <ul>
        <li v-for="item in results" :key="item.row">
          {{ t('第 {row} 条', { row: item.row }) }} ·
          <NuxtLink v-if="item.id" :to="'/host/listings/' + item.id">{{ t('已导入，编辑房源') }}</NuxtLink>
          <span v-else class="error">{{ translateMessage(item.error || '') }}</span>
        </li>
      </ul>
    </div>
  </main>
</template>
