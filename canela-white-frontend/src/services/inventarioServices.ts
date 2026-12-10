import { api } from './api';
import type {
  InventarioCreateDTO,
  InventarioItem,
  InventarioUpdateDTO,
} from '../types/inventario';

const BASE_URL = '/api/inventario';
const CATEGORIAS_INVENTARIO_URL = '/api/categorias-inventario';
const MOVIMIENTOS_URL = '/api/inventario/movimientos';

export interface CategoriaDTO {
  id: number;
  nombre: string;
  descripcion?: string | null;
  activo?: boolean;
}

export interface MovimientoInventarioDTO {
  id: number;
  inventarioId: number;
  codigoItem: string;
  nombreItem: string;
  categoriaId?: number;
  categoriaNombre: string;
  tipo: 'INGRESO' | 'EGRESO';
  cantidad: number;
  costoUnitario: number | null;
  stockAnterior: number;
  stockResultante: number;
  motivo: string | null;
  usuarioId?: number | null;
  fechaCreacion: string;
}

export interface RegistrarIngresoDTO {
  inventarioId: number;
  cantidad: number;
  costoUnitario: number;
  motivo?: string;
}

export interface RegistrarEgresoDTO {
  inventarioId: number;
  cantidad: number;
  motivo?: string;
}

export const inventarioService = {
  async listar(incluirInactivos = false): Promise<InventarioItem[]> {
    const { data } = await api.get<InventarioItem[]>(BASE_URL, {
      params: { incluirInactivos },
    });
    return data;
  },

  async obtener(id: number | string): Promise<InventarioItem> {
    const { data } = await api.get<InventarioItem>(`${BASE_URL}/${id}`);
    return data;
  },

  async crear(payload: InventarioCreateDTO): Promise<InventarioItem> {
    const { data } = await api.post<InventarioItem>(BASE_URL, payload);
    return data;
  },

  async actualizar(
    id: number | string,
    payload: InventarioUpdateDTO
  ): Promise<InventarioItem> {
    const { data } = await api.put<InventarioItem>(`${BASE_URL}/${id}`, payload);
    return data;
  },

  async cambiarEstado(
    id: number | string,
    activo: boolean
  ): Promise<InventarioItem> {
    const { data } = await api.patch<InventarioItem>(`${BASE_URL}/${id}/estado`, {
      activo,
    });
    return data;
  },

  async listarCategorias(): Promise<CategoriaDTO[]> {
    const { data } = await api.get<CategoriaDTO[]>(CATEGORIAS_INVENTARIO_URL);
    return data;
  },

  async crearCategoria(payload: {
    nombre: string;
    descripcion?: string;
  }): Promise<CategoriaDTO> {
    const { data } = await api.post<CategoriaDTO>(
      CATEGORIAS_INVENTARIO_URL,
      payload
    );
    return data;
  },

  async actualizarCategoria(
    id: number,
    payload: { nombre: string; descripcion?: string }
  ): Promise<CategoriaDTO> {
    const { data } = await api.put<CategoriaDTO>(
      `${CATEGORIAS_INVENTARIO_URL}/${id}`,
      payload
    );
    return data;
  },

  async listarMovimientos(
    tipo?: 'INGRESO' | 'EGRESO'
  ): Promise<MovimientoInventarioDTO[]> {
    const { data } = await api.get<MovimientoInventarioDTO[]>(MOVIMIENTOS_URL, {
      params: tipo ? { tipo } : undefined,
    });
    return data;
  },

  async registrarIngreso(
    payload: RegistrarIngresoDTO
  ): Promise<MovimientoInventarioDTO> {
    const { data } = await api.post<MovimientoInventarioDTO>(
      `${BASE_URL}/ingresos`,
      payload
    );
    return data;
  },

  async registrarEgreso(
    payload: RegistrarEgresoDTO
  ): Promise<MovimientoInventarioDTO> {
    const { data } = await api.post<MovimientoInventarioDTO>(
      `${BASE_URL}/egresos`,
      payload
    );
    return data;
  },
};