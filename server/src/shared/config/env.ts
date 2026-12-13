import dotenv from "dotenv";
import type { SignOptions } from "jsonwebtoken";

dotenv.config();

const parsePositiveInt = (
  value: string | undefined,
  fallback: number,
): number => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export const env = {
  PORT: parsePositiveInt(process.env.PORT, 5000),
  NODE_ENV: process.env.NODE_ENV ?? "development",
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  REDIS_URL: process.env.REDIS_URL ?? "redis://localhost:6379",
  JWT_SECRET: process.env.JWT_SECRET ?? "",
  JWT_ACCESS_EXPIRES_IN: (process.env.JWT_ACCESS_EXPIRES_IN ??
    process.env.JWT_EXPIRES_IN ??
    "15m") as SignOptions["expiresIn"],
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET ?? process.env.JWT_SECRET ?? "",
  JWT_REFRESH_EXPIRES_IN: (process.env.JWT_REFRESH_EXPIRES_IN ??
    "7d") as SignOptions["expiresIn"],
  CLIENT_URL: process.env.CLIENT_URL ?? "http://localhost:5173",
  APP_TIMEZONE: process.env.APP_TIMEZONE ?? "UTC",
  SMTP_HOST: process.env.SMTP_HOST ?? "",
  SMTP_PORT: parsePositiveInt(process.env.SMTP_PORT, 587),
  SMTP_SECURE: process.env.SMTP_SECURE === "true",
  SMTP_USER: process.env.SMTP_USER ?? "",
  SMTP_PASS: process.env.SMTP_PASS ?? "",
  SMTP_FROM:
    process.env.SMTP_FROM ??
    (process.env.SMTP_USER
      ? `Sweety <${process.env.SMTP_USER}>`
      : "Sweety <no-reply@sweety.local>"),
  OTP_EXPIRES_MINUTES: parsePositiveInt(process.env.OTP_EXPIRES_MINUTES, 10),
} as const;
