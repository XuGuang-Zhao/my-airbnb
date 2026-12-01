export default defineNuxtConfig({
  compatibilityDate: "2026-07-22",
  css: ["~/assets/css/main.css"],
  modules: ["@element-plus/nuxt", "@pinia/nuxt"],
  devtools: { enabled: false },
  app: {
    head: {
      title: "Airbnb",
      link: [{ rel: "icon", type: "image", href: "/icon.png" }],
    },
  },
  vite: {
    optimizeDeps: {
      include: ["dayjs"],
    },
  },
  runtimeConfig: {
    passwordResetOrigin: "",
    passwordResetSmtp: "",
    passwordResetFrom: "",
    passwordResetOutbox: "",
    public: {
      apiBase: "/api",
    },
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_EXPIRE: process.env.JWT_EXPIRE,
    SESSION_MAX_DAYS: process.env.SESSION_MAX_DAYS,
  },
});
