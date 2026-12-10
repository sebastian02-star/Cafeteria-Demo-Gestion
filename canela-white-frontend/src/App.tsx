import { useMemo, useState } from 'react';
import { LoginForm } from './components/login/LoginForm';
import { CatalogoView } from './components/catalogo/CatalogoView';
import { PedidosView } from './components/pedidos/PedidosView';
import { UsuariosView } from './components/usuarios/UsuariosView';
import { VentasView } from './components/ventas/VentasView';
import { InventarioView } from './components/inventario/InventarioView';
import { ClientesView } from './components/cliente/ClientesView';
import { ComprobantesView } from './components/comprobantes/ComprobantesView';
import { APP_ROUTES, type RouteKey } from './routes/appRoutes';
import {
  getStoredToken,
  getStoredUser,
  logout,
  type SessionUser,
} from './services/authService';

type ActiveModule = RouteKey;

function normalizeRole(role: unknown): string {
  return typeof role === 'string' ? role.trim().toUpperCase() : '';
}

function getDefaultModuleForRole(role: string): ActiveModule {
  if (role === 'BARISTA') {
    return 'pedidos';
  }
  return 'catalogo';
}

export function App() {
  const [user, setUser] = useState<SessionUser | null>(() => {
    const token = getStoredToken();
    return token ? getStoredUser() ?? { username: 'Usuario' } : null;
  });
  const [activeModule, setActiveModule] = useState<ActiveModule>(() => {
    const token = getStoredToken();
    const currentRole = token ? normalizeRole(getStoredUser()?.rol) : '';
    return getDefaultModuleForRole(currentRole);
  });
  const [menuOpen, setMenuOpen] = useState(false);

  const userRole = normalizeRole(user?.rol);

  const visibleRoutes = useMemo(() => {
    return APP_ROUTES.filter((route) => {
      if (!route.roles || route.roles.length === 0) return true;
      return route.roles.includes(userRole);
    });
  }, [userRole]);

  const safeActiveModule: ActiveModule = useMemo(() => {
    const fallback = getDefaultModuleForRole(userRole);
    if (activeModule === 'usuarios' && userRole !== 'SUPERADMIN') {
      return fallback;
    }
    if (activeModule === 'ventas' && userRole !== 'SUPERADMIN' && userRole !== 'ADMIN') {
      return fallback;
    }
    if (activeModule === 'inventario' && userRole !== 'SUPERADMIN' && userRole !== 'ADMIN') {
      return fallback;
    }
    if (activeModule === 'clientes' && userRole !== 'SUPERADMIN' && userRole !== 'ADMIN') {
      return fallback;
    }
    if (activeModule === 'comprobantes' && userRole !== 'SUPERADMIN' && userRole !== 'ADMIN') {
      return fallback;
    }
    if (
      activeModule === 'pedidos' &&
      userRole !== 'BARISTA' &&
      userRole !== 'ADMIN' &&
      userRole !== 'SUPERADMIN'
    ) {
      return fallback;
    }
    return activeModule;
  }, [activeModule, userRole]);

  const handleLogout = () => {
    logout();
    setUser(null);
    setActiveModule('catalogo');
    setMenuOpen(false);
  };

  if (!user) {
    return (
      <LoginForm
        onSuccess={(loggedUser) => {
          const loggedRole = normalizeRole(loggedUser?.rol);
          setUser(loggedUser);
          setActiveModule(getDefaultModuleForRole(loggedRole));
        }}
      />
    );
  }

  return (
    <div className="min-vh-100 d-flex flex-column">
      {/* Barra superior con menú hamburguesa responsivo */}
      <nav
        className="navbar navbar-expand-lg navbar-dark shadow-sm sticky-top"
        style={{ backgroundColor: 'var(--cw-espresso)' }}
      >
        <div className="container-fluid px-3 px-lg-4">
          <a
            className="navbar-brand fw-bold d-flex align-items-center gap-2"
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              setActiveModule(getDefaultModuleForRole(userRole));
              setMenuOpen(false);
            }}
          >
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-circle"
              style={{
                width: '34px',
                height: '34px',
                backgroundColor: 'var(--cw-canela)',
                color: '#fffdfb',
              }}
            >
              <i className="bi bi-cup-hot-fill" />
            </span>
            <span>Canela White</span>
          </a>

          <button
            className="navbar-toggler border-0"
            type="button"
            aria-expanded={menuOpen}
            aria-label="Alternar navegación"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`}>
            <ul className="navbar-nav me-auto my-2 my-lg-0 gap-1">
              {visibleRoutes.map((route) => (
                <li className="nav-item" key={route.key}>
                  <button
                    type="button"
                    className={`nav-link btn btn-link text-start px-3 cw-nav-pill ${
                      safeActiveModule === route.key ? 'active fw-semibold' : ''
                    }`}
                    onClick={() => {
                      setActiveModule(route.key);
                      setMenuOpen(false);
                    }}
                  >
                    <i className={`bi ${route.icon} me-2`} />
                    {route.label}
                  </button>
                </li>
              ))}
            </ul>

            <div className="d-flex flex-column flex-lg-row align-items-lg-center gap-2 pt-2 pt-lg-0 border-top border-light border-opacity-25 border-lg-0">
              <div className="text-white small">
                <i className="bi bi-person-circle me-1" />
                <span className="fw-semibold">
                  {String(user.nombre || user.username || 'Usuario')}
                </span>
                {user.rol && (
                  <span
                    className="badge ms-2"
                    style={{ backgroundColor: 'var(--cw-crema)', color: 'var(--cw-ink)' }}
                  >
                    {String(user.rol)}
                  </span>
                )}
              </div>

              <button
                type="button"
                className="btn btn-outline-light btn-sm"
                onClick={handleLogout}
              >
                <i className="bi bi-box-arrow-right me-1" />
                Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      </nav>


      <main className="container-fluid px-3 px-lg-4 py-4 flex-grow-1" style={{ maxWidth: '1440px' }}>
        {safeActiveModule === 'catalogo' && <CatalogoView user={user} />}
        {safeActiveModule === 'pedidos' && <PedidosView user={user} />}
        {safeActiveModule === 'ventas' && <VentasView user={user} />}
        {safeActiveModule === 'inventario' &&
          (userRole === 'SUPERADMIN' || userRole === 'ADMIN') && (
            <InventarioView user={user} />
          )}
        {safeActiveModule === 'clientes' &&
          (userRole === 'SUPERADMIN' || userRole === 'ADMIN') && (
            <ClientesView />
          )}
        {safeActiveModule === 'comprobantes' &&
          (userRole === 'SUPERADMIN' || userRole === 'ADMIN') && (
            <ComprobantesView />
          )}
        {safeActiveModule === 'usuarios' && <UsuariosView user={user} />}
      </main>
    </div>
  );
}

export default App;