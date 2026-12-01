<script setup lang="ts">
import { ElMessage } from "element-plus";
const { t, localizedError, locale, setLocale } = useLocale();

const route = useRoute();
const store = useUserStore();
const dialogVisible = ref(false);
const register = ref(false);
const loggingOut = ref(false);

function openDialog(createAccount = false) {
  register.value = createAccount;
  dialogVisible.value = true;
}

function openFromRoute() {
  if (route.query.login === "1" && !store.isLogin) openDialog();
}

onMounted(openFromRoute);
watch(() => route.fullPath, openFromRoute);

async function authenticated() {
  const next = route.query.next;
  if (typeof next === "string" && /^\/(host(?:\/|$)|trips(?:\?|$))/.test(next) && !next.includes("\\")) {
    await navigateTo(next, { replace: true });
  } else if (route.query.login === "1") {
    const query = { ...route.query };
    delete query.login;
    delete query.next;
    await navigateTo({ path: route.path, query }, { replace: true });
  }
}

async function logout() {
  loggingOut.value = true;
  try {
    await $fetch("/api/auth/logout", { method: "POST" });
    store.setUser(null);
    if (route.meta.middleware) await navigateTo("/");
    else await refreshNuxtData();
  } catch (error) {
    ElMessage.error(localizedError(error, "退出失败，请重试"));
  } finally {
    loggingOut.value = false;
  }
}
</script>

<template>
  <header class="site-header">
    <div class="site-header-inner">
      <NuxtLink class="brand" to="/">
        <span class="brand-mark" aria-hidden="true"></span>{{ t('栖居') }}
      </NuxtLink>
      <nav :aria-label="t('主导航')">
        <NuxtLink to="/">{{ t('探索房源') }}</NuxtLink>
        <template v-if="store.user">
          <NuxtLink to="/trips">{{ t('我的预订') }}</NuxtLink>
          <NuxtLink to="/host">{{ t('房东中心') }}</NuxtLink>
          <span class="account-name" :title="store.user.name || store.user.email">{{ store.user.name || store.user.email }}</span>
          <button class="quiet" :disabled="loggingOut" @click="logout">{{ t('退出') }}</button>
        </template>
        <template v-else>
          <button class="quiet" @click="openDialog()">{{ t('登录') }}</button>
          <button class="primary" @click="openDialog(true)">{{ t('注册') }}</button>
        </template>
        <div class="locale-switch" role="group" :aria-label="t('界面语言')">
          <button type="button" lang="zh-CN" :aria-pressed="locale === 'zh'" @click="setLocale('zh')">中文</button>
          <button type="button" lang="en" aria-label="English" :aria-pressed="locale === 'en'" @click="setLocale('en')">EN</button>
        </div>
      </nav>
    </div>
    <LoginDialog v-model="dialogVisible" :register="register" @authenticated="authenticated" />
  </header>
</template>
