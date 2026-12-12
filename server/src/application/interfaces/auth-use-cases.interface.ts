import type {
  AuthResultDTO,
  LoginUserDTO,
  RegisterUserDTO,
  TokenPairDTO,
  UserResponseDTO,
} from "../dtos/auth.dto";

export interface IRegisterUserUseCase {
  execute(dto: RegisterUserDTO): Promise<AuthResultDTO>;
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
