export interface InventarioItem {
  id: number | string;
  codigo: string;
  nombre: string;
  categoria: string;
  stockActual: number;
  stockMinimo: number;
  costoUnitario: number;
  stockBajo: boolean;
  activo: boolean;
  fechaCreacion?: string;
  fechaActualizacion?: string;
}

export interface InventarioCreateDTO {
  codigo: string;
  nombre: string;
  categoria: string;
  stockActual: number;
  stockMinimo: number;
  costoUnitario: number;
}

export interface InventarioUpdateDTO extends InventarioCreateDTO {
  activo?: boolean;
}