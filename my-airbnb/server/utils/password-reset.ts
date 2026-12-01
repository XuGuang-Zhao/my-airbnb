import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import nodemailer from "nodemailer";

export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function resetMailer() {
  const config = useRuntimeConfig();
  const smtp = config.passwordResetSmtp;
  const outbox = import.meta.dev && !smtp ? config.passwordResetOutbox || ".data/password-reset" : "";
  const from = config.passwordResetFrom;
  const origin = config.passwordResetOrigin || (import.meta.dev ? "http://localhost:3000" : "");
  if (!origin || (!outbox && (!smtp || !from))) {
    throw createError({ statusCode: 503, message: "密码重置服务暂不可用" });
  }
  const base = new URL(origin);
  if (base.protocol !== "https:" && !(base.protocol === "http:" && ["localhost", "127.0.0.1"].includes(base.hostname))) {
    throw createError({ statusCode: 503, message: "密码重置服务暂不可用" });
  }
  const transport = outbox ? null : nodemailer.createTransport(smtp);
  return async (email: string, token: string, english: boolean) => {
    const link = new URL("/reset-password", base);
    link.hash = new URLSearchParams({ token, lang: english ? "en" : "zh" }).toString();
    const subject = english ? "Reset your Stay password" : "重置你的栖居密码";
    const text = english
      ? `Open this link within 30 minutes to reset your password:\n\n${link.href}\n\nIf you didn't make this request, you can ignore this email.`
      : `请在 30 分钟内打开以下链接重置密码。\n\n${link.href}\n\n如果这不是你的操作，可以忽略此邮件。`;
    if (outbox) {
      await mkdir(outbox, { recursive: true, mode: 0o700 });
      await writeFile(join(outbox, hashResetToken(token) + ".txt"),
        `To: ${email}\nSubject: ${subject}\n\n${text}\n`, { flag: "wx", mode: 0o600 });
      return;
    }
    await transport!.sendMail({ from, to: email, subject, text });
  };
}
