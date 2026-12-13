export interface RegisterUserDTO {
  name: string;
  email: string;
  password: string;
}

export interface LoginUserDTO {
  email: string;
  password: string;
}

export interface VerifyOtpDTO {
  email: string;
  otp: string;
}

export interface ResendOtpDTO {
  email: string;
}

export interface UserResponseDTO {
  id: string;
  name: string;
  email: string;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface RegisterResultDTO {
  user: UserResponseDTO;
  requiresVerification: boolean;
}

export interface TokenPairDTO {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResultDTO extends TokenPairDTO {
  user: UserResponseDTO;
}
