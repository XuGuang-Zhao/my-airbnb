<script setup lang="ts">
const { t } = useLocale();
definePageMeta({ middleware: "auth" });
</script>

<template>
  <main class="page">
    <h1>{{ t('我的预订') }}</h1>
    <BookingList />
  </main>
</template>
