import { api, TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from './api';

export interface LoginPayload {
  username: string;
  password: string;
}

export interface SessionUser {
  username?: string;
  nombre?: string;
  rol?: string;
  [key: string]: unknown;
}

export interface LoginResult {
  token: string;
  user: SessionUser | null;
}

function extractToken(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const obj = data as Record<string, unknown>;
  const candidates = [
    obj.token,
    obj.accessToken,
    obj.jwt,
    (obj.data as Record<string, unknown> | undefined)?.token,
  ];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

function extractUser(data: unknown, fallbackUsername: string): SessionUser {
  if (!data || typeof data !== 'object') {
    return { username: fallbackUsername };
  }
  const obj = data as Record<string, unknown>;
  const nestedUser =
    obj.usuario && typeof obj.usuario === 'object'
      ? (obj.usuario as Record<string, unknown>)
      : obj.user && typeof obj.user === 'object'
        ? (obj.user as Record<string, unknown>)
        : null;

  const rolValue =
    (typeof obj.rol === 'string' && obj.rol) ||
    (typeof obj.role === 'string' && obj.role) ||
    (nestedUser && typeof nestedUser.rol === 'string' && nestedUser.rol) ||
    (nestedUser && typeof nestedUser.role === 'string' && nestedUser.role) ||
    undefined;

  const nombreValue =
    (typeof obj.nombre === 'string' && obj.nombre) ||
    (nestedUser && typeof nestedUser.nombre === 'string' && nestedUser.nombre) ||
    undefined;

  return {
    ...(nestedUser ?? {}),
    username:
      (typeof obj.username === 'string' && obj.username) ||
      (nestedUser && typeof nestedUser.username === 'string' && nestedUser.username) ||
      fallbackUsername,
    ...(nombreValue ? { nombre: nombreValue } : {}),
    ...(rolValue ? { rol: rolValue } : {}),
  };
}

export async function login(payload: LoginPayload): Promise<LoginResult> {
  const response = await api.post('/api/auth/login', payload);
  const rawData = response.data;
  const token = extractToken(rawData);

  if (!token) {
    throw new Error('La respuesta del servidor no incluyó un token JWT válido.');
  }

  const user = extractUser(rawData, payload.username);
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));

  return { token, user };
}

export function logout(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): SessionUser | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}