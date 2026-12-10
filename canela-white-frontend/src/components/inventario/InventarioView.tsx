import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { inventarioService } from '../../services/inventarioServices';
import { getStoredUser, type SessionUser } from '../../services/authService';
import type {
  InventarioCreateDTO,
  InventarioItem,
  InventarioUpdateDTO,
} from '../../types/inventario';
import { InventarioModal } from './InventarioModal';

export interface InventarioViewProps {
  user?: SessionUser | null;
}

interface CategoriaItem {
  id: number;
  nombre: string;
}

interface MovimientoItem {
  id: number;
  inventarioId: number;
  codigoItem: string;
  nombreItem: string;
  categoriaNombre: string;
  tipo: 'INGRESO' | 'EGRESO';
  cantidad: number;
  costoUnitario: number | null;
  stockAnterior: number;
  stockResultante: number;
  motivo: string | null;
  fechaCreacion: string;
}

const INVENTARIO_ADMIN_ROLES = new Set(['SUPERADMIN', 'ADMIN']);

function formatPen(amount: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
  }).format(Number(amount ?? 0));
}

function getApiError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { mensaje?: string; message?: string } | undefined;
    return data?.mensaje || data?.message || fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

function normalizeRole(role: unknown): string {
  return typeof role === 'string' ? role.trim().toUpperCase() : '';
}

function getItemCategoriaLabel(item: InventarioItem, categoriasMap: Map<number, string>): string {
  const anyItem = item as InventarioItem & {
    categoria?: string;
    categoriaNombre?: string;
    categoriaId?: number;
  };
  if (anyItem.categoriaNombre) return anyItem.categoriaNombre;
  if (anyItem.categoriaId !== undefined && categoriasMap.has(anyItem.categoriaId)) {
    return categoriasMap.get(anyItem.categoriaId) ?? '';
  }
  return anyItem.categoria ?? '';
}

export function InventarioView({ user }: InventarioViewProps) {
  const activeRole = useMemo(() => {
    const effectiveUser = user ?? getStoredUser();
    return normalizeRole(effectiveUser?.rol);
  }, [user]);

  const hasAccess = INVENTARIO_ADMIN_ROLES.has(activeRole);

  const [section, setSection] = useState<'inventario' | 'registros'>('inventario');
  const [items, setItems] = useState<InventarioItem[]>([]);
  const [categorias, setCategorias] = useState<CategoriaItem[]>([]);
  const [movimientos, setMovimientos] = useState<MovimientoItem[]>([]);
  const [tipoMovimientoFilter, setTipoMovimientoFilter] = useState<'ALL' | 'INGRESO' | 'EGRESO'>('ALL');
  const [loadingRegistros, setLoadingRegistros] = useState(false);

  const [loading, setLoading] = useState(true);
  const [incluirInactivos, setIncluirInactivos] = useState(false);
  const [search, setSearch] = useState('');
  const [categoriaFilter, setCategoriaFilter] = useState<string>('ALL');
  const [soloStockBajo, setSoloStockBajo] = useState(false);
  const [layout, setLayout] = useState<'table' | 'cards'>('table');

  const [notice, setNotice] = useState<{ kind: 'success' | 'danger'; msg: string } | null>(null);

  // Modal de ítem (crear / editar)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventarioItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<number | string | null>(null);

  // Modal exclusivo de categoría de inventario
  const [categoriaModalOpen, setCategoriaModalOpen] = useState(false);
  const [nuevaCategoriaNombre, setNuevaCategoriaNombre] = useState('');
  const [savingCategoria, setSavingCategoria] = useState(false);

  // Modal de compra (INGRESO)
  const [compraModalOpen, setCompraModalOpen] = useState(false);
  const [compraItemId, setCompraItemId] = useState<string>('');
  const [compraCantidad, setCompraCantidad] = useState<string>('1');
  const [compraCostoUnitario, setCompraCostoUnitario] = useState<string>('0.00');
  const [compraMotivo, setCompraMotivo] = useState<string>('');
  const [savingMovimiento, setSavingMovimiento] = useState(false);

  // Modal de salida (EGRESO)
  const [salidaModalOpen, setSalidaModalOpen] = useState(false);
  const [salidaItemId, setSalidaItemId] = useState<string>('');
  const [salidaCantidad, setSalidaCantidad] = useState<string>('1');
  const [salidaMotivo, setSalidaMotivo] = useState<string>('');

  const mountedRef = useRef(true);
  const movimientoRequestSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const categoriasMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of categorias) {
      map.set(c.id, c.nombre);
    }
    return map;
  }, [categorias]);

  const itemsActivos = useMemo(() => items.filter((i) => i.activo), [items]);

  const fetchMovimientos = async (tipo: 'ALL' | 'INGRESO' | 'EGRESO') => {
    if (!hasAccess) return;

    const requestId = ++movimientoRequestSeqRef.current;
    setLoadingRegistros(true);

    try {
      const data = await inventarioService.listarMovimientos(tipo === 'ALL' ? undefined : tipo);
      if (mountedRef.current && requestId === movimientoRequestSeqRef.current) {
        setMovimientos(data as unknown as MovimientoItem[]);
      }
    } catch (err) {
      if (mountedRef.current && requestId === movimientoRequestSeqRef.current) {
        setNotice({
          kind: 'danger',
          msg: getApiError(err, 'No se pudieron cargar los registros de movimientos.'),
        });
      }
    } finally {
      if (mountedRef.current && requestId === movimientoRequestSeqRef.current) {
        setLoadingRegistros(false);
      }
    }
  };

  useEffect(() => {
    if (!hasAccess) return;

    let cancelled = false;

    Promise.all([
      inventarioService.listar(incluirInactivos),
      inventarioService.listarCategorias(),
    ])
      .then(([dataItems, dataCats]) => {
        if (!cancelled) {
          setItems(dataItems);
          setCategorias(dataCats);
          setNotice(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setNotice({
            kind: 'danger',
            msg: getApiError(err, 'No se pudo cargar el inventario.'),
          });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hasAccess, incluirInactivos]);

  const itemsFiltrados = useMemo(() => {
    const term = search.trim().toLowerCase();
    return items.filter((item) => {
      const esStockBajo = item.stockBajo ?? item.stockActual <= item.stockMinimo;
      const catLabel = getItemCategoriaLabel(item, categoriasMap);
      const matchCat = categoriaFilter === 'ALL' || catLabel === categoriaFilter;
      const matchStock = !soloStockBajo || esStockBajo;
      const matchTerm =
        !term ||
        item.codigo.toLowerCase().includes(term) ||
        item.nombre.toLowerCase().includes(term) ||
        catLabel.toLowerCase().includes(term);
      return matchCat && matchStock && matchTerm;
    });
  }, [items, search, categoriaFilter, soloStockBajo, categoriasMap]);

  const resumen = useMemo(() => {
    const totalItems = items.length;
    const stockBajoCount = items.filter(
      (i) => i.activo && (i.stockBajo ?? i.stockActual <= i.stockMinimo)
    ).length;
    const valorTotal = items
      .filter((i) => i.activo)
      .reduce((acc, i) => acc + i.stockActual * Number(i.costoUnitario ?? 0), 0);

    return { totalItems, stockBajoCount, valorTotal };
  }, [items]);

  const handleCrearCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAccess) return;
    const nombreLimpio = nuevaCategoriaNombre.trim();
    if (!nombreLimpio) {
      setNotice({ kind: 'danger', msg: 'Ingresa el nombre de la categoría.' });
      return;
    }

    setSavingCategoria(true);
    setNotice(null);

    try {
      const creada = await inventarioService.crearCategoria({ nombre: nombreLimpio });

      setCategorias((prev) => {
        if (prev.some((c) => c.nombre.toLowerCase() === creada.nombre.toLowerCase())) {
          return prev;
        }
        return [...prev, creada].sort((a, b) => a.nombre.localeCompare(b.nombre));
      });
      setNuevaCategoriaNombre('');
      setCategoriaModalOpen(false);
      setNotice({
        kind: 'success',
        msg: `Categoría "${creada.nombre}" registrada.`,
      });
    } catch (err) {
      setNotice({
        kind: 'danger',
        msg: getApiError(err, 'No se pudo registrar la categoría.'),
      });
    } finally {
      setSavingCategoria(false);
    }
  };

  const handleGuardar = async (
    payload: InventarioCreateDTO | InventarioUpdateDTO,
    id?: number | string
  ) => {
    if (!hasAccess) return;
    setSaving(true);
    setNotice(null);

    try {
      if (id !== undefined) {
        const updated = await inventarioService.actualizar(id, payload as InventarioUpdateDTO);
        setItems((prev) => {
          const next = prev.map((row) => (String(row.id) === String(id) ? updated : row));
          return incluirInactivos ? next : next.filter((row) => row.activo);
        });
        setNotice({
          kind: 'success',
          msg: `Ítem "${updated.nombre}" (${updated.codigo}) actualizado.`,
        });
      } else {
        const created = await inventarioService.crear(payload as InventarioCreateDTO);
        setItems((prev) => {
          if (!incluirInactivos && !created.activo) return prev;
          return [created, ...prev];
        });
        setNotice({
          kind: 'success',
          msg: `Ítem "${created.nombre}" (${created.codigo}) registrado en inventario.`,
        });
      }
      setModalOpen(false);
      setEditingItem(null);
    } catch (err) {
      setNotice({
        kind: 'danger',
        msg: getApiError(err, 'No se pudo guardar el ítem de inventario.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const openCompraModal = () => {
    const first = itemsActivos[0];
    setCompraItemId(first ? String(first.id) : '');
    setCompraCantidad('1');
    setCompraCostoUnitario(first ? Number(first.costoUnitario ?? 0).toFixed(2) : '0.00');
    setCompraMotivo('');
    setCompraModalOpen(true);
  };

  const handleRegistrarCompra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAccess) return;

    const inventarioId = Number(compraItemId);
    const cantidad = Number(compraCantidad);
    const costoUnitario = Number(compraCostoUnitario);

    if (!inventarioId || !Number.isInteger(cantidad) || cantidad < 1) {
      setNotice({ kind: 'danger', msg: 'Selecciona un ítem y una cantidad entera válida (mínimo 1).' });
      return;
    }
    if (Number.isNaN(costoUnitario) || costoUnitario < 0) {
      setNotice({ kind: 'danger', msg: 'El costo unitario debe ser 0 o mayor.' });
      return;
    }

    setSavingMovimiento(true);
    setNotice(null);

    try {
      const mov = (await inventarioService.registrarIngreso({
        inventarioId,
        cantidad,
        costoUnitario,
        motivo: compraMotivo.trim() || undefined,
      })) as unknown as MovimientoItem;

      setItems((prev) =>
        prev.map((row) =>
          Number(row.id) === inventarioId
            ? {
                ...row,
                stockActual: mov.stockResultante,
                costoUnitario: mov.costoUnitario ?? costoUnitario,
                stockBajo: mov.stockResultante <= row.stockMinimo,
              }
            : row
        )
      );
      if (section === 'registros') {
        setMovimientos((prev) => [mov, ...prev]);
      }
      setNotice({
        kind: 'success',
        msg: `Compra registrada: +${cantidad} und. de "${mov.nombreItem}" (Stock actual: ${mov.stockResultante} und.).`,
      });
      setCompraModalOpen(false);
    } catch (err) {
      setNotice({
        kind: 'danger',
        msg: getApiError(err, 'No se pudo registrar la compra.'),
      });
    } finally {
      setSavingMovimiento(false);
    }
  };

  const openSalidaModal = () => {
    const first = itemsActivos[0];
    setSalidaItemId(first ? String(first.id) : '');
    setSalidaCantidad('1');
    setSalidaMotivo('');
    setSalidaModalOpen(true);
  };

  const handleRegistrarSalida = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAccess) return;

    const inventarioId = Number(salidaItemId);
    const cantidad = Number(salidaCantidad);

    if (!inventarioId || !Number.isInteger(cantidad) || cantidad < 1) {
      setNotice({ kind: 'danger', msg: 'Selecciona un ítem y una cantidad entera válida (mínimo 1).' });
      return;
    }

    const objetivo = items.find((i) => Number(i.id) === inventarioId);
    if (objetivo && cantidad > objetivo.stockActual) {
      setNotice({
        kind: 'danger',
        msg: `Stock insuficiente en "${objetivo.nombre}". Disponible: ${objetivo.stockActual} und.`,
      });
      return;
    }

    setSavingMovimiento(true);
    setNotice(null);

    try {
      const mov = (await inventarioService.registrarEgreso({
        inventarioId,
        cantidad,
        motivo: salidaMotivo.trim() || undefined,
      })) as unknown as MovimientoItem;

      setItems((prev) =>
        prev.map((row) =>
          Number(row.id) === inventarioId
            ? {
                ...row,
                stockActual: mov.stockResultante,
                stockBajo: mov.stockResultante <= row.stockMinimo,
              }
            : row
        )
      );
      if (section === 'registros') {
        setMovimientos((prev) => [mov, ...prev]);
      }
      setNotice({
        kind: 'success',
        msg: `Salida registrada: -${cantidad} und. de "${mov.nombreItem}" (Stock actual: ${mov.stockResultante} und.).`,
      });
      setSalidaModalOpen(false);
    } catch (err) {
      setNotice({
        kind: 'danger',
        msg: getApiError(err, 'No se pudo registrar la salida.'),
      });
    } finally {
      setSavingMovimiento(false);
    }
  };

  const handleToggleEstado = async (item: InventarioItem) => {
    if (!hasAccess) return;
    setTogglingId(item.id);
    setNotice(null);

    try {
      const nextActivo = !item.activo;
      const updated = await inventarioService.cambiarEstado(item.id, nextActivo);
      setItems((prev) => {
        if (!incluirInactivos && !updated.activo) {
          return prev.filter((row) => String(row.id) !== String(item.id));
        }
        return prev.map((row) => (String(row.id) === String(item.id) ? updated : row));
      });
      setNotice({
        kind: 'success',
        msg: `Ítem "${updated.nombre}" marcado como ${updated.activo ? 'ACTIVO' : 'INACTIVO'}.`,
      });
    } catch (err) {
      setNotice({
        kind: 'danger',
        msg: getApiError(err, 'No se pudo cambiar el estado del ítem.'),
      });
    } finally {
      setTogglingId(null);
    }
  };

  if (!hasAccess) {
    return (
      <div className="cw-panel p-4">
        <div className="alert alert-warning mb-0">
          Acceso restringido: el módulo de <strong>Inventario</strong> solo está disponible para{' '}
          <strong>SUPERADMIN</strong> y <strong>ADMIN</strong>.
        </div>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-4">
      <section className="cw-hero-card p-4 d-flex flex-column flex-xl-row align-items-xl-center justify-content-between gap-3">
        <div>
          <span className="cw-pill-canela mb-2">Módulo Inventario</span>
          <h1 className="h4 fw-bold mb-1 cw-text-espresso">
            {section === 'registros'
              ? 'Registros de Ingresos y Salidas'
              : 'Control de Inventario (Unidades Enteras)'}
          </h1>
          <p className="small cw-text-muted mb-0">
            Gestión de categorías, existencias, compras, salidas y trazabilidad para SUPERADMIN y ADMIN.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          {section === 'registros' ? (
            <button
              type="button"
              className="btn cw-btn-soft btn-sm px-3"
              onClick={() => setSection('inventario')}
            >
              <i className="bi bi-arrow-left me-1" />
              Volver a inventario
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn cw-btn-soft btn-sm px-3"
                onClick={() => {
                  setNuevaCategoriaNombre('');
                  setCategoriaModalOpen(true);
                }}
              >
                <i className="bi bi-folder-plus me-1" />
                Nueva categoría
              </button>
              <button
                type="button"
                className="btn cw-btn-primary btn-sm px-3"
                onClick={() => {
                  setEditingItem(null);
                  setModalOpen(true);
                }}
              >
                <i className="bi bi-plus-lg me-1" />
                Nuevo ítem
              </button>
              <button
                type="button"
                className="btn cw-btn-accent btn-sm px-3"
                onClick={openCompraModal}
              >
                <i className="bi bi-box-arrow-in-down me-1" />
                Registrar compra
              </button>
              <button
                type="button"
                className="btn cw-btn-soft btn-sm px-3"
                onClick={openSalidaModal}
              >
                <i className="bi bi-box-arrow-up me-1" />
                Registrar salida
              </button>
              <button
                type="button"
                className="btn cw-btn-soft btn-sm px-3"
                onClick={() => {
                  setSection('registros');
                  void fetchMovimientos(tipoMovimientoFilter);
                }}
              >
                <i className="bi bi-clock-history me-1" />
                Ver registros
              </button>
            </>
          )}
        </div>
      </section>

      {section === 'inventario' && (
        <section className="row g-3">
          <div className="col-12 col-sm-4">
            <div className="cw-item-card p-3 h-100">
              <div className="small cw-text-muted">Ítems listados</div>
              <div className="h4 fw-bold cw-text-espresso mb-0 mt-1">{resumen.totalItems}</div>
            </div>
          </div>
          <div className="col-12 col-sm-4">
            <div className="cw-item-card p-3 h-100">
              <div className="small cw-text-muted">Activos con stock bajo o igual al mínimo</div>
              <div className="h4 fw-bold cw-text-canela mb-0 mt-1">{resumen.stockBajoCount}</div>
            </div>
          </div>
          <div className="col-12 col-sm-4">
            <div className="cw-item-card p-3 h-100">
              <div className="small cw-text-muted">Valorización estimada (activos)</div>
              <div className="h4 fw-bold cw-text-espresso mb-0 mt-1">
                {formatPen(resumen.valorTotal)}
              </div>
            </div>
          </div>
        </section>
      )}

      {notice && (
        <div
          className={`alert alert-${notice.kind} d-flex justify-content-between align-items-center mb-0`}
        >
          <span className="small">{notice.msg}</span>
          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar"
            onClick={() => setNotice(null)}
          />
        </div>
      )}

      {section === 'registros' ? (
        <section className="cw-panel p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div className="btn-group">
              <button
                type="button"
                className={`btn btn-sm ${
                  tipoMovimientoFilter === 'ALL' ? 'cw-btn-accent' : 'cw-btn-soft'
                }`}
                onClick={() => {
                  setTipoMovimientoFilter('ALL');
                  void fetchMovimientos('ALL');
                }}
              >
                Todos
              </button>
              <button
                type="button"
                className={`btn btn-sm ${
                  tipoMovimientoFilter === 'INGRESO' ? 'cw-btn-accent' : 'cw-btn-soft'
                }`}
                onClick={() => {
                  setTipoMovimientoFilter('INGRESO');
                  void fetchMovimientos('INGRESO');
                }}
              >
                Compras (Ingresos)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${
                  tipoMovimientoFilter === 'EGRESO' ? 'cw-btn-accent' : 'cw-btn-soft'
                }`}
                onClick={() => {
                  setTipoMovimientoFilter('EGRESO');
                  void fetchMovimientos('EGRESO');
                }}
              >
                Salidas (Egresos)
              </button>
            </div>
          </div>

          {loadingRegistros ? (
            <div className="text-center py-5 cw-text-muted small">Cargando registros...</div>
          ) : movimientos.length === 0 ? (
            <div className="cw-empty-box text-center py-5 px-3">
              <p className="fw-semibold mb-1 cw-text-espresso">No hay movimientos registrados</p>
              <p className="small cw-text-muted mb-0">
                Registra una compra o salida desde el inventario para ver su trazabilidad aquí.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr className="small cw-text-muted">
                    <th>Fecha</th>
                    <th>Tipo</th>
                    <th>Ítem</th>
                    <th>Categoría</th>
                    <th className="text-end">Cantidad</th>
                    <th className="text-end">Costo unit.</th>
                    <th className="text-end">Stock ant.</th>
                    <th className="text-end">Stock res.</th>
                    <th>Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {movimientos.map((mov) => (
                    <tr key={mov.id}>
                      <td className="small cw-text-muted">
                        {new Date(mov.fechaCreacion).toLocaleString('es-PE')}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            mov.tipo === 'INGRESO' ? 'text-bg-success' : 'text-bg-warning text-dark'
                          }`}
                        >
                          {mov.tipo === 'INGRESO' ? 'COMPRA / INGRESO' : 'SALIDA / EGRESO'}
                        </span>
                      </td>
                      <td className="fw-semibold cw-text-espresso">
                        {mov.codigoItem} — {mov.nombreItem}
                      </td>
                      <td>
                        <span className="cw-pill-arena">{mov.categoriaNombre}</span>
                      </td>
                      <td className="text-end fw-bold cw-text-espresso">
                        {mov.tipo === 'INGRESO' ? `+${mov.cantidad}` : `-${mov.cantidad}`} und.
                      </td>
                      <td className="text-end cw-text-espresso">
                        {mov.costoUnitario !== null ? formatPen(mov.costoUnitario) : '—'}
                      </td>
                      <td className="text-end cw-text-muted">{mov.stockAnterior} und.</td>
                      <td className="text-end fw-semibold cw-text-espresso">
                        {mov.stockResultante} und.
                      </td>
                      <td className="small cw-text-muted">{mov.motivo || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="cw-panel p-3 p-md-4">
          <div className="row g-2 align-items-center mb-3">
            <div className="col-12 col-md-4">
              <input
                type="text"
                className="form-control form-control-sm cw-input"
                placeholder="Buscar por código, nombre o categoría..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="col-12 col-sm-6 col-md-3">
              <select
                className="form-select form-select-sm cw-input"
                value={categoriaFilter}
                onChange={(e) => setCategoriaFilter(e.target.value)}
              >
                <option value="ALL">Todas las categorías</option>
                {categorias.map((cat) => (
                  <option key={cat.id} value={cat.nombre}>
                    {cat.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-sm-6 col-md-5 d-flex flex-wrap align-items-center justify-content-md-end gap-3">
              <div className="form-check mb-0">
                <input
                  id="filtroStockBajo"
                  type="checkbox"
                  className="form-check-input"
                  checked={soloStockBajo}
                  onChange={(e) => setSoloStockBajo(e.target.checked)}
                />
                <label htmlFor="filtroStockBajo" className="form-check-label small cw-text-espresso">
                  Solo stock bajo
                </label>
              </div>

              <div className="form-check mb-0">
                <input
                  id="filtroInactivos"
                  type="checkbox"
                  className="form-check-input"
                  checked={incluirInactivos}
                  onChange={(e) => setIncluirInactivos(e.target.checked)}
                />
                <label htmlFor="filtroInactivos" className="form-check-label small cw-text-espresso">
                  Mostrar inactivos
                </label>
              </div>

              <div className="btn-group">
                <button
                  type="button"
                  className={`btn btn-sm ${layout === 'table' ? 'cw-btn-accent' : 'cw-btn-soft'}`}
                  onClick={() => setLayout('table')}
                >
                  <i className="bi bi-table me-1" />
                  Tabla
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${layout === 'cards' ? 'cw-btn-accent' : 'cw-btn-soft'}`}
                  onClick={() => setLayout('cards')}
                >
                  <i className="bi bi-grid-fill me-1" />
                  Tarjetas
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-5 cw-text-muted small">Cargando inventario...</div>
          ) : itemsFiltrados.length === 0 ? (
            <div className="cw-empty-box text-center py-5 px-3">
              <p className="fw-semibold mb-1 cw-text-espresso">No hay ítems para mostrar</p>
              <p className="small cw-text-muted mb-0">
                Registra un nuevo ítem o ajusta los filtros actuales.
              </p>
            </div>
          ) : layout === 'table' ? (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr className="small cw-text-muted">
                    <th>Código</th>
                    <th>Nombre</th>
                    <th>Categoría</th>
                    <th className="text-end">Stock actual</th>
                    <th className="text-end">Stock mín.</th>
                    <th className="text-end">Costo unit.</th>
                    <th>Estado</th>
                    <th className="text-end">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {itemsFiltrados.map((item) => {
                    const esStockBajo = item.stockBajo ?? item.stockActual <= item.stockMinimo;
                    const catLabel = getItemCategoriaLabel(item, categoriasMap);
                    const busy = togglingId === item.id;
                    return (
                      <tr key={String(item.id)} className={!item.activo ? 'opacity-75' : ''}>
                        <td className="fw-semibold cw-text-espresso">{item.codigo}</td>
                        <td className="fw-semibold cw-text-espresso">{item.nombre}</td>
                        <td>
                          <span className="cw-pill-arena">{catLabel}</span>
                        </td>
                        <td className="text-end fw-bold">
                          <span className={esStockBajo ? 'cw-text-canela' : 'cw-text-espresso'}>
                            {item.stockActual} und.
                          </span>
                        </td>
                        <td className="text-end cw-text-muted">{item.stockMinimo} und.</td>
                        <td className="text-end cw-text-espresso">{formatPen(item.costoUnitario)}</td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            <span
                              className={`badge ${
                                item.activo ? 'text-bg-success' : 'text-bg-secondary'
                              }`}
                            >
                              {item.activo ? 'ACTIVO' : 'INACTIVO'}
                            </span>
                            {item.activo && esStockBajo && (
                              <span className="badge text-bg-warning text-dark">STOCK BAJO</span>
                            )}
                          </div>
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="btn cw-btn-soft btn-sm"
                              disabled={busy}
                              onClick={() => {
                                setEditingItem(item);
                                setModalOpen(true);
                              }}
                            >
                              <i className="bi bi-pencil me-1" />
                              Editar
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                item.activo ? 'btn-outline-danger' : 'btn-outline-success'
                              }`}
                              disabled={busy}
                              onClick={() => void handleToggleEstado(item)}
                            >
                              {busy ? '...' : item.activo ? 'Desactivar' : 'Activar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="row g-3">
              {itemsFiltrados.map((item) => {
                const esStockBajo = item.stockBajo ?? item.stockActual <= item.stockMinimo;
                const catLabel = getItemCategoriaLabel(item, categoriasMap);
                const busy = togglingId === item.id;
                return (
                  <div key={String(item.id)} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                    <article className="cw-item-card p-3 h-100 d-flex flex-column justify-content-between">
                      <div>
                        <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                          <span className="cw-pill-arena">{catLabel}</span>
                          <span
                            className={`badge ${
                              item.activo ? 'text-bg-success' : 'text-bg-secondary'
                            }`}
                          >
                            {item.activo ? 'ACTIVO' : 'INACTIVO'}
                          </span>
                        </div>

                        <div className="small cw-text-muted">{item.codigo}</div>
                        <h2 className="h6 fw-bold cw-text-espresso mb-2">{item.nombre}</h2>

                        <div className="d-flex justify-content-between small mb-1">
                          <span className="cw-text-muted">Stock actual:</span>
                          <span
                            className={`fw-bold ${
                              esStockBajo ? 'cw-text-canela' : 'cw-text-espresso'
                            }`}
                          >
                            {item.stockActual} und.
                          </span>
                        </div>
                        <div className="d-flex justify-content-between small mb-1">
                          <span className="cw-text-muted">Stock mínimo:</span>
                          <span className="cw-text-espresso">{item.stockMinimo} und.</span>
                        </div>
                        <div className="d-flex justify-content-between small mb-3">
                          <span className="cw-text-muted">Costo unitario:</span>
                          <span className="fw-semibold cw-text-espresso">
                            {formatPen(item.costoUnitario)}
                          </span>
                        </div>
                      </div>

                      <div className="d-flex gap-2">
                        <button
                          type="button"
                          className="btn cw-btn-soft btn-sm flex-grow-1"
                          disabled={busy}
                          onClick={() => {
                            setEditingItem(item);
                            setModalOpen(true);
                          }}
                        >
                          <i className="bi bi-pencil me-1" />
                          Editar
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            item.activo ? 'btn-outline-danger' : 'btn-outline-success'
                          }`}
                          disabled={busy}
                          onClick={() => void handleToggleEstado(item)}
                        >
                          {busy ? '...' : item.activo ? 'Desactivar' : 'Activar'}
                        </button>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Modal exclusivo: Nueva categoría de inventario */}
      {categoriaModalOpen && (
        <div className="modal d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,.45)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content cw-panel border-0">
              <form onSubmit={(e) => void handleCrearCategoria(e)}>
                <div className="modal-header">
                  <h2 className="modal-title h6 fw-bold cw-text-espresso mb-0">Nueva categoría</h2>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setCategoriaModalOpen(false)}
                  />
                </div>
                <div className="modal-body">
                  <label className="form-label small fw-semibold cw-text-espresso">
                    Nombre de categoría *
                  </label>
                  <input
                    type="text"
                    className="form-control form-control-sm cw-input"
                    placeholder="Ej. Jarabes, Cafés, Insumos"
                    maxLength={60}
                    value={nuevaCategoriaNombre}
                    onChange={(e) => setNuevaCategoriaNombre(e.target.value)}
                    required
                  />
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn cw-btn-soft btn-sm"
                    disabled={savingCategoria}
                    onClick={() => setCategoriaModalOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn cw-btn-primary btn-sm"
                    disabled={savingCategoria}
                  >
                    {savingCategoria ? 'Guardando...' : 'Guardar categoría'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Registrar compra (INGRESO) */}
      {compraModalOpen && (
        <div className="modal d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,.45)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content cw-panel border-0">
              <form onSubmit={(e) => void handleRegistrarCompra(e)}>
                <div className="modal-header">
                  <h2 className="modal-title h6 fw-bold cw-text-espresso mb-0">Registrar compra</h2>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setCompraModalOpen(false)}
                  />
                </div>
                <div className="modal-body d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold cw-text-espresso">
                      Producto / Ítem *
                    </label>
                    <select
                      className="form-select form-select-sm cw-input"
                      value={compraItemId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCompraItemId(val);
                        const found = items.find((i) => String(i.id) === val);
                        if (found) {
                          setCompraCostoUnitario(Number(found.costoUnitario ?? 0).toFixed(2));
                        }
                      }}
                      required
                    >
                      {itemsActivos.map((it) => (
                        <option key={String(it.id)} value={String(it.id)}>
                          {it.codigo} — {it.nombre} ({it.stockActual} und.)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="row g-2">
                    <div className="col-6">
                      <label className="form-label small fw-semibold cw-text-espresso">
                        Cantidad (und.) *
                      </label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        className="form-control form-control-sm cw-input"
                        value={compraCantidad}
                        onChange={(e) => setCompraCantidad(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label small fw-semibold cw-text-espresso">
                        Costo unitario (S/) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        className="form-control form-control-sm cw-input"
                        value={compraCostoUnitario}
                        onChange={(e) => setCompraCostoUnitario(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="form-label small fw-semibold cw-text-espresso">
                      Motivo / Referencia
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm cw-input"
                      placeholder="Ej. Compra proveedor semanal"
                      maxLength={180}
                      value={compraMotivo}
                      onChange={(e) => setCompraMotivo(e.target.value)}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn cw-btn-soft btn-sm"
                    disabled={savingMovimiento}
                    onClick={() => setCompraModalOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn cw-btn-primary btn-sm"
                    disabled={savingMovimiento}
                  >
                    {savingMovimiento ? 'Guardando...' : 'Confirmar compra'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Registrar salida (EGRESO) */}
      {salidaModalOpen && (
        <div className="modal d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,.45)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content cw-panel border-0">
              <form onSubmit={(e) => void handleRegistrarSalida(e)}>
                <div className="modal-header">
                  <h2 className="modal-title h6 fw-bold cw-text-espresso mb-0">Registrar salida</h2>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setSalidaModalOpen(false)}
                  />
                </div>
                <div className="modal-body d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold cw-text-espresso">
                      Producto / Ítem *
                    </label>
                    <select
                      className="form-select form-select-sm cw-input"
                      value={salidaItemId}
                      onChange={(e) => setSalidaItemId(e.target.value)}
                      required
                    >
                      {itemsActivos.map((it) => (
                        <option key={String(it.id)} value={String(it.id)}>
                          {it.codigo} — {it.nombre} (Stock: {it.stockActual} und.)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="form-label small fw-semibold cw-text-espresso">
                      Cantidad a retirar (und.) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      className="form-control form-control-sm cw-input"
                      value={salidaCantidad}
                      onChange={(e) => setSalidaCantidad(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label small fw-semibold cw-text-espresso">
                      Motivo
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-sm cw-input"
                      placeholder="Ej. Consumo de barra, merma"
                      maxLength={180}
                      value={salidaMotivo}
                      onChange={(e) => setSalidaMotivo(e.target.value)}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn cw-btn-soft btn-sm"
                    disabled={savingMovimiento}
                    onClick={() => setSalidaModalOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn cw-btn-primary btn-sm"
                    disabled={savingMovimiento}
                  >
                    {savingMovimiento ? 'Guardando...' : 'Confirmar salida'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <InventarioModal
        isOpen={modalOpen}
        submitting={saving}
        item={editingItem}
        categorias={categorias}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleGuardar}
      />
    </div>
  );
}