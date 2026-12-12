import { apiClient } from "./client";

export interface ResetPasswordRequest {
  accessToken: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export const userApi = {
  forgotPassword: async (email: string) => {
    const response = await apiClient.post("/user/forgot-password", { email });
    return response.data;
  },

  resetPassword: async (request: ResetPasswordRequest) => {
    const response = await apiClient.post("/user/reset-password", request);
    return response.data;
  },

  changePassword: async (request: ChangePasswordRequest) => {
    const response = await apiClient.post("/user/change-password", request);
    return response.data;
  },
};
