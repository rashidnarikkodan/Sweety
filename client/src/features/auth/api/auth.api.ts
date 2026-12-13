import { httpClient } from "../../../shared/api/http-client";
import type { ApiResponse } from "../../../shared/types/api.types";
import type {
  AuthUser,
  ResendOtpPayload,
  SignInPayload,
  SignUpPayload,
  SignUpResponseData,
  VerifyOtpPayload,
} from "../types/auth.types";

interface AuthUserResponseData {
  user: AuthUser;
}

export async function signUpUser(
  payload: SignUpPayload,
): Promise<SignUpResponseData> {
  const response = await httpClient.post<ApiResponse<SignUpResponseData>>(
    "/auth/register",
    payload,
  );
  return response.data.data;
}

export async function verifyOtpCode(
  payload: VerifyOtpPayload,
): Promise<AuthUser> {
  const response = await httpClient.post<ApiResponse<AuthUserResponseData>>(
    "/auth/verify-otp",
    payload,
  );
  return response.data.data.user;
}

export async function resendOtpCode(payload: ResendOtpPayload): Promise<void> {
  await httpClient.post("/auth/resend-otp", payload);
}

export async function signInUser(payload: SignInPayload): Promise<AuthUser> {
  const response = await httpClient.post<ApiResponse<AuthUserResponseData>>(
    "/auth/login",
    payload,
  );
  return response.data.data.user;
}

export async function signOutUser(): Promise<void> {
  await httpClient.post("/auth/logout");
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response =
    await httpClient.get<ApiResponse<AuthUserResponseData>>("/auth/me");
  return response.data.data.user;
}
