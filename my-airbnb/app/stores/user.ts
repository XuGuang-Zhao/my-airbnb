import { defineStore } from "pinia";

interface User {
  id: number;
  email: string;
  name: string | null;
  avatar: string | null;
}

export const useUserStore = defineStore("user", () => {
  const user = ref<User | null>(null);
  const isLogin = computed(() => Boolean(user.value));

  function setUser(payload: User | null) {
    user.value = payload;
  }

  return { user, isLogin, setUser };
});
