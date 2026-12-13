import type {
  AuthResultDTO,
  LoginUserDTO,
  RegisterResultDTO,
  RegisterUserDTO,
  ResendOtpDTO,
  TokenPairDTO,
  UserResponseDTO,
  VerifyOtpDTO,
} from "../dtos/auth.dto";

export interface IRegisterUserUseCase {
  execute(dto: RegisterUserDTO): Promise<RegisterResultDTO>;
}

export interface IVerifyOtpUseCase {
  execute(dto: VerifyOtpDTO): Promise<AuthResultDTO>;
}

export interface IResendOtpUseCase {
  execute(dto: ResendOtpDTO): Promise<void>;
}

export interface ILoginUserUseCase {
  execute(dto: LoginUserDTO): Promise<AuthResultDTO>;
}

export interface IGetCurrentUserUseCase {
  execute(userId: string): Promise<UserResponseDTO>;
}

export interface IRefreshTokenUseCase {
  execute(refreshToken: string): Promise<TokenPairDTO>;
}

export interface ILogoutUserUseCase {
  execute(refreshToken?: string): Promise<void>;
}
