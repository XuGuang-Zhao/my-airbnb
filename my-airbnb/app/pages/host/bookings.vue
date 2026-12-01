<script setup lang="ts">
const { t } = useLocale();
definePageMeta({ middleware: "auth" });
</script>

<template>
  <main class="page">
    <h1>{{ t('预订审批') }}</h1>
    <HostNav />
    <BookingList host />
  </main>
</template>
