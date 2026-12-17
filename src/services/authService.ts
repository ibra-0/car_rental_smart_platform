import type { PageResult, Role, User } from "../types";
import { apiRequest } from "./api";
import { mapPage, mapUser, type PageDto, type UserDto } from "./mappers";

interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export const authService = {
  async register(name: string, email: string, password: string): Promise<User> {
    const dto = await apiRequest<UserDto>("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        password,
      }),
    });
    return mapUser(dto);
  },

  async login(email: string, password: string): Promise<string> {
    const data = await apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      credentials: "include",
      body: JSON.stringify({ email: email.trim(), password }),
    });
    return data.access_token;
  },

  async restore(signal: AbortSignal): Promise<string | null> {
    const data = await apiRequest<LoginResponse | null>("/auth/session", {
      credentials: "include",
      signal,
    });
    return data?.access_token ?? null;
  },

  logout(): Promise<void> {
    return apiRequest<void>("/auth/session", {
      method: "DELETE",
      credentials: "include",
    });
  },

  async me(): Promise<User> {
    return mapUser(await apiRequest<UserDto>("/auth/me"));
  },

  async updateProfile(name: string, phone: string): Promise<User> {
    return mapUser(
      await apiRequest<UserDto>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim() || null,
        }),
      }),
    );
  },

  async adminListUsers(limit = 50, offset = 0): Promise<PageResult<User>> {
    const query = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    const dto = await apiRequest<PageDto<UserDto>>(`/admin/users?${query}`);
    return mapPage(dto, mapUser);
  },

  async adminUpdateRole(userId: number, role: Role): Promise<User> {
    return mapUser(
      await apiRequest<UserDto>(`/admin/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role }),
      }),
    );
  },
};
