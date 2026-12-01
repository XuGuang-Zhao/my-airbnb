export default defineNuxtRouteMiddleware(async (to) => {
  const store = useUserStore();
  if (store.isLogin) return;
  const response = await useRequestFetch()("/api/auth/me");
  if (response.data) {
    store.setUser(response.data);
    return;
  }
  return navigateTo({ path: "/", query: { login: "1", next: to.fullPath } });
});
