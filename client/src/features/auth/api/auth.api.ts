import { httpClient } from "../../../shared/api/http-client";
import type { ApiResponse } from "../../../shared/types/api.types";
import type {
  AuthUser,
  SignInPayload,
  SignUpPayload,
} from "../types/auth.types";

interface AuthUserResponseData {
  user: AuthUser;
}

export async function signUpUser(payload: SignUpPayload): Promise<AuthUser> {
  const response = await httpClient.post<ApiResponse<AuthUserResponseData>>(
    "/auth/register",
    payload,
  );
  return response.data.data.user;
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
