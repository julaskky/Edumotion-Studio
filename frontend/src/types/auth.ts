
export interface User {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  is_verified: boolean;
  role: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
