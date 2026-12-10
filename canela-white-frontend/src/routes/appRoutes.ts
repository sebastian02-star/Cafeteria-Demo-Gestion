export type RouteKey =
  | 'catalogo'
  | 'pedidos'
  | 'ventas'
  | 'inventario'
  | 'clientes'
  | 'comprobantes'
  | 'usuarios';

export interface AppRoute {
  key: RouteKey;
  label: string;
  icon: string;
  roles?: string[];
}

export const APP_ROUTES: AppRoute[] = [
  { key: 'catalogo', label: 'Catálogo', icon: 'bi-journal-bookmark' },
  {
    key: 'pedidos',
    label: 'Pedidos',
    icon: 'bi-cup-hot',
    roles: ['BARISTA', 'ADMIN', 'SUPERADMIN'],
  },
  {
    key: 'ventas',
    label: 'Ventas / POS',
    icon: 'bi-cash-register',
    roles: ['SUPERADMIN', 'ADMIN'],
  },
  {
    key: 'inventario',
    label: 'Inventario',
    icon: 'bi-box-seam',
    roles: ['SUPERADMIN', 'ADMIN'],
  },
  {
    key: 'clientes',
    label: 'Clientes',
    icon: 'bi-person-vcard',
    roles: ['SUPERADMIN', 'ADMIN'],
  },
  {
    key: 'comprobantes',
    label: 'Comprobantes',
    icon: 'bi-receipt',
    roles: ['SUPERADMIN', 'ADMIN'],
  },
  {
    key: 'usuarios',
    label: 'Usuarios',
    icon: 'bi-people',
    roles: ['SUPERADMIN'],
  },
];