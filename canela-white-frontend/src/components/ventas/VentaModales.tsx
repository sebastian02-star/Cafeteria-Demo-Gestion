import type { FormEvent } from 'react';
import type { Venta } from '../../types/venta';
import './VentaModales.css';

interface VentaDetalleModalProps {
  venta: Venta | null;
  formatMoney: (value: number) => string;
  formatDate: (iso: string) => string;
  onClose: () => void;
}

interface VentaAnularModalProps {
  venta: Venta | null;
  motivo: string;
  dineroDevuelto: boolean | null;
  detalleIncidencia: string;
  errorModal?: string | null;
  anulando: boolean;
  formatMoney: (value: number) => string;
  onMotivoChange: (value: string) => void;
  onDineroDevueltoChange: (value: boolean) => void;
  onDetalleIncidenciaChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
  onClose: () => void;
}

export function VentaDetalleModal({
  venta,
  formatMoney,
  formatDate,
  onClose,
}: VentaDetalleModalProps) {
  if (!venta) return null;

  return (
    <div
      className="modal d-block cw-venta-backdrop"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content cw-venta-modal-card cw-rounded-xl shadow">
          <div className="modal-header cw-venta-modal-header-espresso">
            <h5 className="modal-title h6 fw-bold mb-0">
              Ticket #{venta.id} · {venta.estado}
            </h5>
            <button
              type="button"
              className="btn-close btn-close-white"
              aria-label="Cerrar"
              onClick={onClose}
            />
          </div>

          <div className="modal-body small">
            <div className="mb-2 cw-text-muted">
              <div>
                <strong>Fecha:</strong> {formatDate(venta.fecha)}
              </div>
              <div>
                <strong>Método de pago:</strong> {venta.pago?.metodo || '—'}
              </div>
              {venta.pago && (
                <div>
                  <strong>Recibido:</strong> {formatMoney(venta.pago.montoRecibido)} ·{' '}
                  <strong>Vuelto:</strong> {formatMoney(venta.pago.vuelto)}
                </div>
              )}
              {venta.estado === 'ANULADA' && (
                <>
                  <div className="text-danger mt-1">
                    <strong>Motivo anulación:</strong> {venta.motivoAnulacion || '—'}
                  </div>
                  {venta.dineroDevuelto !== undefined && venta.dineroDevuelto !== null && (
                    <div className="mt-1">
                      <strong>Dinero devuelto:</strong> {venta.dineroDevuelto ? 'Sí' : 'No'}
                    </div>
                  )}
                  {venta.detalleIncidencia && (
                    <div className="mt-1">
                      <strong>Incidencia:</strong> {venta.detalleIncidencia}
                    </div>
                  )}
                </>
              )}
            </div>

            <table className="table table-sm border-top mb-2">
              <thead>
                <tr>
                  <th>Cant.</th>
                  <th>Producto</th>
                  <th className="text-end">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {venta.detalles.map((d) => (
                  <tr key={d.id}>
                    <td>{d.cantidad}</td>
                    <td>
                      {d.productoNombre}
                      {d.nota && (
                        <div className="cw-text-muted fst-italic">Nota: {d.nota}</div>
                      )}
                    </td>
                    <td className="text-end">{formatMoney(d.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-top pt-2 text-end">
              <div className="cw-text-muted">
                Subtotal: {formatMoney(venta.subtotal)}
              </div>
              <div className="cw-text-muted">
                IGV ({venta.igvPorcentaje}%): {formatMoney(venta.igv)}
              </div>
              <div className="fw-bold fs-6 cw-text-espresso">
                Total: {formatMoney(venta.total)}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn cw-venta-btn-cancel btn-sm"
              onClick={onClose}
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function VentaAnularModal({
  venta,
  motivo,
  dineroDevuelto,
  detalleIncidencia,
  errorModal,
  anulando,
  formatMoney,
  onMotivoChange,
  onDineroDevueltoChange,
  onDetalleIncidenciaChange,
  onSubmit,
  onClose,
}: VentaAnularModalProps) {
  if (!venta) return null;

  return (
    <div
      className="modal d-block cw-venta-backdrop"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-dialog-centered">
        <form
          onSubmit={onSubmit}
          className="modal-content cw-venta-modal-card cw-rounded-xl shadow"
        >
          <div className="modal-header cw-venta-modal-header-danger">
            <h5 className="modal-title h6 fw-bold mb-0">
              Anular Ticket #{venta.id}
            </h5>
            <button
              type="button"
              className="btn-close btn-close-white"
              aria-label="Cerrar"
              onClick={onClose}
              disabled={anulando}
            />
          </div>

          <div className="modal-body small">
            <p className="mb-3">
              Vas a anular el ticket <strong>#{venta.id}</strong> por{' '}
              <strong>{formatMoney(venta.total)}</strong>. Esta acción no se puede deshacer.
            </p>

            {errorModal && (
              <div className="alert alert-danger py-2 mb-3" role="alert">
                {errorModal}
              </div>
            )}

            <div className="mb-3">
              <label className="form-label fw-semibold d-block">
                ¿Se devolvió el dinero al cliente? *
              </label>
              <div className="d-flex gap-4">
                <div className="form-check">
                  <input
                    id="ventaDevSi"
                    type="radio"
                    name="ventaDineroDevuelto"
                    className="form-check-input"
                    checked={dineroDevuelto === true}
                    onChange={() => onDineroDevueltoChange(true)}
                  />
                  <label htmlFor="ventaDevSi" className="form-check-label">
                    Sí
                  </label>
                </div>
                <div className="form-check">
                  <input
                    id="ventaDevNo"
                    type="radio"
                    name="ventaDineroDevuelto"
                    className="form-check-input"
                    checked={dineroDevuelto === false}
                    onChange={() => onDineroDevueltoChange(false)}
                  />
                  <label htmlFor="ventaDevNo" className="form-check-label">
                    No
                  </label>
                </div>
              </div>
              {dineroDevuelto === true && (
                <div className="form-text">
                  Se registró que SÍ se devolvió el dinero (no cuenta como ingreso en caja).
                </div>
              )}
              {dineroDevuelto === false && (
                <div className="form-text">
                  Se registró que NO se devolvió el dinero al cliente.
                </div>
              )}
            </div>

            <div className="mb-3">
              <label htmlFor="motivoAnulacionInput" className="form-label fw-semibold">
                Motivo de anulación *
              </label>
              <input
                id="motivoAnulacionInput"
                type="text"
                className="form-control form-control-sm"
                required
                maxLength={200}
                placeholder="Ej. Error en digitación de productos o cambio de pedido..."
                value={motivo}
                onChange={(e) => onMotivoChange(e.target.value)}
              />
            </div>

            <div className="mb-1">
              <label htmlFor="detalleIncidenciaInput" className="form-label fw-semibold">
                Descripción del problema o qué ocurrió *
              </label>
              <textarea
                id="detalleIncidenciaInput"
                className="form-control form-control-sm"
                rows={3}
                required
                maxLength={300}
                placeholder="Describe qué sucedió con el pedido o el cobro..."
                value={detalleIncidencia}
                onChange={(e) => onDetalleIncidenciaChange(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn cw-venta-btn-cancel btn-sm"
              onClick={onClose}
              disabled={anulando}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn cw-venta-btn-confirm-danger btn-sm"
              disabled={anulando}
            >
              {anulando ? 'Anulando...' : 'Confirmar anulación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}