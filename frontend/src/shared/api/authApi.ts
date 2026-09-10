import { apiClient } from './apiClient.ts';
import type { UserProfile } from '../types/index.ts';

export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role?: 'creator' | 'sponsor';
  phone?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: UserProfile;
  accessToken: string;
}

export const authApi = {
  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
    if (data.accessToken) {
      localStorage.setItem('brotar_access_token', data.accessToken);
    }
    return data;
  },

  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    if (data.accessToken) {
      localStorage.setItem('brotar_access_token', data.accessToken);
    }
    return data;
  },

  async getMe(): Promise<UserProfile> {
    const { data } = await apiClient.get<UserProfile>('/users/me');
    return data;
  },

  logout(): void {
    localStorage.removeItem('brotar_access_token');
  },
};
