import api, { saveAuthTokens, clearAuthTokens } from '@/api/client';
import type { ApiUser, UserLocation } from '@/api/types';

export type CheckEmailResponse = {
  success: boolean;
  exists: boolean;
  mode: 'login' | 'register';
};

export type OtpRequestPayload = {
  email: string;
  purpose: 'login' | 'register';
  name?: string;
  mobile?: string;
  location?: UserLocation;
};

export type AuthSuccessResponse = {
  success: boolean;
  message?: string;
  token: string;
  refreshToken: string;
  user: ApiUser;
};

export async function checkEmail(email: string) {
  const { data } = await api.get<CheckEmailResponse>('/auth/check-email', {
    params: { email },
  });
  return data;
}

export async function requestOtp(payload: OtpRequestPayload) {
  const { data } = await api.post<{
    success: boolean;
    purpose: string;
    message: string;
    otp?: string;
  }>('/auth/otp/request', payload);
  return data;
}

export async function verifyOtp(email: string, code: string) {
  const { data } = await api.post<AuthSuccessResponse>('/auth/otp/verify', {
    email,
    code,
  });
  if (data.success && data.token && data.refreshToken) {
    await saveAuthTokens(data.token, data.refreshToken);
  }
  return data;
}

export async function getMe() {
  const { data } = await api.get<{ success: boolean; user: ApiUser }>('/auth/me');
  return data;
}

export async function logoutApi() {
  try {
    await api.post('/auth/logout');
  } finally {
    await clearAuthTokens();
  }
}

export async function googleLogin(email: string, name: string) {
  const { data } = await api.post<AuthSuccessResponse>('/auth/google-login', {
    email,
    name,
  });
  if (data.success && data.token && data.refreshToken) {
    await saveAuthTokens(data.token, data.refreshToken);
  }
  return data;
}
