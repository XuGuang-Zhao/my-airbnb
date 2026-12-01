<script setup lang="ts">
import { ElMessage, ElMessageBox } from "element-plus";
const { t, localizedError, currency } = useLocale();

definePageMeta({ middleware: "auth" });
const { data, error, refresh } = await useFetch("/api/host/listings");
const busy = ref<number>();

async function change(id: number, published?: boolean) {
  if (published === undefined) {
    try {
      await ElMessageBox.confirm(t("删除后房源将无法恢复。"), t("删除房源"), {
        type: "warning", confirmButtonText: t("确定"), cancelButtonText: t("取消"),
      });
    } catch {
      return;
    }
  }
  busy.value = id;
  try {
    if (published === undefined) await $fetch("/api/host/listings/" + id, { method: "DELETE" });
    else await $fetch("/api/host/listings/" + id, { method: "PATCH", body: { published } });
    await refresh();
  } catch (error) {
    ElMessage.error(localizedError(error));
  } finally {
    busy.value = undefined;
  }
}
</script>

<template>
  <main class="page">
    <h1>{{ t('我的房源') }}</h1>
    <HostNav />
    <NuxtLink class="primary button" to="/host/listings/new">{{ t('创建房源') }}</NuxtLink>
    <p v-if="error" class="error section-space" role="alert">{{ localizedError(error) }}</p>
    <p v-else-if="!data?.length" class="empty section-space">{{ t('还没有房源。') }}</p>
    <div v-else class="list-rows section-space">
      <article v-for="listing in data" :key="listing.id" class="panel summary-row">
        <div>
          <h3><NuxtLink :to="'/listings/' + listing.id">{{ listing.title }}</NuxtLink></h3>
          <p>{{ listing.address }} · {{ currency(listing.nightlyRate) }} · {{ t('每晚') }}</p>
          <p><span class="status-pill" :data-status="listing.published ? 'ACCEPTED' : 'PENDING'">
            {{ listing.published ? t("已发布") : t("未发布") }}
          </span></p>
        </div>
        <div class="actions">
          <NuxtLink class="button" :to="'/host/listings/' + listing.id">{{ t('编辑') }}</NuxtLink>
          <button :disabled="busy !== undefined" @click="change(listing.id, !listing.published)">
            {{ listing.published ? t("下架") : t("发布") }}
          </button>
          <button :disabled="busy !== undefined" @click="change(listing.id)">{{ t('删除') }}</button>
        </div>
      </article>
    </div>
  </main>
</template>
