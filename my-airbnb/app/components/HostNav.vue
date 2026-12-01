<script setup lang="ts">
const { t } = useLocale();
</script>

<template>
  <nav class="actions host-nav" :aria-label="t('房东中心')">
    <NuxtLink class="button" to="/host">{{ t('我的房源') }}</NuxtLink>
    <NuxtLink class="button" to="/host/bookings">{{ t('预订审批') }}</NuxtLink>
    <NuxtLink class="button" to="/host/revenue">{{ t('收入图') }}</NuxtLink>
    <NuxtLink class="button" to="/host/import">{{ t('批量导入') }}</NuxtLink>
  </nav>
</template>
