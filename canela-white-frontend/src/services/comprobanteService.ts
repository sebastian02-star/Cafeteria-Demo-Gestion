import { api } from './api';

export type TipoComprobante = 'TICKET' | 'BOLETA' | 'FACTURA';
export type FormatoSalida = 'TICKETERA' | 'A4_PDF';
export type EstadoComprobante = 'EMITIDO' | 'ANULADO';

export interface ComprobanteItemRequest {
  detalleVentaId: number;
  cantidad: number;
}

export interface ComprobanteCreateRequest {
  ventaId: number;
  tipoComprobante: TipoComprobante;
  formatoSalida: FormatoSalida;
  clienteId?: number | null;
  tipoCliente?: 'PERSONA_NATURAL' | 'CORPORATIVO' | null;
  tipoDocumento?: 'DNI' | 'RUC' | 'CE' | 'PASAPORTE' | 'SIN_DOC' | null;
  numeroDocumento?: string | null;
  nombreRazonSocial?: string | null;
  direccion?: string | null;
  items?: ComprobanteItemRequest[];
}

export interface ComprobanteDetalleResponse {
  id: number;
  comprobanteId: number;
  detalleVentaId: number;
  productoId: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  total: number;
}

export interface ComprobanteResponse {
  id: number;
  ventaId: number;
  clienteId: number | null;
  tipoComprobante: TipoComprobante;
  formatoSalida: FormatoSalida;
  serie: string;
  correlativo: number;
  numeroComprobante: string;
  tipoCliente: 'PERSONA_NATURAL' | 'CORPORATIVO' | null;
  tipoDocumento: 'DNI' | 'RUC' | 'SIN_DOC' | null;
  numeroDocumento: string | null;
  nombreRazonSocial: string;
  direccion: string | null;
  subtotal: number;
  igv: number;
  total: number;
  estado: EstadoComprobante;
  emitidoPor: number | null;
  fechaEmision: string;
  detalles: ComprobanteDetalleResponse[];
}

export interface DetalleVentaPendienteResponse {
  detalleVentaId: number;
  ventaId: number;
  productoId: number;
  productoNombre: string;
  cantidadVendida: number;
  cantidadFacturada: number;
  cantidadDisponible: number;
  precioUnitario: number;
  nota: string | null;
}

const COMPROBANTES_URL = '/api/comprobantes';

export const comprobanteService = {
  async listarRecientes(limite = 30): Promise<ComprobanteResponse[]> {
    const { data } = await api.get<ComprobanteResponse[]>(COMPROBANTES_URL, {
      params: { limite },
    });
    return data;
  },

  async obtener(id: number): Promise<ComprobanteResponse> {
    const { data } = await api.get<ComprobanteResponse>(`${COMPROBANTES_URL}/${id}`);
    return data;
  },

  async listarPorVenta(ventaId: number): Promise<ComprobanteResponse[]> {
    const { data } = await api.get<ComprobanteResponse[]>(
      `${COMPROBANTES_URL}/venta/${ventaId}`
    );
    return data;
  },

  async listarPendientesPorVenta(ventaId: number): Promise<DetalleVentaPendienteResponse[]> {
    const { data } = await api.get<DetalleVentaPendienteResponse[]>(
      `${COMPROBANTES_URL}/venta/${ventaId}/pendientes`
    );
    return data;
  },

  async emitir(payload: ComprobanteCreateRequest): Promise<ComprobanteResponse> {
    const { data } = await api.post<ComprobanteResponse>(COMPROBANTES_URL, payload);
    return data;
  },

  async anular(id: number): Promise<ComprobanteResponse> {
    const { data } = await api.patch<ComprobanteResponse>(
      `${COMPROBANTES_URL}/${id}/anular`
    );
    return data;
  },
};