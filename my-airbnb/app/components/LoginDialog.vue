<script setup lang="ts">
import { ElMessage } from "element-plus";
const { locale, t, localizedError, translateMessage } = useLocale();

const open = defineModel<boolean>({ required: true });
const props = defineProps<{ register?: boolean }>();
const emit = defineEmits<{ authenticated: [] }>();
const userStore = useUserStore();
const mode = ref<"login" | "register" | "forgot">("login");
const registering = computed(() => mode.value === "register");
const forgot = computed(() => mode.value === "forgot");
const emailSent = ref(false);
const busy = ref(false);
const error = ref("");
const form = reactive({ name: "", email: "", password: "" });

watch(open, (visible) => {
  if (visible) {
    changeMode(props.register ? "register" : "login");
    error.value = "";
    form.password = "";
  }
});

function changeMode(value: typeof mode.value) {
  mode.value = value;
  error.value = "";
  emailSent.value = false;
  form.password = "";
}

async function submit() {
  busy.value = true;
  error.value = "";
  const credentials = { email: form.email, password: form.password };
  try {
    if (forgot.value) {
      await $fetch("/api/auth/forgot-password", { method: "POST", body: { email: form.email, locale: locale.value } });
      emailSent.value = true;
      return;
    }
    if (registering.value) {
      const result = await $fetch("/api/auth/register", { method: "POST", body: { ...credentials, name: form.name } });
      if (result.code !== 200) {
        error.value = translateMessage(result.message);
        return;
      }
      mode.value = "login";
    }
    const result = await $fetch("/api/auth/login", { method: "POST", body: credentials });
    if (result.code !== 200 || !result.data) {
      error.value = translateMessage(result.message);
      return;
    }
    userStore.setUser(result.data);
    form.password = "";
    open.value = false;
    ElMessage.success(t("登录成功"));
    emit("authenticated");
  } catch (failure) {
    error.value = localizedError(failure);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <el-dialog v-model="open" class="stay-dialog" :title="t(forgot ? '重置密码' : registering ? '创建账号' : '登录')" width="min(440px, 94vw)">
    <form class="form-stack" @submit.prevent="submit">
      <p v-if="forgot && !emailSent" class="muted">{{ t('输入账号邮箱，我们会发送密码重置链接。') }}</p>
      <label v-if="registering">{{ t('姓名') }} <input v-model="form.name" autocomplete="name" maxlength="191"></label>
      <label v-if="!emailSent">{{ t('邮箱') }} <input v-model.trim="form.email" type="email" autocomplete="email" maxlength="191" required></label>
      <label v-if="!forgot">{{ t('密码') }} <input v-model="form.password" type="password"
        :autocomplete="registering ? 'new-password' : 'current-password'" required></label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="emailSent" class="notice" role="status">{{ t('如果该邮箱已注册，重置链接将发送到该邮箱。') }}</p>
      <button v-if="!emailSent" class="primary" :disabled="busy">
        {{ t(forgot ? '发送重置链接' : registering ? '注册并登录' : '登录') }}
      </button>
      <button v-if="!registering && !forgot" type="button" class="quiet" :disabled="busy" @click="changeMode('forgot')">
        {{ t('忘记密码？') }}
      </button>
      <button type="button" class="quiet" :disabled="busy" @click="changeMode(registering || forgot ? 'login' : 'register')">
        {{ t(forgot ? '返回登录' : registering ? '已有账号？登录' : '还没有账号？注册') }}
      </button>
    </form>
  </el-dialog>
</template>
