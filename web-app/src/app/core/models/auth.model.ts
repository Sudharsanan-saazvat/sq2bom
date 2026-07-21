export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  username: string;
  role: string;
  fullName: string;
}

export interface AuthUser {
  username: string;
  role: string;
  fullName: string;
  initials: string;
}