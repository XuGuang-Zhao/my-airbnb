<script setup lang="ts">
const { t, localizedError } = useLocale();
interface ListingForm {
  title: string;
  address: string;
  description: string;
  propertyType: string;
  nightlyRate: string | number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  amenities: string;
  images: string[];
  availability: { start: string; end: string }[];
  published: boolean;
}

const props = defineProps<{ listingId?: number; initial?: ListingForm }>();
const form = reactive<ListingForm>(props.initial ? {
  ...props.initial, images: [...props.initial.images],
  availability: props.initial.availability.map((slot) => ({ ...slot })),
} : {
  title: "", address: "", description: "", propertyType: "", nightlyRate: "",
  bedrooms: 1, beds: 1, bathrooms: 1, amenities: "", images: [], availability: [], published: false,
});
const imageUrl = ref("");
const busy = ref(false);
const error = ref("");

function addImage() {
  if (!imageUrl.value.trim() || form.images.length >= 8) return;
  form.images.push(imageUrl.value.trim());
  imageUrl.value = "";
}

async function addFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = "";
  error.value = "";
  if (files.length + form.images.length > 8 || files.some((file) =>
    file.size > 2 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type),
  )) {
    error.value = t("最多 8 张图片，每张不超过 2 MB，仅支持 JPEG、PNG、WebP、GIF");
    return;
  }
  busy.value = true;
  try {
    const urls = await Promise.all(files.map((file) => new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    })));
    form.images.push(...urls);
  } catch {
    error.value = t("无法读取图片");
  } finally {
    busy.value = false;
  }
}

async function save() {
  busy.value = true;
  error.value = "";
  try {
    const body = { ...form, amenities: form.amenities.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean) };
    if (props.listingId) await $fetch("/api/host/listings/" + props.listingId, { method: "PUT", body });
    else await $fetch("/api/host/listings", { method: "POST", body });
    await navigateTo("/host");
  } catch (failure) {
    error.value = localizedError(failure);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <form class="panel form-stack" @submit.prevent="save">
    <div class="form-row">
      <label>{{ t('标题') }} <input v-model.trim="form.title" maxlength="191" required></label>
      <label>{{ t('地址') }} <input v-model.trim="form.address" maxlength="191" required></label>
    </div>
    <label>{{ t('房源描述') }} <textarea v-model.trim="form.description" rows="3" maxlength="4000" /></label>
    <div class="form-row">
      <label>{{ t('房型') }} <input v-model.trim="form.propertyType" maxlength="191" :placeholder="t('如公寓或民宿')" required></label>
      <label>{{ t('每晚价格（元）') }} <input v-model="form.nightlyRate" type="number" min=".01" max="9999999999.99" step=".01" required></label>
    </div>
    <div class="form-row">
      <label>{{ t('卧室') }} <input v-model.number="form.bedrooms" type="number" min="0" max="999" required></label>
      <label>{{ t('床位') }} <input v-model.number="form.beds" type="number" min="0" max="999" required></label>
      <label>{{ t('浴室') }} <input v-model.number="form.bathrooms" type="number" min="0" max="999" required></label>
    </div>
    <label>{{ t('设施') }} <input v-model="form.amenities" :placeholder="t('用逗号分隔，如 Wi-Fi，空调，厨房')"></label>
    <div class="form-stack">
      <h3>{{ t('房源照片') }}</h3>
      <div class="form-row image-tools">
        <label>{{ t('本地照片') }} <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple :disabled="busy" @change="addFiles"></label>
        <label>{{ t('图片地址') }} <input v-model="imageUrl" type="url" placeholder="https://" @keydown.enter.prevent="addImage"></label>
        <button type="button" :disabled="busy || form.images.length >= 8" @click="addImage">{{ t('添加图片地址') }}</button>
      </div>
      <div v-if="form.images.length" class="editor-photos">
        <div v-for="(url, index) in form.images" :key="index">
          <img :src="url" :alt="t('房源照片 {number}', { number: index + 1 })">
          <button type="button" @click="form.images.splice(index, 1)">{{ t('移除') }}</button>
        </div>
      </div>
    </div>
    <div class="form-stack">
      <h3>{{ t('可订时段') }}</h3>
      <div v-for="(slot, index) in form.availability" :key="index" class="form-row image-tools">
        <label>{{ t('最早入住') }} <input v-model="slot.start" type="date" required></label>
        <label>{{ t('最晚退房') }} <input v-model="slot.end" type="date" :min="slot.start" required></label>
        <button type="button" @click="form.availability.splice(index, 1)">{{ t('移除') }}</button>
      </div>
      <div><button type="button" :disabled="form.availability.length >= 30"
        @click="form.availability.push({ start: '', end: '' })">{{ t('添加时段') }}</button></div>
    </div>
    <label class="inline"><input v-model="form.published" type="checkbox"> {{ t('保存并发布') }}</label>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="actions">
      <button class="primary" :disabled="busy">{{ t('保存房源') }}</button>
      <NuxtLink to="/host" class="button">{{ t('返回') }}</NuxtLink>
    </div>
  </form>
</template>
