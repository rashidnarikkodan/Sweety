export interface RegisterUserDTO {
  name: string;
  email: string;
  password: string;
}

export interface LoginUserDTO {
  email: string;
  password: string;
}

export interface UserResponseDTO {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TokenPairDTO {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResultDTO extends TokenPairDTO {
  user: UserResponseDTO;
}
