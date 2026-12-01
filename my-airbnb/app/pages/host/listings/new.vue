<script setup lang="ts">
const { t } = useLocale();
definePageMeta({ middleware: "auth" });
</script>

<template>
  <main class="page narrow">
    <h1>{{ t('创建房源') }}</h1>
    <ListingEditor />
  </main>
</template>
