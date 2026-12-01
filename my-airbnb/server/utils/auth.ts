import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";

// 密码加密
export function hashPassword(rawPassword: string) {
  return bcrypt.hash(rawPassword, 10);
}

export function validPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 6 && Buffer.byteLength(value) <= 72;
}

export async function lockUser(tx: Prisma.TransactionClient, id: number) {
  const [user] = await tx.$queryRaw<{ password: string }[]>(
    Prisma.sql`SELECT password FROM User WHERE id = ${id} FOR UPDATE`,
  );
  return user;
}

// 密码校验
export function comparePassword(raw: string, hashStr: string) {
  return bcrypt.compareSync(raw, hashStr);
}

// 生成JWT
export async function createToken(userId: number, sessionKey: string) {
  const config = useRuntimeConfig();
  const secret = new TextEncoder().encode(config.JWT_SECRET as string);
  const token = await new SignJWT({ sub: String(userId), sessionKey })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(config.JWT_EXPIRE as string)
    .sign(secret);
  return token;
}

// 解析校验JWT
export async function verifyToken(token: string) {
  const config = useRuntimeConfig();
  const secret = new TextEncoder().encode(config.JWT_SECRET as string);
  const { payload } = await jwtVerify(token, secret);
  return {
    sub: Number(payload.sub) as number,
    sessionKey: payload.sessionKey as string,
  };
}

// 生成会话标识
export function genSessionKey() {
  return randomUUID();
}
