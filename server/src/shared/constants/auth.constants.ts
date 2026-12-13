export const ACCESS_COOKIE_NAME = "accessToken";
export const AUTH_COOKIE_NAME = ACCESS_COOKIE_NAME;
export const ACCESS_COOKIE_MAX_AGE_MS = 15 * 60 * 1000; // 15 minutes
export const AUTH_COOKIE_MAX_AGE_MS = ACCESS_COOKIE_MAX_AGE_MS;

export const REFRESH_COOKIE_NAME = "refreshToken";
export const REFRESH_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const REFRESH_COOKIE_PATH = "/api/auth";

export const OTP_LENGTH = 6;
export const MAX_OTP_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
