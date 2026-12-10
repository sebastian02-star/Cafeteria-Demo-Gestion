import { api } from './api';
import type {
  RolOption,
  Usuario,
  UsuarioCreateDTO,
  UsuarioEstadoDTO,
  UsuarioUpdateDTO,
} from '../types/usuario';

const USUARIOS_BASE = '/api/usuarios';

function toList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    for (const key of ['content', 'data', 'items', 'usuarios', 'roles']) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }
  return [];
}

function toItem<T>(payload: unknown): T {
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (obj.data && typeof obj.data === 'object') return obj.data as T;
  }
  return payload as T;
}

export const usuarioService = {
  listar: async (): Promise<Usuario[]> => {
    const { data } = await api.get(USUARIOS_BASE);
    return toList<Usuario>(data);
  },

  listarRoles: async (): Promise<RolOption[]> => {
    const { data } = await api.get(`${USUARIOS_BASE}/roles`);
    return toList<RolOption>(data);
  },

  crear: async (dto: UsuarioCreateDTO): Promise<Usuario> => {
    const { data } = await api.post(USUARIOS_BASE, dto);
    return toItem<Usuario>(data);
  },

  actualizar: async (id: number, dto: UsuarioUpdateDTO): Promise<Usuario> => {
    const { data } = await api.put(`${USUARIOS_BASE}/${id}`, dto);
    return toItem<Usuario>(data);
  },

  cambiarEstado: async (id: number, dto: UsuarioEstadoDTO): Promise<Usuario> => {
    const { data } = await api.patch(`${USUARIOS_BASE}/${id}/estado`, dto);
    return toItem<Usuario>(data);
  },
};