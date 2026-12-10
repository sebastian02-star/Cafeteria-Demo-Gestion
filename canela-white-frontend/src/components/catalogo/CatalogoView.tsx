import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { catalogoService } from '../../services/catalogoService';
import { getStoredUser, type SessionUser } from '../../services/authService';
import type { Categoria, CategoriaCreateDTO, Producto, ProductoCreateDTO } from '../../types/catalogo';
import { CategoriaModal } from './CategoriaModal';
import { ProductoModal } from './ProductoModal';
import './CatalogoView.css';

type TabKey = 'productos' | 'categorias';
type LayoutKey = 'cards' | 'table';

export interface CatalogoViewProps {
  user?: SessionUser | null;
}

const CATALOGO_ADMIN_ROLES = new Set(['SUPERADMIN', 'ADMIN']);

function formatPen(amount: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
  }).format(amount);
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

export function CatalogoView({ user }: CatalogoViewProps) {
  const activeRole = useMemo(() => {
    const effectiveUser = user ?? getStoredUser();
    return normalizeRole(effectiveUser?.rol);
  }, [user]);

  const canManageCatalogo = CATALOGO_ADMIN_ROLES.has(activeRole);

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: 'success' | 'danger'; msg: string } | null>(null);

  const [tab, setTab] = useState<TabKey>('productos');
  const [layout, setLayout] = useState<LayoutKey>('cards');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [openCatModal, setOpenCatModal] = useState(false);
  const [savingCat, setSavingCat] = useState(false);

  const [openProdModal, setOpenProdModal] = useState(false);
  const [editingProd, setEditingProd] = useState<Producto | null>(null);
  const [savingProd, setSavingProd] = useState(false);

  const pageSize = layout === 'cards' ? 8 : 10;

  const cargarDatos = async () => {
    setLoading(true);
    setNotice(null);
    try {
      const [cats, prods] = await Promise.all([
        catalogoService.listarCategorias(),
        catalogoService.listarProductos(),
      ]);
      setCategorias(cats);
      setProductos(prods);
    } catch (err) {
      setNotice({ kind: 'danger', msg: getApiError(err, 'No se pudo cargar el catálogo.') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargarDatos();
  }, []);

  const catNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categorias) map.set(String(c.id), c.nombre);
    return map;
  }, [categorias]);

  const productosFiltrados = useMemo(() => {
    const term = search.trim().toLowerCase();
    return productos.filter((p) => {
      const matchCat = catFilter === 'ALL' || String(p.categoriaId ?? '') === catFilter;
      const matchTerm =
        !term ||
        p.nombre.toLowerCase().includes(term) ||
        (p.descripcion ?? '').toLowerCase().includes(term);
      return matchCat && matchTerm;
    });
  }, [productos, search, catFilter]);

  const totalPages = Math.max(1, Math.ceil(productosFiltrados.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const productosPaginados = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return productosFiltrados.slice(start, start + pageSize);
  }, [productosFiltrados, safePage, pageSize]);

  const irAPagina = (page: number) => {
    setCurrentPage(Math.min(Math.max(1, page), totalPages));
  };

  const renderPaginador = () => {
    if (totalPages <= 1) return null;

    return (
      <div className="cw-pager">
        <span className="small cw-text-muted">
          Página <strong>{safePage}</strong> de <strong>{totalPages}</strong> ({productosFiltrados.length} productos)
        </span>
        <div className="d-flex flex-wrap gap-1">
          <button
            type="button"
            className="cw-pager-btn"
            aria-label="Página anterior"
            disabled={safePage === 1}
            onClick={() => irAPagina(safePage - 1)}
          >
            <i className="bi bi-chevron-left" />
          </button>
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
            <button
              key={page}
              type="button"
              aria-current={page === safePage ? 'page' : undefined}
              className={`cw-pager-btn ${page === safePage ? 'is-active' : ''}`}
              onClick={() => irAPagina(page)}
            >
              {page}
            </button>
          ))}
          <button
            type="button"
            className="cw-pager-btn"
            aria-label="Página siguiente"
            disabled={safePage === totalPages}
            onClick={() => irAPagina(safePage + 1)}
          >
            <i className="bi bi-chevron-right" />
          </button>
        </div>
      </div>
    );
  };

  const handleCrearCategoria = async (dto: CategoriaCreateDTO) => {
    if (!canManageCatalogo) {
      setNotice({
        kind: 'danger',
        msg: 'Tu rol no tiene permisos para crear categorías.',
      });
      return;
    }

    setSavingCat(true);
    setNotice(null);
    try {
      const created = await catalogoService.crearCategoria(dto);
      setCategorias((prev) => [...prev, created]);
      setOpenCatModal(false);
      setNotice({ kind: 'success', msg: `Categoría "${created.nombre}" creada.` });
    } catch (err) {
      setNotice({ kind: 'danger', msg: getApiError(err, 'Error al crear categoría.') });
    } finally {
      setSavingCat(false);
    }
  };

  const handleGuardarProducto = async (dto: ProductoCreateDTO, id?: number | string) => {
    if (!canManageCatalogo) {
      setNotice({
        kind: 'danger',
        msg: 'Tu rol no tiene permisos para administrar productos.',
      });
      return;
    }

    setSavingProd(true);
    setNotice(null);
    try {
      if (id !== undefined) {
        const updated = await catalogoService.actualizarProducto(id, dto);
        setProductos((prev) => prev.map((item) => (String(item.id) === String(id) ? updated : item)));
        setNotice({ kind: 'success', msg: `Producto "${updated.nombre}" actualizado.` });
      } else {
        const created = await catalogoService.crearProducto(dto);
        setProductos((prev) => [created, ...prev]);
        setNotice({ kind: 'success', msg: `Producto "${created.nombre}" registrado.` });
      }
      setOpenProdModal(false);
      setEditingProd(null);
    } catch (err) {
      setNotice({ kind: 'danger', msg: getApiError(err, 'Error al guardar producto.') });
    } finally {
      setSavingProd(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <section className="cw-hero-card p-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div>
          <span className="badge cw-pill-canela mb-2">Módulo Catálogo</span>
          <h1 className="h4 fw-bold mb-1 cw-text-espresso">Carta de Productos y Categorías</h1>
          <p className="small cw-text-muted mb-0">
            {canManageCatalogo
              ? 'Registro en ventana emergente y vista adaptable para celular, tablet y escritorio.'
              : 'Consulta de carta disponible para preparación de pedidos.'}
          </p>
        </div>

        {canManageCatalogo && (
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn cw-btn-soft btn-sm px-3"
              onClick={() => setOpenCatModal(true)}
            >
              <i className="bi bi-folder-plus me-1" />
              Nueva categoría
            </button>
            <button
              type="button"
              className="btn cw-btn-primary btn-sm px-3"
              onClick={() => {
                setEditingProd(null);
                setOpenProdModal(true);
              }}
            >
              <i className="bi bi-plus-lg me-1" />
              Nuevo producto
            </button>
          </div>
        )}
      </section>

      {notice && (
        <div className={`alert alert-${notice.kind} d-flex justify-content-between align-items-center mb-0`}>
          <span className="small">{notice.msg}</span>
          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar"
            onClick={() => setNotice(null)}
          />
        </div>
      )}

      <section className="cw-panel p-3 p-md-4">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-3">
          <div className="d-flex gap-2">
            <button
              type="button"
              className={`btn btn-sm px-3 ${tab === 'productos' ? 'cw-btn-primary' : 'cw-btn-soft'}`}
              onClick={() => {
                setTab('productos');
                setCurrentPage(1);
              }}
            >
              Productos ({productos.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm px-3 ${tab === 'categorias' ? 'cw-btn-primary' : 'cw-btn-soft'}`}
              onClick={() => {
                setTab('categorias');
                setCurrentPage(1);
              }}
            >
              Categorías ({categorias.length})
            </button>
          </div>

          {tab === 'productos' && (
            <div className="d-flex gap-2">
              <button
                type="button"
                className={`btn btn-sm ${layout === 'cards' ? 'cw-btn-accent' : 'cw-btn-soft'}`}
                onClick={() => {
                  setLayout('cards');
                  setCurrentPage(1);
                }}
              >
                <i className="bi bi-grid-fill me-1" />
                Tarjetas
              </button>
              <button
                type="button"
                className={`btn btn-sm ${layout === 'table' ? 'cw-btn-accent' : 'cw-btn-soft'}`}
                onClick={() => {
                  setLayout('table');
                  setCurrentPage(1);
                }}
              >
                <i className="bi bi-table me-1" />
                Tabla
              </button>
            </div>
          )}
        </div>

        {tab === 'productos' ? (
          <>
            <div className="row g-2 mb-4">
              <div className="col-12 col-md-6">
                <input
                  type="text"
                  className="form-control form-control-sm cw-input"
                  placeholder="Buscar por nombre o descripción..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
              <div className="col-12 col-md-6">
                <select
                  className="form-select form-select-sm cw-input"
                  value={catFilter}
                  onChange={(e) => {
                    setCatFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="ALL">Todas las categorías</option>
                  {categorias.map((c) => (
                    <option key={String(c.id)} value={String(c.id)}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="text-center py-5 cw-text-muted small">Cargando catálogo...</div>
            ) : productosFiltrados.length === 0 ? (
              <div className="cw-empty-box text-center py-5 px-3">
                <p className="fw-semibold mb-1 cw-text-espresso">No hay productos para mostrar</p>
                <p className="small cw-text-muted mb-0">
                  {canManageCatalogo
                    ? 'Registra un producto nuevo o ajusta los filtros de búsqueda.'
                    : 'Ajusta los filtros de búsqueda para consultar la carta.'}
                </p>
              </div>
            ) : layout === 'cards' ? (
              <>
                <div className="row g-3">
                  {productosPaginados.map((p) => {
                    const catLabel =
                      p.categoriaNombre ||
                      (p.categoriaId ? catNames.get(String(p.categoriaId)) : undefined) ||
                      'General';
                    return (
                      <div key={String(p.id)} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                        <article className="cw-item-card p-3 h-100 d-flex flex-column justify-content-between">
                          <div>
                            <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                              <span className="badge cw-pill-arena">{catLabel}</span>
                              <span className="fw-bold cw-text-canela">{formatPen(p.precio)}</span>
                            </div>
                            <h2 className="h6 fw-bold mb-1 cw-text-espresso">{p.nombre}</h2>
                            <p className="small cw-text-muted mb-3">
                              {p.descripcion || 'Sin descripción.'}
                            </p>
                          </div>

                          {canManageCatalogo && (
                            <button
                              type="button"
                              className="btn cw-btn-soft btn-sm w-100"
                              onClick={() => {
                                setEditingProd(p);
                                setOpenProdModal(true);
                              }}
                            >
                              <i className="bi bi-pencil me-1" />
                              Editar
                            </button>
                          )}
                        </article>
                      </div>
                    );
                  })}
                </div>
                {renderPaginador()}
              </>
            ) : (
              <>
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead>
                      <tr className="small cw-text-muted">
                        <th>Producto</th>
                        <th>Categoría</th>
                        <th className="text-end">Precio</th>
                        {canManageCatalogo && <th className="text-end">Acción</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {productosPaginados.map((p) => {
                        const catLabel =
                          p.categoriaNombre ||
                          (p.categoriaId ? catNames.get(String(p.categoriaId)) : undefined) ||
                          'General';
                        return (
                          <tr key={String(p.id)}>
                            <td className="fw-semibold cw-text-espresso">{p.nombre}</td>
                            <td><span className="badge cw-pill-arena">{catLabel}</span></td>
                            <td className="text-end fw-semibold cw-text-canela">{formatPen(p.precio)}</td>
                            {canManageCatalogo && (
                              <td className="text-end">
                                <button
                                  type="button"
                                  className="btn cw-btn-soft btn-sm"
                                  onClick={() => {
                                    setEditingProd(p);
                                    setOpenProdModal(true);
                                  }}
                                >
                                  Editar
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {renderPaginador()}
              </>
            )}
          </>
        ) : (
          <div className="row g-3">
            {categorias.length === 0 ? (
              <div className="col-12 cw-empty-box text-center py-4 small cw-text-muted">
                No hay categorías registradas todavía.
              </div>
            ) : (
              categorias.map((c) => (
                <div key={String(c.id)} className="col-12 col-sm-6 col-lg-4">
                  <div className="cw-item-card p-3 h-100">
                    <h2 className="h6 fw-bold cw-text-espresso mb-1">{c.nombre}</h2>
                    <p className="small cw-text-muted mb-0">{c.descripcion || 'Sin descripción.'}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {canManageCatalogo && (
        <>
          <CategoriaModal
            isOpen={openCatModal}
            submitting={savingCat}
            onClose={() => setOpenCatModal(false)}
            onSave={handleCrearCategoria}
          />

          <ProductoModal
            isOpen={openProdModal}
            submitting={savingProd}
            categorias={categorias}
            producto={editingProd}
            onClose={() => {
              setOpenProdModal(false);
              setEditingProd(null);
            }}
            onSave={handleGuardarProducto}
          />
        </>
      )}
    </div>
  );
}