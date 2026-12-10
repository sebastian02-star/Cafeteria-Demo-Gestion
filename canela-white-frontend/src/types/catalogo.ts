export interface Categoria {
  id: number | string;
  nombre: string;
  descripcion?: string;
  activo?: boolean;
}

export interface CategoriaCreateDTO {
  nombre: string;
  descripcion?: string;
  activo?: boolean;
}

export interface Producto {
  id: number | string;
  nombre: string;
  descripcion?: string;
  precio: number;
  categoriaId?: number | string;
  categoriaNombre?: string;
  activo?: boolean;
}

export interface ProductoCreateDTO {
  nombre: string;
  descripcion?: string;
  precio: number;
  categoriaId?: number | string;
  activo?: boolean;
}

export interface ProductoUpdateDTO {
  nombre?: string;
  descripcion?: string;
  precio?: number;
  categoriaId?: number | string;
  activo?: boolean;
}