<script setup lang="ts">
const { t, setLocale, localizedError } = useLocale();
const store = useUserStore();
const token = ref("");
const ready = ref(false);
const complete = ref(false);
const busy = ref(false);
const error = ref("");
const form = reactive({ password: "", confirmation: "" });

useHead({ meta: [{ name: "referrer", content: "no-referrer" }] });

onMounted(() => {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const language = params.get("lang");
  if (language === "en" || language === "zh") setLocale(language);
  const value = params.get("token") ?? "";
  if (/^[A-Za-z0-9_-]{43}$/.test(value)) token.value = value;
  if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  ready.value = true;
});

async function reset() {
  error.value = "";
  if (form.password !== form.confirmation) {
    error.value = t("两次输入的密码不一致");
    return;
  }
  busy.value = true;
  try {
    await $fetch("/api/auth/reset-password", { method: "POST", body: { token: token.value, password: form.password } });
    token.value = "";
    form.password = "";
    form.confirmation = "";
    store.setUser(null);
    complete.value = true;
  } catch (failure) {
    error.value = localizedError(failure);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <main class="page auth-page">
    <section class="panel">
      <h1>{{ t('重置密码') }}</h1>
      <template v-if="complete">
        <p class="notice" role="status">{{ t('密码已重置，请使用新密码登录。') }}</p>
        <NuxtLink class="primary button" :to="{ path: '/', query: { login: '1' } }">{{ t('返回登录') }}</NuxtLink>
      </template>
      <form v-else-if="token" class="form-stack" @submit.prevent="reset">
        <label>{{ t('新密码') }} <input v-model="form.password" type="password" autocomplete="new-password" minlength="6" maxlength="72" required></label>
        <label>{{ t('确认新密码') }} <input v-model="form.confirmation" type="password" autocomplete="new-password" required></label>
        <p class="muted">{{ t('密码至少 6 个字符，最多 72 字节') }}</p>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="primary" :disabled="busy">{{ t('重置密码') }}</button>
      </form>
      <template v-else-if="ready">
        <p class="error" role="alert">{{ t('重置链接无效或已过期，请重新申请') }}</p>
        <NuxtLink class="button" :to="{ path: '/', query: { login: '1' } }">{{ t('返回登录') }}</NuxtLink>
      </template>
    </section>
  </main>
</template>
