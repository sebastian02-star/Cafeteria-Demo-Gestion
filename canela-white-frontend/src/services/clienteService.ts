import { api } from './api';

export type TipoCliente = 'PERSONA_NATURAL' | 'CORPORATIVO';
export type TipoDocumento = 'DNI' | 'RUC' | 'CE' | 'PASAPORTE';
export type TipoDocumentoCliente = TipoDocumento;

export interface ClienteDTO {
  id: number;
  tipoCliente: TipoCliente;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string | null;
  apellidos: string | null;
  razonSocial: string | null;
  nombreCompletoORazonSocial: string;
  direccion: string | null;
  telefono: string | null;
  correo: string | null;
  activo: boolean;
  fechaCreacion: string;
  fechaActualizacion: string;
}

export interface ClientePayload {
  tipoCliente: TipoCliente;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres?: string | null;
  apellidos?: string | null;
  razonSocial?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  correo?: string | null;
  activo?: boolean;
}

export interface ListarClientesParams {
  tipoCliente?: TipoCliente;
  buscar?: string;
  incluirInactivos?: boolean;
}

const CLIENTES_URL = '/api/clientes';

export const clienteService = {
  async listar(params?: ListarClientesParams): Promise<ClienteDTO[]> {
    const { data } = await api.get<ClienteDTO[]>(CLIENTES_URL, {
      params: {
        tipoCliente: params?.tipoCliente || undefined,
        buscar: params?.buscar?.trim() || undefined,
        incluirInactivos: params?.incluirInactivos ?? false,
      },
    });
    return data;
  },

  async buscarPorDocumento(numeroDocumento: string): Promise<ClienteDTO> {
    const docLimpio = numeroDocumento.trim();
    const { data } = await api.get<ClienteDTO>(
      `${CLIENTES_URL}/documento/${encodeURIComponent(docLimpio)}`
    );
    return data;
  },

  async obtenerPorId(id: number): Promise<ClienteDTO> {
    const { data } = await api.get<ClienteDTO>(`${CLIENTES_URL}/${id}`);
    return data;
  },

  async crear(payload: ClientePayload): Promise<ClienteDTO> {
    const { data } = await api.post<ClienteDTO>(CLIENTES_URL, payload);
    return data;
  },

  async actualizar(id: number, payload: ClientePayload): Promise<ClienteDTO> {
    const { data } = await api.put<ClienteDTO>(`${CLIENTES_URL}/${id}`, payload);
    return data;
  },

  async cambiarEstado(id: number, activo: boolean): Promise<ClienteDTO> {
    const { data } = await api.patch<ClienteDTO>(`${CLIENTES_URL}/${id}/estado`, {
      activo,
    });
    return data;
  },
};