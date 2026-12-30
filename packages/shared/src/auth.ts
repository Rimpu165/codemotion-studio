import type { User } from "./domain";

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateProfileRequest {
  name: string;
}

export interface AuthSessionResponse {
  user: User;
  expiresAt: string;
}
