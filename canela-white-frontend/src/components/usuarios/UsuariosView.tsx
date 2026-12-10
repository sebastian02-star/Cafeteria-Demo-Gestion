import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { getStoredUser, type SessionUser } from '../../services/authService';
import { usuarioService } from '../../services/usuarioService';
import type {
  RolOption,
  Usuario,
  UsuarioCreateDTO,
  UsuarioUpdateDTO,
} from '../../types/usuario';
import { UsuarioModal } from './UsuarioModal';
import './UsuariosView.css';

type LayoutKey = 'cards' | 'table';
type EstadoFilter = 'ALL' | 'ACTIVOS' | 'INACTIVOS';

export interface UsuariosViewProps {
  user?: SessionUser | null;
}

function normalizeRole(role: unknown): string {
  return typeof role === 'string' ? role.trim().toUpperCase() : '';
}

function getApiError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { mensaje?: string; message?: string } | undefined;
    return data?.mensaje || data?.message || fallback;
  }
  return err instanceof Error ? err.message : fallback;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

function roleBadgeClass(rol: string): string {
  const normalized = normalizeRole(rol);
  if (normalized === 'SUPERADMIN') return 'cw-usr-role-pill cw-usr-role-superadmin';
  if (normalized === 'ADMIN') return 'cw-usr-role-pill cw-usr-role-admin';
  return 'cw-usr-role-pill cw-usr-role-barista';
}

export function UsuariosView({ user }: UsuariosViewProps) {
  const effectiveUser = user ?? getStoredUser();
  const isSuperAdmin = normalizeRole(effectiveUser?.rol) === 'SUPERADMIN';
  const currentUsername = (effectiveUser?.username ?? '').trim().toLowerCase();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [roles, setRoles] = useState<RolOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: 'success' | 'danger'; msg: string } | null>(null);

  const [layout, setLayout] = useState<LayoutKey>('table');
  const [search, setSearch] = useState('');
  const [rolFilter, setRolFilter] = useState('ALL');
  const [estadoFilter, setEstadoFilter] = useState<EstadoFilter>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUsuario, setEditingUsuario] = useState<Usuario | null>(null);
  const [savingUser, setSavingUser] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const pageSize = layout === 'cards' ? 8 : 10;

  const cargarDatos = async () => {
    if (!isSuperAdmin) return;
    setLoading(true);
    setNotice(null);
    try {
      const [listaUsuarios, listaRoles] = await Promise.all([
        usuarioService.listar(),
        usuarioService.listarRoles(),
      ]);
      setUsuarios(listaUsuarios);
      setRoles(listaRoles);
    } catch (err) {
      setNotice({
        kind: 'danger',
        msg: getApiError(err, 'No se pudo cargar la gestión de usuarios.'),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isSuperAdmin) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    void cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuperAdmin]);

  const usuariosFiltrados = useMemo(() => {
    const term = search.trim().toLowerCase();
    return usuarios.filter((u) => {
      const isActive = Boolean(u.activo);
      const matchRol =
        rolFilter === 'ALL' || normalizeRole(u.rol) === normalizeRole(rolFilter);
      const matchEstado =
        estadoFilter === 'ALL' ||
        (estadoFilter === 'ACTIVOS' && isActive) ||
        (estadoFilter === 'INACTIVOS' && !isActive);
      const matchTerm =
        !term ||
        u.nombreCompleto.toLowerCase().includes(term) ||
        u.username.toLowerCase().includes(term);
      return matchRol && matchEstado && matchTerm;
    });
  }, [usuarios, search, rolFilter, estadoFilter]);

  const totalActivos = useMemo(
    () => usuarios.filter((u) => Boolean(u.activo)).length,
    [usuarios]
  );

  const totalPages = Math.max(1, Math.ceil(usuariosFiltrados.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const usuariosPaginados = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return usuariosFiltrados.slice(start, start + pageSize);
  }, [usuariosFiltrados, safePage, pageSize]);

  const irAPagina = (page: number) => {
    setCurrentPage(Math.min(Math.max(1, page), totalPages));
  };

  const abrirCrearUsuario = () => {
    setEditingUsuario(null);
    setModalOpen(true);
  };

  const abrirEditarUsuario = (target: Usuario) => {
    setEditingUsuario(target);
    setModalOpen(true);
  };

  const cerrarModalUsuario = () => {
    if (savingUser) return;
    setModalOpen(false);
    setEditingUsuario(null);
  };

  const handleGuardarUsuario = async (
    dto: UsuarioCreateDTO | UsuarioUpdateDTO,
    id?: number
  ) => {
    if (!isSuperAdmin) return;
    setSavingUser(true);
    setNotice(null);
    try {
      if (id !== undefined) {
        const updated = await usuarioService.actualizar(id, dto as UsuarioUpdateDTO);
        setUsuarios((prev) =>
          prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
        );
        setModalOpen(false);
        setEditingUsuario(null);
        setNotice({
          kind: 'success',
          msg: `Usuario "${updated.username}" actualizado correctamente.`,
        });
      } else {
        const created = await usuarioService.crear(dto as UsuarioCreateDTO);
        setUsuarios((prev) => [created, ...prev]);
        setModalOpen(false);
        setEditingUsuario(null);
        setCurrentPage(1);
        setNotice({
          kind: 'success',
          msg: `Usuario "${created.username}" registrado con rol ${created.rol}.`,
        });
      }
    } catch (err) {
      setNotice({
        kind: 'danger',
        msg: getApiError(
          err,
          id !== undefined
            ? 'No se pudo actualizar el usuario.'
            : 'No se pudo registrar el usuario.'
        ),
      });
    } finally {
      setSavingUser(false);
    }
  };

  const handleToggleEstado = async (target: Usuario) => {
    if (!isSuperAdmin) return;
    const isActive = Boolean(target.activo);
    const isSelf =
      (effectiveUser?.id !== undefined && String(effectiveUser.id) === String(target.id)) ||
      (currentUsername !== '' && target.username.trim().toLowerCase() === currentUsername);

    if (isSelf && isActive) {
      setNotice({
        kind: 'danger',
        msg: 'No puedes desactivar tu propia cuenta de Superadmin.',
      });
      return;
    }

    const nuevoEstado = !isActive;
    setTogglingId(target.id);
    setNotice(null);
    try {
      const updated = await usuarioService.cambiarEstado(target.id, { activo: nuevoEstado });
      setUsuarios((prev) =>
        prev.map((item) => (item.id === target.id ? { ...item, ...updated } : item))
      );
      setNotice({
        kind: 'success',
        msg: `Usuario "${updated.username}" ${updated.activo ? 'activado' : 'desactivado'} correctamente.`,
      });
    } catch (err) {
      setNotice({
        kind: 'danger',
        msg: getApiError(err, 'No se pudo actualizar el estado del usuario.'),
      });
    } finally {
      setTogglingId(null);
    }
  };

  if (!isSuperAdmin) {
    return (
      <section className="cw-usr-panel p-4 p-md-5 text-center">
        <span className="cw-usr-badge-tag mb-2">Acceso Exclusivo Superadmin</span>
        <h1 className="h4 fw-bold cw-text-espresso mb-2">No tienes permisos para este módulo</h1>
        <p className="small cw-text-muted mb-0">
          La administración de cuentas, roles y estados de acceso está restringida únicamente al rol SUPERADMIN.
        </p>
      </section>
    );
  }

  const renderPaginador = () => {
    if (totalPages <= 1) return null;

    return (
      <div className="cw-pager">
        <span className="small cw-text-muted">
          Página <strong>{safePage}</strong> de <strong>{totalPages}</strong> ({usuariosFiltrados.length} usuarios)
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

  return (
    <div className="d-flex flex-column gap-4">
      <section className="cw-usr-hero p-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
        <div>
          <span className="cw-usr-badge-tag mb-2">Módulo Usuarios · Solo Superadmin</span>
          <h1 className="h4 fw-bold mb-1 cw-text-espresso">Control de Personal y Accesos</h1>
          <p className="small cw-text-muted mb-0">
            Administra cuentas del equipo, asigna roles operativos y activa o desactiva credenciales en tiempo real.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="cw-usr-btn-primary"
            onClick={abrirCrearUsuario}
          >
            <i className="bi bi-person-plus-fill" />
            Nuevo usuario
          </button>
        </div>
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

      <section className="cw-usr-panel p-3 p-md-4">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="badge cw-pill-arena text-dark border">
              Total: {usuarios.length}
            </span>
            <span className="cw-usr-status-pill is-active">
              <span className="cw-usr-status-dot" />
              Activos: {totalActivos}
            </span>
            <span className="cw-usr-status-pill is-inactive">
              <span className="cw-usr-status-dot" />
              Inactivos: {usuarios.length - totalActivos}
            </span>
          </div>

          <div className="d-flex gap-2">
            <button
              type="button"
              className={layout === 'table' ? 'cw-usr-btn-active' : 'cw-usr-btn-secondary'}
              onClick={() => {
                setLayout('table');
                setCurrentPage(1);
              }}
            >
              <i className="bi bi-table" />
              Tabla
            </button>
            <button
              type="button"
              className={layout === 'cards' ? 'cw-usr-btn-active' : 'cw-usr-btn-secondary'}
              onClick={() => {
                setLayout('cards');
                setCurrentPage(1);
              }}
            >
              <i className="bi bi-grid-fill" />
              Tarjetas
            </button>
          </div>
        </div>

        <div className="row g-2 mb-4">
          <div className="col-12 col-md-5">
            <input
              type="text"
              className="form-control form-control-sm cw-input"
              placeholder="Buscar por nombre completo o usuario..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
          <div className="col-6 col-md-4">
            <select
              className="form-select form-select-sm cw-input"
              value={rolFilter}
              onChange={(e) => {
                setRolFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">Todos los roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.nombre}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <select
              className="form-select form-select-sm cw-input"
              value={estadoFilter}
              onChange={(e) => {
                setEstadoFilter(e.target.value as EstadoFilter);
                setCurrentPage(1);
              }}
            >
              <option value="ALL">Todos los estados</option>
              <option value="ACTIVOS">Solo activos</option>
              <option value="INACTIVOS">Solo inactivos</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5 cw-text-muted small">Cargando usuarios del sistema...</div>
        ) : usuariosFiltrados.length === 0 ? (
          <div className="cw-usr-empty text-center py-5 px-3">
            <p className="fw-semibold mb-1 cw-text-espresso">No se encontraron usuarios</p>
            <p className="small cw-text-muted mb-0">
              Registra un usuario nuevo o ajusta los filtros de búsqueda.
            </p>
          </div>
        ) : layout === 'table' ? (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr className="small cw-text-muted">
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Alta</th>
                    <th className="text-end">Control de acceso</th>
                  </tr>
                </thead>
                <tbody>
                  {usuariosPaginados.map((u) => {
                    const isActive = Boolean(u.activo);
                    const isSelf =
                      (effectiveUser?.id !== undefined && String(effectiveUser.id) === String(u.id)) ||
                      (currentUsername !== '' && u.username.trim().toLowerCase() === currentUsername);
                    const busy = togglingId === u.id;

                    return (
                      <tr key={u.id}>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <div className="cw-usr-avatar">{getInitials(u.nombreCompleto)}</div>
                            <div>
                              <div className="fw-semibold cw-text-espresso">
                                {u.nombreCompleto}{' '}
                                {isSelf && (
                                  <span className="badge cw-pill-canela ms-1">Tú</span>
                                )}
                              </div>
                              <div className="small cw-text-muted">@{u.username}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={roleBadgeClass(u.rol)}>{u.rol}</span>
                        </td>
                        <td>
                          <span className={`cw-usr-status-pill ${isActive ? 'is-active' : 'is-inactive'}`}>
                            <span className="cw-usr-status-dot" />
                            {isActive ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="small cw-text-muted">{formatDate(u.fechaCreacion)}</td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-2">
                            <button
                              type="button"
                              className="cw-usr-btn-secondary"
                              disabled={busy || savingUser}
                              onClick={() => abrirEditarUsuario(u)}
                            >
                              <i className="bi bi-pencil-square" />
                              Editar
                            </button>
                            <button
                              type="button"
                              className={isActive ? 'cw-usr-btn-deactivate' : 'cw-usr-btn-activate'}
                              disabled={busy || (isSelf && isActive)}
                              title={
                                isSelf && isActive
                                  ? 'No puedes desactivar tu propia sesión'
                                  : isActive
                                    ? 'Desactivar acceso'
                                    : 'Reactivar acceso'
                              }
                              onClick={() => void handleToggleEstado(u)}
                            >
                              <i className={`bi ${isActive ? 'bi-person-slash' : 'bi-person-check'}`} />
                              {busy
                                ? 'Actualizando...'
                                : isActive
                                  ? 'Desactivar'
                                  : 'Activar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {renderPaginador()}
          </>
        ) : (
          <>
            <div className="row g-3">
              {usuariosPaginados.map((u) => {
                const isActive = Boolean(u.activo);
                const isSelf =
                  (effectiveUser?.id !== undefined && String(effectiveUser.id) === String(u.id)) ||
                  (currentUsername !== '' && u.username.trim().toLowerCase() === currentUsername);
                const busy = togglingId === u.id;

                return (
                  <div key={u.id} className="col-12 col-sm-6 col-lg-4 col-xl-3">
                    <article
                      className={`cw-usr-card p-3 h-100 d-flex flex-column justify-content-between ${
                        isActive ? '' : 'is-inactive'
                      }`}
                    >
                      <div>
                        <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                          <div className="cw-usr-avatar">{getInitials(u.nombreCompleto)}</div>
                          <span className={`cw-usr-status-pill ${isActive ? 'is-active' : 'is-inactive'}`}>
                            <span className="cw-usr-status-dot" />
                            {isActive ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>

                        <h2 className="h6 fw-bold mb-1 cw-text-espresso">
                          {u.nombreCompleto}{' '}
                          {isSelf && <span className="badge cw-pill-canela ms-1">Tú</span>}
                        </h2>
                        <p className="small cw-text-muted mb-2">@{u.username}</p>

                        <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                          <span className={roleBadgeClass(u.rol)}>{u.rol}</span>
                          <span className="small cw-text-muted">{formatDate(u.fechaCreacion)}</span>
                        </div>
                      </div>

                      <div className="d-flex flex-column gap-2">
                        <button
                          type="button"
                          className="cw-usr-btn-secondary w-100"
                          disabled={busy || savingUser}
                          onClick={() => abrirEditarUsuario(u)}
                        >
                          <i className="bi bi-pencil-square" />
                          Editar usuario
                        </button>
                        <button
                          type="button"
                          className={`w-100 ${isActive ? 'cw-usr-btn-deactivate' : 'cw-usr-btn-activate'}`}
                          disabled={busy || (isSelf && isActive)}
                          onClick={() => void handleToggleEstado(u)}
                        >
                          <i className={`bi ${isActive ? 'bi-person-slash' : 'bi-person-check'}`} />
                          {busy
                            ? 'Actualizando...'
                            : isActive
                              ? 'Desactivar usuario'
                              : 'Activar usuario'}
                        </button>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
            {renderPaginador()}
          </>
        )}
      </section>

      <UsuarioModal
        isOpen={modalOpen}
        submitting={savingUser}
        roles={roles}
        usuario={editingUsuario}
        onClose={cerrarModalUsuario}
        onSave={handleGuardarUsuario}
      />
    </div>
  );
}