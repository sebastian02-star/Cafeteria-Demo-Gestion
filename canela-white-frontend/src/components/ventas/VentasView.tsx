import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { ventaService } from '../../services/ventaService';
import type { SessionUser } from '../../services/authService';
import type {
  MetodoPago,
  Venta,
  VentaCreateDTO,
} from '../../types/venta';
import { VentaAnularModal, VentaDetalleModal } from './VentaModales';

interface ProductoPOS {
  id: number;
  categoriaId: number;
  categoriaNombre?: string;
  nombre: string;
  precio: number;
  activo: boolean;
}

interface CategoriaPOS {
  id: number;
  nombre: string;
}

interface CarritoItem {
  producto: ProductoPOS;
  cantidad: number;
  nota: string;
}

interface VentasViewProps {
  user: SessionUser;
}

const METODOS_PAGO: MetodoPago[] = ['EFECTIVO', 'TARJETA', 'YAPE', 'PLIN'];

function formatMoney(value: number): string {
  return `S/ ${Number(value || 0).toFixed(2)}`;
}

function formatDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object') {
    const anyErr = err as {
      response?: { data?: { mensaje?: string; message?: string; error?: string } };
      message?: string;
    };
    return (
      anyErr.response?.data?.mensaje ||
      anyErr.response?.data?.message ||
      anyErr.response?.data?.error ||
      anyErr.message ||
      fallback
    );
  }
  return fallback;
}

export function VentasView({ user }: VentasViewProps) {
  const [productos, setProductos] = useState<ProductoPOS[]>([]);
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filtros catálogo POS
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState<number | 'TODAS'>('TODAS');

  // Estado carrito y cobro
  const [carrito, setCarrito] = useState<CarritoItem[]>([]);
  const [nombreCliente, setNombreCliente] = useState('');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('EFECTIVO');
  const [montoRecibidoInput, setMontoRecibidoInput] = useState('');
  const [registrando, setRegistrando] = useState(false);

  // Modales historial
  const [ventaDetalle, setVentaDetalle] = useState<Venta | null>(null);
  const [ventaAnular, setVentaAnular] = useState<Venta | null>(null);
  const [motivoAnulacion, setMotivoAnulacion] = useState('');
  const [dineroDevueltoAnulacion, setDineroDevueltoAnulacion] = useState<boolean | null>(null);
  const [detalleIncidenciaAnulacion, setDetalleIncidenciaAnulacion] = useState('');
  const [errorModalAnulacion, setErrorModalAnulacion] = useState<string | null>(null);
  const [anulando, setAnulando] = useState(false);

  const cargarTodo = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, ventasList] = await Promise.all([
        api.get('/api/productos', { params: { soloActivos: true } }),
        ventaService.listarRecientes(30),
      ]);

      const prodsData = Array.isArray(prodRes.data) ? prodRes.data : [];
      setProductos(prodsData.filter((p: ProductoPOS) => p.activo));
      setVentas(ventasList);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo cargar el módulo de ventas.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargarTodo();
  }, [cargarTodo]);

  const categorias = useMemo<CategoriaPOS[]>(() => {
    const map = new Map<number, string>();
    for (const p of productos) {
      if (!map.has(p.categoriaId)) {
        map.set(p.categoriaId, p.categoriaNombre || `Categoría #${p.categoriaId}`);
      }
    }
    return Array.from(map.entries()).map(([id, nombre]) => ({ id, nombre }));
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      const matchCat = categoriaFiltro === 'TODAS' || p.categoriaId === categoriaFiltro;
      const matchText = !q || p.nombre.toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [productos, busqueda, categoriaFiltro]);

  const totalConIgv = useMemo(() => {
    const sum = carrito.reduce(
      (acc, item) => acc + Number(item.producto.precio) * item.cantidad,
      0
    );
    return Math.round(sum * 100) / 100;
  }, [carrito]);

  const subtotalSinIgv = useMemo(
    () => Math.round((totalConIgv / 1.18) * 100) / 100,
    [totalConIgv]
  );

  const igvCalculado = useMemo(
    () => Math.round((totalConIgv - subtotalSinIgv) * 100) / 100,
    [totalConIgv, subtotalSinIgv]
  );

  const montoRecibidoNum = useMemo(() => {
    if (metodoPago !== 'EFECTIVO') return totalConIgv;
    const parsed = Number.parseFloat(montoRecibidoInput);
    return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : 0;
  }, [metodoPago, montoRecibidoInput, totalConIgv]);

  const vuelto = useMemo(() => {
    if (metodoPago !== 'EFECTIVO') return 0;
    const diff = montoRecibidoNum - totalConIgv;
    return diff > 0 ? Math.round(diff * 100) / 100 : 0;
  }, [metodoPago, montoRecibidoNum, totalConIgv]);

  const agregarAlCarrito = (producto: ProductoPOS) => {
    setSuccessMsg(null);
    setError(null);
    setCarrito((prev) => {
      const idx = prev.findIndex((i) => i.producto.id === producto.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], cantidad: copy[idx].cantidad + 1 };
        return copy;
      }
      return [...prev, { producto, cantidad: 1, nota: '' }];
    });
  };

  const actualizarCantidad = (productoId: number, delta: number) => {
    setCarrito((prev) =>
      prev
        .map((item) =>
          item.producto.id === productoId
            ? { ...item, cantidad: item.cantidad + delta }
            : item
        )
        .filter((item) => item.cantidad > 0)
    );
  };

  const actualizarNota = (productoId: number, nota: string) => {
    setCarrito((prev) =>
      prev.map((item) =>
        item.producto.id === productoId ? { ...item, nota: nota.slice(0, 120) } : item
      )
    );
  };

  const quitarItem = (productoId: number) => {
    setCarrito((prev) => prev.filter((item) => item.producto.id !== productoId));
  };

  const handleRegistrarVenta = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (carrito.length === 0) {
      setError('Agrega al menos un producto al ticket antes de cobrar.');
      return;
    }

    if (metodoPago === 'EFECTIVO' && montoRecibidoNum < totalConIgv) {
      setError('El monto recibido en efectivo es menor al total a pagar.');
      return;
    }

    const clienteLimpio = nombreCliente.trim();
    if (clienteLimpio.length > 60) {
      setError('El nombre del cliente no debe superar los 60 caracteres.');
      return;
    }

    const payload: VentaCreateDTO = {
      ...(clienteLimpio ? { nombreCliente: clienteLimpio } : {}),
      metodoPago,
      montoRecibido: metodoPago === 'EFECTIVO' ? montoRecibidoNum : totalConIgv,
      items: carrito.map((item) => ({
        productoId: item.producto.id,
        cantidad: item.cantidad,
        ...(item.nota.trim() ? { nota: item.nota.trim() } : {}),
      })),
    };

    setRegistrando(true);
    try {
      const creada = await ventaService.registrar(payload);
      setCarrito([]);
      setNombreCliente('');
      setMontoRecibidoInput('');
      setMetodoPago('EFECTIVO');
      setSuccessMsg(`Venta #${creada.id} registrada correctamente por ${formatMoney(creada.total)}.`);
      setVentaDetalle(creada);
      const actualizadas = await ventaService.listarRecientes(30);
      setVentas(actualizadas);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo registrar la venta.'));
    } finally {
      setRegistrando(false);
    }
  };

  const handleConfirmarAnulacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ventaAnular) return;

    const motivoLimpio = motivoAnulacion.trim();
    const incidenciaLimpia = detalleIncidenciaAnulacion.trim();

    if (dineroDevueltoAnulacion === null) {
      setErrorModalAnulacion('Debe indicar si se devolvió el dinero al cliente (Sí o No).');
      return;
    }
    if (!motivoLimpio) {
      setErrorModalAnulacion('Debe indicar el motivo de anulación.');
      return;
    }
    if (!incidenciaLimpia) {
      setErrorModalAnulacion('Debe indicar la descripción del problema o qué ocurrió.');
      return;
    }

    setAnulando(true);
    setError(null);
    setErrorModalAnulacion(null);
    try {
      const anulada = await ventaService.anular(ventaAnular.id, {
        motivo: motivoLimpio,
        dineroDevuelto: dineroDevueltoAnulacion,
        detalleIncidencia: incidenciaLimpia,
      });
      setVentas((prev) => prev.map((v) => (v.id === anulada.id ? anulada : v)));
      if (ventaDetalle?.id === anulada.id) {
        setVentaDetalle(anulada);
      }
      setSuccessMsg(`Ticket #${anulada.id} anulado correctamente.`);
      setVentaAnular(null);
      setMotivoAnulacion('');
      setDineroDevueltoAnulacion(null);
      setDetalleIncidenciaAnulacion('');
    } catch (err) {
      setErrorModalAnulacion(extractErrorMessage(err, 'No se pudo anular la venta.'));
    } finally {
      setAnulando(false);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">

      <div>
        <h1 className="h4 fw-bold cw-text-espresso mb-1">
          <i className="bi bi-cash-register me-2" />
          Punto de Venta (POS)
        </h1>
        <p className="cw-text-muted small mb-0">
          Cajero activo: <strong>{String(user.nombre || user.username || 'Usuario')}</strong> · Precios incluyen IGV (18%)
        </p>
      </div>

      {error && (
        <div className="alert alert-danger d-flex align-items-center justify-content-between py-2 mb-0" role="alert">
          <span>
            <i className="bi bi-exclamation-triangle-fill me-2" />
            {error}
          </span>
          <button type="button" className="btn-close btn-sm" onClick={() => setError(null)} />
        </div>
      )}

      {successMsg && (
        <div className="alert alert-success d-flex align-items-center justify-content-between py-2 mb-0" role="alert">
          <span>
            <i className="bi bi-check-circle-fill me-2" />
            {successMsg}
          </span>
          <button type="button" className="btn-close btn-sm" onClick={() => setSuccessMsg(null)} />
        </div>
      )}


      <div className="row g-4">

        <div className="col-12 col-lg-7">
          <div className="card cw-surface border shadow-sm cw-rounded-xl h-100">
            <div className="card-body p-3 p-md-4">
              <div className="row g-2 mb-3">
                <div className="col-12 col-sm-7">
                  <div className="input-group input-group-sm">
                    <span className="input-group-text bg-white">
                      <i className="bi bi-search" />
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Buscar bebida, postre o producto..."
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                    />
                  </div>
                </div>
                <div className="col-12 col-sm-5">
                  <select
                    className="form-select form-select-sm"
                    value={categoriaFiltro}
                    onChange={(e) =>
                      setCategoriaFiltro(
                        e.target.value === 'TODAS' ? 'TODAS' : Number(e.target.value)
                      )
                    }
                  >
                    <option value="TODAS">Todas las categorías</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-5 cw-text-muted">
                  <div className="spinner-border spinner-border-sm me-2" />
                  Cargando productos activos...
                </div>
              ) : productosFiltrados.length === 0 ? (
                <div className="text-center py-5 cw-text-muted small">
                  No se encontraron productos activos con ese filtro.
                </div>
              ) : (
                <div className="row g-2 g-md-3" style={{ maxHeight: '470px', overflowY: 'auto' }}>
                  {productosFiltrados.map((prod) => (
                    <div className="col-6 col-md-4" key={prod.id}>
                      <button
                        type="button"
                        onClick={() => agregarAlCarrito(prod)}
                        className="btn w-100 h-100 text-start p-3 border rounded-3 d-flex flex-column justify-content-between shadow-sm"
                        style={{
                          backgroundColor: '#fffdfb',
                          borderColor: 'var(--cw-crema)',
                        }}
                      >
                        <div>
                          <span className="badge cw-sand-badge mb-2" style={{ fontSize: '0.7rem' }}>
                            {prod.categoriaNombre || `Cat #${prod.categoriaId}`}
                          </span>
                          <div className="fw-semibold cw-text-espresso small">{prod.nombre}</div>
                        </div>
                        <div className="mt-2 pt-2 border-top d-flex justify-content-between align-items-center w-100">
                          <span className="fw-bold" style={{ color: 'var(--cw-canela)' }}>
                            {formatMoney(prod.precio)}
                          </span>
                          <i className="bi bi-plus-circle-fill" style={{ color: 'var(--cw-espresso)' }} />
                        </div>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>


        <div className="col-12 col-lg-5">
          <form onSubmit={handleRegistrarVenta} className="card cw-surface border shadow-sm cw-rounded-xl h-100">
            <div
              className="card-header text-white d-flex justify-content-between align-items-center py-3 px-4"
              style={{ backgroundColor: 'var(--cw-espresso)', borderTopLeftRadius: 'inherit', borderTopRightRadius: 'inherit' }}
            >
              <span className="fw-semibold">
                <i className="bi bi-receipt me-2" />
                Ticket Actual
              </span>
              {carrito.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-light py-0 px-2"
                  onClick={() => setCarrito([])}
                >
                  Vaciar
                </button>
              )}
            </div>

            <div className="card-body p-3 p-md-4 d-flex flex-column justify-content-between gap-3">

              <div style={{ maxHeight: '240px', overflowY: 'auto' }}>
                {carrito.length === 0 ? (
                  <div className="text-center py-4 cw-text-muted small border rounded-3 bg-white">
                    Selecciona productos del panel izquierdo para armar el pedido.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {carrito.map((item) => (
                      <div key={item.producto.id} className="p-2 border rounded-3 bg-white">
                        <div className="d-flex justify-content-between align-items-center gap-2">
                          <div className="small fw-semibold cw-text-espresso">
                            {item.producto.nombre}
                            <div className="cw-text-muted fw-normal" style={{ fontSize: '0.75rem' }}>
                              {formatMoney(item.producto.precio)} c/u
                            </div>
                          </div>

                          <div className="d-flex align-items-center gap-1">
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm py-0 px-2"
                              onClick={() => actualizarCantidad(item.producto.id, -1)}
                            >
                              −
                            </button>
                            <span className="px-2 fw-bold small">{item.cantidad}</span>
                            <button
                              type="button"
                              className="btn btn-outline-secondary btn-sm py-0 px-2"
                              onClick={() => actualizarCantidad(item.producto.id, 1)}
                            >
                              +
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm py-0 px-2 ms-1"
                              onClick={() => quitarItem(item.producto.id)}
                              title="Quitar"
                            >
                              <i className="bi bi-trash" />
                            </button>
                          </div>
                        </div>

                        <div className="d-flex justify-content-between align-items-center gap-2 mt-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Nota (ej. sin lactosa, tibio)"
                            value={item.nota}
                            onChange={(e) => actualizarNota(item.producto.id, e.target.value)}
                          />
                          <span className="fw-bold small text-nowrap cw-text-espresso">
                            {formatMoney(item.producto.precio * item.cantidad)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>


              <div className="border-top pt-3 d-flex flex-column gap-2">
                <div>
                  <label className="form-label small fw-semibold mb-1">
                    Cliente (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    className="form-control form-control-sm"
                    placeholder="Nombre para el pedido"
                    value={nombreCliente}
                    onChange={(e) => setNombreCliente(e.target.value)}
                  />
                </div>

                <div className="row g-2">
                  <div className="col-6">
                    <label className="form-label small fw-semibold mb-1">Método de pago</label>
                    <select
                      className="form-select form-select-sm"
                      value={metodoPago}
                      onChange={(e) => setMetodoPago(e.target.value as MetodoPago)}
                    >
                      {METODOS_PAGO.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-6">
                    <label className="form-label small fw-semibold mb-1">Monto recibido</label>
                    <input
                      type="number"
                      step="0.10"
                      min="0"
                      className="form-control form-control-sm"
                      disabled={metodoPago !== 'EFECTIVO'}
                      placeholder={totalConIgv.toFixed(2)}
                      value={metodoPago === 'EFECTIVO' ? montoRecibidoInput : totalConIgv.toFixed(2)}
                      onChange={(e) => setMontoRecibidoInput(e.target.value)}
                    />
                  </div>
                </div>


                <div className="p-2 rounded-3 bg-white border small mt-1">
                  <div className="d-flex justify-content-between cw-text-muted">
                    <span>Op. Gravada (Subtotal):</span>
                    <span>{formatMoney(subtotalSinIgv)}</span>
                  </div>
                  <div className="d-flex justify-content-between cw-text-muted">
                    <span>IGV (18%):</span>
                    <span>{formatMoney(igvCalculado)}</span>
                  </div>
                  <div className="d-flex justify-content-between fw-bold fs-6 cw-text-espresso border-top pt-1 mt-1">
                    <span>TOTAL A PAGAR:</span>
                    <span>{formatMoney(totalConIgv)}</span>
                  </div>
                  {metodoPago === 'EFECTIVO' && (
                    <div className="d-flex justify-content-between fw-semibold text-success mt-1">
                      <span>Vuelto:</span>
                      <span>{formatMoney(vuelto)}</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn w-100 text-white fw-semibold mt-1"
                  style={{ backgroundColor: 'var(--cw-canela)' }}
                  disabled={registrando || carrito.length === 0}
                >
                  {registrando ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" />
                      Registrando cobro...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check2-circle me-2" />
                      Cobrar {formatMoney(totalConIgv)}
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>


      <div className="card cw-surface border shadow-sm cw-rounded-xl">
        <div className="card-body p-3 p-md-4">
          <h2 className="h6 fw-bold cw-text-espresso mb-3">
            <i className="bi bi-clock-history me-2" />
            Ventas recientes (últimas 30)
          </h2>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 small">
              <thead>
                <tr className="cw-text-muted">
                  <th>Ticket</th>
                  <th>Fecha</th>
                  <th>Método</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th className="text-end">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {ventas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-4 cw-text-muted">
                      Aún no hay ventas registradas.
                    </td>
                  </tr>
                ) : (
                  ventas.map((v) => (
                    <tr key={v.id}>
                      <td className="fw-bold cw-text-espresso">#{v.id}</td>
                      <td>{formatDate(v.fecha)}</td>
                      <td>
                        <span className="badge cw-sand-badge">{v.pago?.metodo || '—'}</span>
                      </td>
                      <td className="fw-semibold">{formatMoney(v.total)}</td>
                      <td>
                        {v.estado === 'PAGADA' ? (
                          <span className="badge bg-success-subtle text-success border border-success-subtle">
                            PAGADA
                          </span>
                        ) : (
                          <span className="badge bg-danger-subtle text-danger border border-danger-subtle">
                            ANULADA
                          </span>
                        )}
                      </td>
                      <td className="text-end">
                        <div className="btn-group btn-group-sm">
                          <button
                            type="button"
                            className="btn btn-outline-secondary"
                            onClick={() => setVentaDetalle(v)}
                          >
                            <i className="bi bi-eye me-1" />
                            Detalle
                          </button>
                          {v.estado === 'PAGADA' && (
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() => {
                                setVentaAnular(v);
                                setMotivoAnulacion('');
                                setDineroDevueltoAnulacion(null);
                                setDetalleIncidenciaAnulacion('');
                                setErrorModalAnulacion(null);
                              }}
                            >
                              <i className="bi bi-x-circle me-1" />
                              Anular
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <VentaDetalleModal
        venta={ventaDetalle}
        formatMoney={formatMoney}
        formatDate={formatDate}
        onClose={() => setVentaDetalle(null)}
      />

      <VentaAnularModal
        venta={ventaAnular}
        motivo={motivoAnulacion}
        dineroDevuelto={dineroDevueltoAnulacion}
        detalleIncidencia={detalleIncidenciaAnulacion}
        errorModal={errorModalAnulacion}
        anulando={anulando}
        formatMoney={formatMoney}
        onMotivoChange={setMotivoAnulacion}
        onDineroDevueltoChange={setDineroDevueltoAnulacion}
        onDetalleIncidenciaChange={setDetalleIncidenciaAnulacion}
        onSubmit={handleConfirmarAnulacion}
        onClose={() => setVentaAnular(null)}
      />
    </div>
  );
}