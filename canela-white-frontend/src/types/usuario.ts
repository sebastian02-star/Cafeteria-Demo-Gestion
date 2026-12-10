export interface RolOption {
  id: number;
  nombre: string;
}

export interface Usuario {
  id: number;
  username: string;
  nombreCompleto: string;
  rol: string;
  activo: boolean;
  fechaCreacion?: string | null;
}

export interface UsuarioCreateDTO {
  rolId: number;
  nombreCompleto: string;
  username: string;
  password: string;
}

export interface UsuarioUpdateDTO {
  rolId: number;
  nombreCompleto: string;
  username: string;
  password?: string;
}

export interface UsuarioEstadoDTO {
  activo: boolean;
}