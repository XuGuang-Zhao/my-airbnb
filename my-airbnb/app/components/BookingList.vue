<script setup lang="ts">
import { ElMessage, ElMessageBox } from "element-plus";
const { t, localizedError, currency } = useLocale();

const props = defineProps<{ host?: boolean }>();
const endpoint = props.host ? "/api/host/bookings" : "/api/bookings";
const { data, error, refresh } = await useFetch(endpoint);
const busy = ref(false);
const reviewId = ref<number>();
const reviewOpen = ref(false);
const review = reactive({ rating: 5, comment: "" });
const reviewError = ref("");
const labels = { PENDING: "待处理", ACCEPTED: "已确认", DECLINED: "已拒绝", CANCELLED: "已取消" } as const;
const confirmations = { ACCEPTED: "接受这笔预订？", DECLINED: "拒绝这笔预订？", CANCELLED: "取消这笔预订？" } as const;
const today = todayLabel();

async function update(id: number, action: "ACCEPTED" | "DECLINED" | "CANCELLED") {
  try {
    await ElMessageBox.confirm(t(confirmations[action]),
      t("处理预订"), { type: "warning", confirmButtonText: t("确定"), cancelButtonText: t("取消") });
  } catch {
    return;
  }
  busy.value = true;
  try {
    if (action === "CANCELLED") await $fetch("/api/bookings/" + id + "/cancel", { method: "POST" });
    else await $fetch("/api/host/bookings/" + id, { method: "PATCH", body: { status: action } });
    await refresh();
  } catch (error) {
    ElMessage.error(localizedError(error));
  } finally {
    busy.value = false;
  }
}

function openReview(id: number) {
  reviewId.value = id;
  review.rating = 5;
  review.comment = "";
  reviewError.value = "";
  reviewOpen.value = true;
}

async function submitReview() {
  if (!reviewId.value) return;
  busy.value = true;
  try {
    await $fetch("/api/bookings/" + reviewId.value + "/review", { method: "POST", body: review });
    reviewOpen.value = false;
    await refresh();
    ElMessage.success(t("评价已发布"));
  } catch (failure) {
    reviewError.value = localizedError(failure);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <p v-if="error" class="error" role="alert">{{ localizedError(error) }}</p>
  <p v-else-if="!data?.length" class="empty">{{ t('暂无预订记录。') }}</p>
  <div v-else class="list-rows">
    <article v-for="booking in data" :key="booking.id" class="panel summary-row">
      <div>
        <h3>
          <NuxtLink v-if="booking.listing.published || host" :to="'/listings/' + booking.listing.id">
            {{ booking.listing.title }}
          </NuxtLink>
          <template v-else>{{ booking.listing.title }}</template>
        </h3>
        <p>{{ t('{start} 至 {end}', { start: dateLabel(booking.checkIn), end: dateLabel(booking.checkOut) }) }} · {{ currency(booking.totalPrice) }}</p>
        <p><span class="status-pill" :data-status="booking.status">{{ t(labels[booking.status]) }}</span>
          <span v-if="'guest' in booking" class="muted"> · {{ booking.guest.name || t("住客") }}</span></p>
      </div>
      <div v-if="host && booking.status === 'PENDING'" class="actions">
        <button class="primary" :disabled="busy" @click="update(booking.id, 'ACCEPTED')">{{ t('接受') }}</button>
        <button :disabled="busy" @click="update(booking.id, 'DECLINED')">{{ t('拒绝') }}</button>
      </div>
      <div v-else-if="!host" class="actions">
        <button v-if="booking.status === 'PENDING' || (booking.status === 'ACCEPTED' && dateLabel(booking.checkIn) > today)"
          :disabled="busy" @click="update(booking.id, 'CANCELLED')">{{ t('取消预订') }}</button>
        <template v-if="booking.status === 'ACCEPTED' && dateLabel(booking.checkOut) <= today && 'review' in booking">
          <span v-if="booking.review" class="muted">{{ t('已评价') }}</span>
          <button v-else :disabled="busy" @click="openReview(booking.id)">{{ t('写评价') }}</button>
        </template>
      </div>
    </article>
  </div>
  <el-dialog v-if="!host" v-model="reviewOpen" :title="t('评价房源')" width="min(440px, 94vw)">
    <form class="form-stack" @submit.prevent="submitReview">
      <label>{{ t('评分') }} <el-rate v-model="review.rating" /></label>
      <label>{{ t('评价') }} <textarea v-model.trim="review.comment" rows="4" maxlength="250" required /></label>
      <p v-if="reviewError" class="error" role="alert">{{ reviewError }}</p>
      <button class="primary" :disabled="busy">{{ t('发布评价') }}</button>
    </form>
  </el-dialog>
</template>
