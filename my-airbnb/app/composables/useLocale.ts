import english from "~/i18n/en";

export type Locale = "zh" | "en";
type Message = keyof typeof english;
type Parameters = Record<string, string | number>;

export function useLocale() {
  const preference = useCookie<Locale | null>("stay_locale", { default: () => null, sameSite: "lax", maxAge: 365 * 86400 });
  const accepted = useRequestHeaders(["accept-language"])["accept-language"];
  const locale = useState<Locale>("stay-locale", () =>
    preference.value === "en" || (preference.value !== "zh" && /^en\b/i.test(accepted ?? "")) ? "en" : "zh",
  );

  function setLocale(value: Locale) {
    locale.value = value;
    preference.value = value;
  }

  function t(source: Message, params?: Parameters) {
    const count = params?.count ?? params?.nights;
    const text = locale.value === "en" ? english[source].replaceAll("(s)", count === 1 ? "" : "s") : source;
    return params ? text.replace(/\{(\w+)\}/g, (key, name: string) => String(params[name] ?? key)) : text;
  }

  function translateMessage(message: string, fallback: Message = "操作失败，请稍后重试") {
    if (Object.hasOwn(english, message)) return t(message as Message);
    const fieldError = /^(.*?)((?:格式不正确)|(?:长度不符合要求))$/.exec(message);
    if (fieldError && Object.hasOwn(english, fieldError[1]!)) {
      const field = t(fieldError[1] as Message);
      return t(fieldError[2] === "格式不正确" ? "{field}格式不正确" : "{field}长度不符合要求", { field });
    }
    return t(fallback);
  }

  function localizedError(error: unknown, fallback?: Message) {
    const failure = error as { data?: { message?: string; statusMessage?: string }; statusMessage?: string } | null;
    return translateMessage(failure?.data?.message || failure?.data?.statusMessage || failure?.statusMessage || "", fallback);
  }

  function currency(value: string | number) {
    return new Intl.NumberFormat(locale.value === "en" ? "en" : "zh-CN", {
      style: "currency", currency: "CNY",
    }).format(Number(value));
  }

  return { locale, setLocale, t, translateMessage, localizedError, currency };
}
