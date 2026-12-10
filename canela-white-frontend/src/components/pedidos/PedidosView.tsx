import { useCallback, useEffect, useState } from 'react';
import type { SessionUser } from '../../services/authService';
import {
  comandaService,
  type ActualizarPedidoDTO,
  type CambiarEstadoComandaDTO,
  type ComandaDTO,
} from '../../services/comandaService';

interface PedidosViewProps {
  user: SessionUser;
}

interface ItemEditable {
  productoId: number;
  productoNombre: string;
  cantidad: number;
  nota: string;
}

function formatHour(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString('es-PE', {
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

export function PedidosView({ user }: PedidosViewProps) {
  const [comandas, setComandas] = useState<ComandaDTO[]>([]);
  const [todas, setTodas] = useState(false);
  const [loading, setLoading] = useState(true);
  const [procesandoId, setProcesandoId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal editar pedido (solo en PENDIENTE)
  const [editando, setEditando] = useState<ComandaDTO | null>(null);
  const [nombreClienteEdit, setNombreClienteEdit] = useState('');
  const [itemsEdit, setItemsEdit] = useState<ItemEditable[]>([]);
  const [modalError, setModalError] = useState<string | null>(null);

  // Modal cancelar comanda (Sí/No devolución + descripción obligatoria)
  const [cancelando, setCancelando] = useState<ComandaDTO | null>(null);
  const [dineroDevuelto, setDineroDevuelto] = useState<boolean | null>(null);
  const [detalleIncidencia, setDetalleIncidencia] = useState('');

  const cargarCola = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await comandaService.listar(todas);
      setComandas(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo cargar la cola de pedidos.'));
    } finally {
      setLoading(false);
    }
  }, [todas]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargarCola();
  }, [cargarCola]);

  const abrirEdicion = (cmd: ComandaDTO) => {
    setModalError(null);
    setEditando(cmd);
    setNombreClienteEdit(cmd.nombreCliente ?? '');
    setItemsEdit(
      cmd.items.map((it) => ({
        productoId: it.productoId,
        productoNombre: it.productoNombre,
        cantidad: it.cantidad,
        nota: it.nota ?? '',
      }))
    );
  };

  const handleGuardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editando) return;

    if (editando.estado !== 'PENDIENTE') {
      setModalError('Solo se puede actualizar el pedido mientras esté en PENDIENTE.');
      return;
    }
    if (itemsEdit.length === 0) {
      setModalError('Debe mantener al menos un producto en el pedido.');
      return;
    }

    const payload: ActualizarPedidoDTO = {
      nombreCliente: nombreClienteEdit.trim() || null,
      items: itemsEdit.map((it) => ({
        productoId: it.productoId,
        cantidad: Math.max(1, it.cantidad),
        nota: it.nota.trim() || null,
      })),
    };

    try {
      setProcesandoId(editando.id);
      setModalError(null);
      await comandaService.actualizarPedido(editando.id, payload);
      setEditando(null);
      setSuccessMsg(`Pedido #${editando.id} actualizado.`);
      await cargarCola();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'No se pudo actualizar el pedido.'));
    } finally {
      setProcesandoId(null);
    }
  };

  const handleEstadoDirecto = async (
    cmd: ComandaDTO,
    estado: 'EN_PREPARACION' | 'ENTREGADA'
  ) => {
    try {
      setProcesandoId(cmd.id);
      setError(null);
      setSuccessMsg(null);
      await comandaService.actualizarEstado(cmd.id, { estado });
      setSuccessMsg(`Pedido #${cmd.id} cambió a ${estado}.`);
      await cargarCola();
    } catch (err) {
      setError(extractErrorMessage(err, 'No se pudo cambiar el estado del pedido.'));
    } finally {
      setProcesandoId(null);
    }
  };

  const abrirCancelacion = (cmd: ComandaDTO) => {
    setModalError(null);
    setCancelando(cmd);
    setDineroDevuelto(null);
    setDetalleIncidencia('');
  };

  const handleConfirmarCancelacion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelando) return;

    if (dineroDevuelto === null) {
      setModalError('Indica si se devolvió el dinero al cliente (Sí o No).');
      return;
    }
    if (!detalleIncidencia.trim()) {
      setModalError('La descripción del problema o qué ocurrió es obligatoria.');
      return;
    }

    const payload: CambiarEstadoComandaDTO = {
      estado: 'CANCELADA',
      dineroDevuelto,
      detalleIncidencia: detalleIncidencia.trim(),
    };

    try {
      setProcesandoId(cancelando.id);
      setModalError(null);
      await comandaService.actualizarEstado(cancelando.id, payload);
      setCancelando(null);
      setSuccessMsg(`Pedido #${cancelando.id} cancelado.`);
      await cargarCola();
    } catch (err) {
      setModalError(extractErrorMessage(err, 'No se pudo cancelar el pedido.'));
    } finally {
      setProcesandoId(null);
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <h1 className="h4 fw-bold cw-text-espresso mb-1">
            <i className="bi bi-cup-hot me-2" />
            Pedidos / Cola de Preparación
          </h1>
          <p className="cw-text-muted small mb-0">
            Operador: <strong>{String(user.nombre || user.username || 'Usuario')}</strong> ·
            Edición habilitada solo en <strong>PENDIENTE</strong>
          </p>
        </div>

        <div className="d-flex align-items-center gap-3">
          <div className="form-check small mb-0">
            <input
              id="ver-todas-comandas"
              type="checkbox"
              className="form-check-input"
              checked={todas}
              onChange={(e) => setTodas(e.target.checked)}
            />
            <label className="form-check-label" htmlFor="ver-todas-comandas">
              Mostrar entregadas y canceladas
            </label>
          </div>

          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => void cargarCola()}
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-1" />
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger py-2 mb-0" role="alert">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="alert alert-success py-2 mb-0" role="alert">
          {successMsg}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5 cw-text-muted">Cargando cola de pedidos...</div>
      ) : comandas.length === 0 ? (
        <div className="card cw-surface border shadow-sm cw-rounded-xl">
          <div className="card-body p-4 text-center cw-text-muted">
            No hay pedidos en la cola.
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {comandas.map((cmd, idx) => {
            const ocupada = procesandoId === cmd.id;
            const puedeEditar = cmd.estado === 'PENDIENTE';
            const puedePreparar = cmd.estado === 'PENDIENTE';
            const puedeEntregar = cmd.estado === 'EN_PREPARACION';
            const puedeCancelar =
              cmd.estado === 'PENDIENTE' || cmd.estado === 'EN_PREPARACION';

            return (
              <div className="col-12 col-md-6 col-xl-4" key={cmd.id}>
                <div className="card cw-surface border shadow-sm cw-rounded-xl h-100">
                  <div className="card-body p-3 d-flex flex-column justify-content-between gap-3">
                    <div>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <span className="fw-bold cw-text-espresso">
                          #{idx + 1} · Pedido #{cmd.id} (Ticket #{cmd.ventaId})
                        </span>
                        <span className="badge cw-sand-badge">{cmd.estado}</span>
                      </div>

                      <div className="small cw-text-muted mb-2">
                        Hora: <strong>{formatHour(cmd.fechaCreacion)}</strong>
                        {cmd.nombreCliente ? ` · Cliente: ${cmd.nombreCliente}` : ''}
                      </div>

                      <ul className="list-unstyled mb-2 small">
                        {cmd.items.map((it) => (
                          <li key={it.detalleId} className="mb-1">
                            <strong>{it.cantidad}x</strong> {it.productoNombre}
                            {it.nota && (
                              <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                                Nota: {it.nota}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>

                      {cmd.estado === 'EN_PREPARACION' && (
                        <div className="small text-muted">
                          En preparación: ya no se puede editar el pedido.
                        </div>
                      )}

                      {cmd.estado === 'CANCELADA' && (
                        <div className="p-2 rounded bg-white border small mt-2">
                          <div>
                            <strong>Dinero devuelto:</strong>{' '}
                            {cmd.dineroDevuelto ? 'Sí' : 'No'}
                          </div>
                          {cmd.detalleIncidencia && (
                            <div>
                              <strong>Problema:</strong> {cmd.detalleIncidencia}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="d-flex flex-wrap gap-2 pt-2 border-top">
                      {puedeEditar && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          disabled={ocupada}
                          onClick={() => abrirEdicion(cmd)}
                        >
                          Actualizar pedido
                        </button>
                      )}

                      {puedePreparar && (
                        <button
                          type="button"
                          className="btn btn-sm text-white"
                          style={{ backgroundColor: 'var(--cw-canela)' }}
                          disabled={ocupada}
                          onClick={() => void handleEstadoDirecto(cmd, 'EN_PREPARACION')}
                        >
                          En preparación
                        </button>
                      )}

                      {puedeEntregar && (
                        <button
                          type="button"
                          className="btn btn-sm btn-success"
                          disabled={ocupada}
                          onClick={() => void handleEstadoDirecto(cmd, 'ENTREGADA')}
                        >
                          Entregado
                        </button>
                      )}

                      {puedeCancelar && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          disabled={ocupada}
                          onClick={() => abrirCancelacion(cmd)}
                        >
                          Cancelado
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Editar Pedido (solo PENDIENTE) */}
      {editando && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <form onSubmit={handleGuardarEdicion} className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Actualizar pedido #{editando.id}</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setEditando(null)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                {modalError && (
                  <div className="alert alert-danger py-2 mb-0 small">{modalError}</div>
                )}

                <div>
                  <label className="form-label small fw-semibold">Cliente</label>
                  <input
                    type="text"
                    maxLength={60}
                    className="form-control form-control-sm"
                    value={nombreClienteEdit}
                    onChange={(e) => setNombreClienteEdit(e.target.value)}
                  />
                </div>

                {itemsEdit.map((it, idx) => (
                  <div key={`${it.productoId}-${idx}`} className="border rounded p-2">
                    <div className="fw-semibold small mb-2">{it.productoNombre}</div>
                    <div className="row g-2 align-items-center">
                      <div className="col-4">
                        <input
                          type="number"
                          min={1}
                          className="form-control form-control-sm"
                          value={it.cantidad}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value) || 1);
                            setItemsEdit((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, cantidad: val } : row
                              )
                            );
                          }}
                        />
                      </div>
                      <div className="col-5">
                        <input
                          type="text"
                          maxLength={120}
                          placeholder="Nota"
                          className="form-control form-control-sm"
                          value={it.nota}
                          onChange={(e) => {
                            const val = e.target.value;
                            setItemsEdit((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, nota: val } : row
                              )
                            );
                          }}
                        />
                      </div>
                      <div className="col-3 text-end">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => {
                            if (itemsEdit.length <= 1) {
                              setModalError('Debe quedar al menos 1 producto.');
                              return;
                            }
                            setItemsEdit((prev) => prev.filter((_, i) => i !== idx));
                          }}
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditando(null)}
                >
                  Cerrar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={procesandoId === editando.id}
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cancelar Comanda */}
      {cancelando && (
        <div className="modal d-block" style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <form onSubmit={handleConfirmarCancelacion} className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Cancelar pedido #{cancelando.id}</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setCancelando(null)}
                />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                {modalError && (
                  <div className="alert alert-danger py-2 mb-0 small">{modalError}</div>
                )}

                <div>
                  <label className="form-label small fw-semibold d-block">
                    ¿Se devolvió el dinero al cliente? *
                  </label>
                  <div className="d-flex gap-3">
                    <div className="form-check">
                      <input
                        id="dev-si"
                        type="radio"
                        name="devolucion"
                        className="form-check-input"
                        checked={dineroDevuelto === true}
                        onChange={() => setDineroDevuelto(true)}
                      />
                      <label className="form-check-label small" htmlFor="dev-si">
                        Sí
                      </label>
                    </div>
                    <div className="form-check">
                      <input
                        id="dev-no"
                        type="radio"
                        name="devolucion"
                        className="form-check-input"
                        checked={dineroDevuelto === false}
                        onChange={() => setDineroDevuelto(false)}
                      />
                      <label className="form-check-label small" htmlFor="dev-no">
                        No
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="form-label small fw-semibold">
                    Descripción del problema o qué ocurrió *
                  </label>
                  <textarea
                    rows={3}
                    maxLength={300}
                    className="form-control form-control-sm"
                    value={detalleIncidencia}
                    onChange={(e) => setDetalleIncidencia(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setCancelando(null)}
                >
                  Volver
                </button>
                <button
                  type="submit"
                  className="btn btn-danger btn-sm"
                  disabled={procesandoId === cancelando.id}
                >
                  Confirmar cancelación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}