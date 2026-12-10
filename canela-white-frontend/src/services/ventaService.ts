import { api } from './api';
import type {
  AnularVentaDTO,
  Venta,
  VentaCreateDTO,
} from '../types/venta';

const VENTAS_BASE = '/api/ventas';

function toList<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    for (const key of ['content', 'data', 'items', 'ventas']) {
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

export const ventaService = {
  listarRecientes: async (limite = 30): Promise<Venta[]> => {
    const { data } = await api.get(VENTAS_BASE, { params: { limite } });
    return toList<Venta>(data);
  },

  obtener: async (id: number): Promise<Venta> => {
    const { data } = await api.get(`${VENTAS_BASE}/${id}`);
    return toItem<Venta>(data);
  },

  registrar: async (dto: VentaCreateDTO): Promise<Venta> => {
    const { data } = await api.post(VENTAS_BASE, dto);
    return toItem<Venta>(data);
  },

  anular: async (id: number, dto: AnularVentaDTO): Promise<Venta> => {
    const { data } = await api.patch(`${VENTAS_BASE}/${id}/anular`, dto);
    return toItem<Venta>(data);
  },
};