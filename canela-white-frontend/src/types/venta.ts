export type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'YAPE' | 'PLIN';
export type EstadoVenta = 'PAGADA' | 'ANULADA';

export interface DetalleItemResponse {
  id: number;
  productoId: number;
  productoNombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  nota: string | null;
}

export interface PagoResponse {
  id: number;
  metodo: MetodoPago;
  montoRecibido: number;
  vuelto: number;
  fecha: string;
}

export interface Venta {
  id: number;
  fecha: string;
  usuarioId: number;
  igvPorcentaje: number;
  subtotal: number;
  igv: number;
  total: number;
  estado: EstadoVenta;
  anuladaPor: number | null;
  motivoAnulacion: string | null;
  fechaAnulacion: string | null;
  dineroDevuelto?: boolean | null;
  detalleIncidencia?: string | null;
  canceladaDesdeBarista?: boolean | null;
  detalles: DetalleItemResponse[];
  pago: PagoResponse | null;
  comandaId: number | null;
}

export interface VentaItemRequest {
  productoId: number;
  cantidad: number;
  nota?: string | null;
}

export interface VentaCreateDTO {
  nombreCliente?: string;
  metodoPago: MetodoPago;
  montoRecibido: number;
  items: VentaItemRequest[];
}

export interface AnularVentaDTO {
  motivo: string;
  dineroDevuelto: boolean;
  detalleIncidencia: string;
}