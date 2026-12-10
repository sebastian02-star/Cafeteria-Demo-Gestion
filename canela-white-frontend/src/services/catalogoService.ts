import { api } from './api';
import type {
  Categoria,
  CategoriaCreateDTO,
  Producto,
  ProductoCreateDTO,
  ProductoUpdateDTO,
} from '../types/catalogo';

const CATALOGO_BASE = '/api/catalogo';

function toList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    for (const key of ['content', 'data', 'items', 'categorias', 'productos']) {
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

export const catalogoService = {
  listarCategorias: async (): Promise<Categoria[]> => {
    const { data } = await api.get(`${CATALOGO_BASE}/categorias`);
    return toList<Categoria>(data);
  },

  crearCategoria: async (dto: CategoriaCreateDTO): Promise<Categoria> => {
    const { data } = await api.post(`${CATALOGO_BASE}/categorias`, dto);
    return toItem<Categoria>(data);
  },

  listarProductos: async (soloActivos = false): Promise<Producto[]> => {
    const { data } = await api.get(`${CATALOGO_BASE}/productos`, {
      params: { soloActivos },
    });
    return toList<Producto>(data);
  },

  obtenerProducto: async (id: number | string): Promise<Producto> => {
    const { data } = await api.get(`${CATALOGO_BASE}/productos/${id}`);
    return toItem<Producto>(data);
  },

  crearProducto: async (dto: ProductoCreateDTO): Promise<Producto> => {
    const { data } = await api.post(`${CATALOGO_BASE}/productos`, dto);
    return toItem<Producto>(data);
  },

  actualizarProducto: async (
    id: number | string,
    dto: ProductoUpdateDTO
  ): Promise<Producto> => {
    const { data } = await api.put(`${CATALOGO_BASE}/productos/${id}`, dto);
    return toItem<Producto>(data);
  },
};