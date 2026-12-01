<script setup lang="ts">
import en from "element-plus/es/locale/lang/en";
import zh from "element-plus/es/locale/lang/zh-cn";

const { locale, t } = useLocale();
useHead(() => ({ htmlAttrs: { lang: locale.value === "en" ? "en" : "zh-CN" }, title: t("栖居") }));

const userStore = useUserStore();
const requestFetch = useRequestFetch();
const { data } = await useAsyncData("current-user", () => requestFetch("/api/auth/me"));
userStore.setUser(data.value?.data ?? null);
</script>

<template>
  <el-config-provider :locale="locale === 'en' ? en : zh">
    <Header />
    <NuxtPage />
  </el-config-provider>
</template>
