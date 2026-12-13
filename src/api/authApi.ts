import { API_ENDPOINTS } from "./endpoints";
import { callEndpoint, tokenStorage } from "./client";
import {
  authService,
  type LoginPayload,
  type ParentUser,
  type PasswordRecoverySession,
  type RegisterParentPayload,
  type RegisterParentResult,
} from "../features/auth/services/authService";

export const authApi = {
  endpoints: API_ENDPOINTS.auth,

  async login(payload: LoginPayload) {
    const user = await callEndpoint<ParentUser>(
      API_ENDPOINTS.auth.parentLogin,
      () => authService.login(payload),
      { method: "POST", body: payload, auth: false },
    );
    return user;
  },

  async registerParent(payload: RegisterParentPayload) {
    return callEndpoint<RegisterParentResult>(
      API_ENDPOINTS.auth.parentRegister,
      () => authService.registerParent(payload),
      { method: "POST", body: payload, auth: false },
    );
  },

  async logout() {
    await callEndpoint(
      API_ENDPOINTS.auth.parentLogout,
      () => authService.logout(),
      { method: "POST" },
    );
    await tokenStorage.removeToken();
  },

  async getMe() {
    return callEndpoint<ParentUser | null>(
      API_ENDPOINTS.auth.parentMe,
      () => authService.me(),
      { method: "GET" },
    );
  },

  async requestPasswordReset(email: string) {
    return callEndpoint(
      API_ENDPOINTS.auth.parentForgotPassword,
      () => authService.requestPasswordReset(email),
      { method: "POST", body: { email }, auth: false },
    );
  },

  async startPasswordRecovery(url: string) {
    return callEndpoint<ParentUser>(
      API_ENDPOINTS.auth.parentRecoverySession,
      () => authService.startPasswordRecovery(url),
      { method: "POST", body: { url }, auth: false },
    );
  },

  async me() {
    return this.getMe();
  },

  async updatePassword(password: string) {
    return callEndpoint<ParentUser>(
      API_ENDPOINTS.auth.parentResetPassword,
      () => authService.updatePassword(password),
      { method: "POST", body: { password } },
    );
  },

  onAuthStateChange(onChange: () => void) {
    return authService.onAuthStateChange(onChange);
  },
};

export type {
  LoginPayload,
  ParentUser,
  PasswordRecoverySession,
  RegisterParentPayload,
  RegisterParentResult,
};
