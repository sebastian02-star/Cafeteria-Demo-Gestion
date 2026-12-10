import { api } from './api';

export type EstadoComanda =
  | 'PENDIENTE'
  | 'EN_PREPARACION'
  | 'ENTREGADA'
  | 'CANCELADA';

export interface ComandaItemDTO {
  detalleId: number;
  productoId: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  nota: string | null;
}

export interface ComandaDTO {
  id: number;
  ventaId: number;
  nombreCliente: string | null;
  estado: EstadoComanda;
  fechaCreacion: string;
  fechaActualizacion: string;
  dineroDevuelto: boolean | null;
  detalleIncidencia: string | null;
  items: ComandaItemDTO[];
}

export interface ActualizarPedidoDTO {
  nombreCliente: string | null;
  items: {
    productoId: number;
    cantidad: number;
    nota?: string | null;
  }[];
}

export interface CambiarEstadoComandaDTO {
  estado: EstadoComanda;
  dineroDevuelto?: boolean;
  detalleIncidencia?: string;
}

export const comandaService = {
  async listar(todas = false): Promise<ComandaDTO[]> {
    const res = await api.get('/api/comandas', { params: { todas } });
    return Array.isArray(res.data) ? res.data : [];
  },

  async actualizarPedido(id: number, payload: ActualizarPedidoDTO): Promise<ComandaDTO> {
    const res = await api.put(`/api/comandas/${id}/pedido`, payload);
    return res.data;
  },

  async actualizarEstado(id: number, payload: CambiarEstadoComandaDTO): Promise<ComandaDTO> {
    const res = await api.patch(`/api/comandas/${id}/estado`, payload);
    return res.data;
  },
};