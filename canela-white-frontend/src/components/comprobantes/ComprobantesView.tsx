import React, { useEffect, useMemo, useState } from 'react';
import {
  comprobanteService,
  type ComprobanteItemRequest,
  type ComprobanteResponse,
  type DetalleVentaPendienteResponse,
  type FormatoSalida,
  type TipoComprobante,
} from '../../services/comprobanteService';
import { ventaService } from '../../services/ventaService';
import type { Venta } from '../../types/venta';
import {
  SelectorClienteComprobante,
  type DatosClienteFormulario,
} from '../cliente/SelectorClienteComprobante';
import './ComprobantesView.css';

const CLIENTE_INICIAL: DatosClienteFormulario = {
  clienteId: null,
  tipoCliente: 'PERSONA_NATURAL',
  tipoDocumento: 'DNI',
  numeroDocumento: '',
  nombres: '',
  apellidos: '',
  razonSocial: '',
  direccion: '',
};

const POR_PAGINA = 5;

function formatearMoneda(monto: number | string | null | undefined): string {
  const num = Number(monto ?? 0);
  return `S/ ${num.toFixed(2)}`;
}

function escaparCsv(valor: unknown): string {
  const texto = String(valor ?? '').replace(/"/g, '""');
  return `"${texto}"`;
}

export const ComprobantesView: React.FC = () => {
  const [plantillaActiva, setPlantillaActiva] = useState<'EMISION' | 'EMITIDOS'>('EMISION');

  const [ventas, setVentas] = useState<Venta[]>([]);
  const [ventaIdSeleccionada, setVentaIdSeleccionada] = useState<number | ''>('');
  const [pendientes, setPendientes] = useState<DetalleVentaPendienteResponse[]>([]);
  const [cantidadesPorDetalle, setCantidadesPorDetalle] = useState<Record<number, number>>({});

  const [tipoComprobante, setTipoComprobante] = useState<TipoComprobante>('TICKET');
  const [formatoSalida, setFormatoSalida] = useState<FormatoSalida>('TICKETERA');
  const [clienteForm, setClienteForm] = useState<DatosClienteFormulario>(CLIENTE_INICIAL);

  const [comprobantes, setComprobantes] = useState<ComprobanteResponse[]>([]);
  const [comprobanteActivo, setComprobanteActivo] = useState<ComprobanteResponse | null>(null);

  const [modoImpresion, setModoImpresion] = useState<'COMPROBANTE' | 'LISTADO'>('COMPROBANTE');
  const [paginaActual, setPaginaActual] = useState(1);

  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [cargandoDetalleVenta, setCargandoDetalleVenta] = useState(false);
  const [emitiendo, setEmitiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensajeOk, setMensajeOk] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    const cargarBase = async () => {
      setCargandoInicial(true);
      setError(null);
      try {
        const [listaVentas, listaComprobantes] = await Promise.all([
          ventaService.listarRecientes(50),
          comprobanteService.listarRecientes(100),
        ]);
        if (!activo) return;

        const ventasPagadas = listaVentas.filter(
          (v) => String(v.estado || '').toUpperCase() === 'PAGADA'
        );
        setVentas(ventasPagadas);
        setComprobantes(listaComprobantes);

        if (ventasPagadas.length > 0) {
          setVentaIdSeleccionada(ventasPagadas[0].id);
        }
      } catch {
        if (activo) {
          setError('No se pudo cargar las ventas o comprobantes.');
        }
      } finally {
        if (activo) {
          setCargandoInicial(false);
        }
      }
    };

    cargarBase();
    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (!ventaIdSeleccionada) {
      return;
    }

    let activo = true;
    const cargarPendientes = async () => {
      setCargandoDetalleVenta(true);
      try {
        const items = await comprobanteService.listarPendientesPorVenta(Number(ventaIdSeleccionada));
        if (!activo) return;

        setPendientes(items);
        const iniciales: Record<number, number> = {};
        for (const item of items) {
          iniciales[item.detalleVentaId] = item.cantidadDisponible;
        }
        setCantidadesPorDetalle(iniciales);
      } catch {
        if (activo) {
          setError('No se pudo consultar el saldo pendiente de la venta.');
        }
      } finally {
        if (activo) {
          setCargandoDetalleVenta(false);
        }
      }
    };

    cargarPendientes();
    return () => {
      activo = false;
    };
  }, [ventaIdSeleccionada]);

  const totalPaginas = Math.max(1, Math.ceil(comprobantes.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas);

  const comprobantesPaginados = useMemo(() => {
    const inicio = (paginaSegura - 1) * POR_PAGINA;
    return comprobantes.slice(inicio, inicio + POR_PAGINA);
  }, [comprobantes, paginaSegura]);

  const cambiarTipoComprobante = (nuevoTipo: TipoComprobante) => {
    setTipoComprobante(nuevoTipo);
    if (nuevoTipo === 'FACTURA') {
      setClienteForm((prev) => ({
        ...prev,
        clienteId: null,
        tipoCliente: 'CORPORATIVO',
        tipoDocumento: 'RUC',
        nombres: '',
        apellidos: '',
      }));
    } else if (clienteForm.tipoCliente === 'CORPORATIVO') {
      setClienteForm((prev) => ({
        ...prev,
        clienteId: null,
        tipoCliente: 'PERSONA_NATURAL',
        tipoDocumento: 'DNI',
        razonSocial: '',
      }));
    }
  };

  const cambiarCantidadItem = (detalleVentaId: number, disponible: number, valorStr: string) => {
    const parsed = parseInt(valorStr, 10);
    const segura = Number.isNaN(parsed)
      ? 0
      : Math.max(0, Math.min(disponible, parsed));

    setCantidadesPorDetalle((prev) => ({
      ...prev,
      [detalleVentaId]: segura,
    }));
  };

  const seleccionParcialCalculada = useMemo(() => {
    let total = 0;
    const itemsPayload: ComprobanteItemRequest[] = [];

    for (const item of pendientes) {
      const cant = cantidadesPorDetalle[item.detalleVentaId] ?? 0;
      if (cant > 0 && item.cantidadDisponible > 0) {
        const cantValida = Math.min(cant, item.cantidadDisponible);
        itemsPayload.push({
          detalleVentaId: item.detalleVentaId,
          cantidad: cantValida,
        });
        total += Number(item.precioUnitario) * cantValida;
      }
    }

    const totalRedondeado = Number(total.toFixed(2));
    const subtotalRedondeado = Number((totalRedondeado / 1.18).toFixed(2));
    const igvRedondeado = Number((totalRedondeado - subtotalRedondeado).toFixed(2));

    return {
      itemsPayload,
      subtotal: subtotalRedondeado,
      igv: igvRedondeado,
      total: totalRedondeado,
    };
  }, [pendientes, cantidadesPorDetalle]);

  const armarNombreCliente = (): string | undefined => {
    if (clienteForm.tipoCliente === 'CORPORATIVO') {
      const rz = clienteForm.razonSocial.trim();
      return rz || undefined;
    }
    const partes = [clienteForm.nombres.trim(), clienteForm.apellidos.trim()].filter(Boolean);
    return partes.length > 0 ? partes.join(' ') : undefined;
  };

  const handleEmitir = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMensajeOk(null);

    if (!ventaIdSeleccionada) {
      setError('Selecciona una venta pagada para emitir el comprobante.');
      return;
    }

    if (seleccionParcialCalculada.itemsPayload.length === 0) {
      setError('Selecciona al menos 1 unidad disponible para facturar.');
      return;
    }

    setEmitiendo(true);
    try {
      const creado = await comprobanteService.emitir({
        ventaId: Number(ventaIdSeleccionada),
        tipoComprobante,
        formatoSalida,
        clienteId: clienteForm.clienteId,
        tipoCliente: clienteForm.tipoCliente,
        tipoDocumento: clienteForm.tipoDocumento,
        numeroDocumento: clienteForm.numeroDocumento.trim() || undefined,
        nombreRazonSocial: armarNombreCliente(),
        direccion: clienteForm.direccion.trim() || undefined,
        items: seleccionParcialCalculada.itemsPayload,
      });

      setComprobanteActivo(creado);
      setComprobantes((prev) => [creado, ...prev]);
      setPaginaActual(1);
      setMensajeOk(`Comprobante ${creado.numeroComprobante} emitido correctamente.`);

      const itemsActualizados = await comprobanteService.listarPendientesPorVenta(
        Number(ventaIdSeleccionada)
      );
      setPendientes(itemsActualizados);
      const siguientes: Record<number, number> = {};
      for (const it of itemsActualizados) {
        siguientes[it.detalleVentaId] = it.cantidadDisponible;
      }
      setCantidadesPorDetalle(siguientes);
    } catch (err: unknown) {
      const apiMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(apiMsg || 'No se pudo emitir el comprobante.');
    } finally {
      setEmitiendo(false);
    }
  };

  const handleAnular = async (id: number) => {
    setError(null);
    setMensajeOk(null);
    try {
      const anulado = await comprobanteService.anular(id);
      setComprobantes((prev) => prev.map((c) => (c.id === id ? anulado : c)));
      if (comprobanteActivo?.id === id) {
        setComprobanteActivo(anulado);
      }
      if (ventaIdSeleccionada) {
        const itemsActualizados = await comprobanteService.listarPendientesPorVenta(
          Number(ventaIdSeleccionada)
        );
        setPendientes(itemsActualizados);
        const siguientes: Record<number, number> = {};
        for (const it of itemsActualizados) {
          siguientes[it.detalleVentaId] = it.cantidadDisponible;
        }
        setCantidadesPorDetalle(siguientes);
      }
      setMensajeOk(`Comprobante ${anulado.numeroComprobante} anulado.`);
    } catch {
      setError('No se pudo anular el comprobante.');
    }
  };

  const handleImprimir = (comp: ComprobanteResponse) => {
    setModoImpresion('COMPROBANTE');
    setComprobanteActivo(comp);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleExportarPdf = () => {
    if (comprobantes.length === 0) {
      setError('No hay comprobantes emitidos para exportar a PDF.');
      return;
    }
    setModoImpresion('LISTADO');
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleExportarExcel = () => {
    if (comprobantes.length === 0) {
      setError('No hay comprobantes emitidos para exportar a Excel.');
      return;
    }

    const encabezados = [
      'Numero Comprobante',
      'Tipo',
      'Formato',
      'Venta ID',
      'Documento',
      'Cliente / Razon Social',
      'Subtotal',
      'IGV',
      'Total',
      'Estado',
      'Fecha Emision',
    ];

    const filas = comprobantes.map((c) => [
      escaparCsv(c.numeroComprobante),
      escaparCsv(c.tipoComprobante),
      escaparCsv(c.formatoSalida),
      escaparCsv(c.ventaId),
      escaparCsv(
        c.numeroDocumento ? `${c.tipoDocumento ?? ''} ${c.numeroDocumento}`.trim() : 'SIN_DOC'
      ),
      escaparCsv(c.nombreRazonSocial),
      escaparCsv(Number(c.subtotal ?? 0).toFixed(2)),
      escaparCsv(Number(c.igv ?? 0).toFixed(2)),
      escaparCsv(Number(c.total ?? 0).toFixed(2)),
      escaparCsv(c.estado),
      escaparCsv(c.fechaEmision),
    ]);

    const csv =
      '\uFEFF' +
      [encabezados.map(escaparCsv).join(';'), ...filas.map((f) => f.join(';'))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `comprobantes_emitidos_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="comprobantes-view">
      <header className="comprobantes-header d-flex flex-wrap justify-content-between align-items-center gap-2 no-print">
        <div>
          <h1 className="comprobantes-title">
            {plantillaActiva === 'EMISION'
              ? 'Comprobantes e impresión'
              : 'Mis comprobantes emitidos'}
          </h1>
          <p className="comprobantes-subtitle">
            {plantillaActiva === 'EMISION'
              ? 'Emisión de Ticket, Boleta y Factura (Ticketera o A4/PDF) con facturación parcial por ítem'
              : 'Consulta, paginación, impresión y exportación de comprobantes emitidos'}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-dark"
          onClick={() => {
            setError(null);
            setMensajeOk(null);
            setPlantillaActiva((prev) => (prev === 'EMISION' ? 'EMITIDOS' : 'EMISION'));
          }}
        >
          {plantillaActiva === 'EMISION'
            ? `Ver mis comprobantes emitidos (${comprobantes.length})`
            : 'Volver a emitir comprobantes'}
        </button>
      </header>

      {error && <div className="alert alert-danger no-print">{error}</div>}
      {mensajeOk && <div className="alert alert-success no-print">{mensajeOk}</div>}

      {cargandoInicial ? (
        <div className="comprobantes-card p-4 text-center no-print">Cargando información...</div>
      ) : plantillaActiva === 'EMISION' ? (
        <div className="row g-4 no-print">
          <div className="col-lg-7">
            <form className="comprobantes-card p-3 p-md-4" onSubmit={handleEmitir}>
              <h2 className="h6 fw-bold mb-3">1. Tipo de comprobante y formato de salida</h2>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Tipo de comprobante</label>
                  <div className="btn-group w-100" role="group">
                    {(['TICKET', 'BOLETA', 'FACTURA'] as TipoComprobante[]).map((tipo) => (
                      <button
                        key={tipo}
                        type="button"
                        className={`btn btn-sm ${
                          tipoComprobante === tipo ? 'btn-dark' : 'btn-outline-dark'
                        }`}
                        onClick={() => cambiarTipoComprobante(tipo)}
                      >
                        {tipo}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Formato de impresión</label>
                  <div className="btn-group w-100" role="group">
                    {(
                      [
                        { id: 'TICKETERA', label: 'Ticketera' },
                        { id: 'A4_PDF', label: 'A4 / PDF' },
                      ] as { id: FormatoSalida; label: string }[]
                    ).map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        className={`btn btn-sm ${
                          formatoSalida === fmt.id ? 'btn-dark' : 'btn-outline-dark'
                        }`}
                        onClick={() => setFormatoSalida(fmt.id)}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <h2 className="h6 fw-bold mt-4 mb-2">2. Datos del cliente</h2>
              <SelectorClienteComprobante
                value={clienteForm}
                onChange={setClienteForm}
              />

              <h2 className="h6 fw-bold mt-4 mb-2">
                3. Venta y cantidades a facturar (total o parcial)
              </h2>

              <div className="mb-3">
                <label className="form-label small fw-semibold">Venta pagada</label>
                <select
                  className="form-select form-select-sm"
                  value={ventaIdSeleccionada}
                  onChange={(e) => {
                    const val = e.target.value ? Number(e.target.value) : '';
                    setVentaIdSeleccionada(val);
                    if (!val) {
                      setPendientes([]);
                      setCantidadesPorDetalle({});
                    }
                  }}
                >
                  {ventas.length === 0 && (
                    <option value="">No hay ventas pagadas disponibles</option>
                  )}
                  {ventas.map((v) => (
                    <option key={v.id} value={v.id}>
                      Venta #{v.id} — Total {formatearMoneda(v.total)}
                    </option>
                  ))}
                </select>
              </div>

              {cargandoDetalleVenta ? (
                <div className="small text-muted py-2">Cargando ítems disponibles...</div>
              ) : (
                <div className="table-responsive border rounded mb-3">
                  <table className="table table-sm align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Producto</th>
                        <th className="text-center">Vendido</th>
                        <th className="text-center">Facturado</th>
                        <th className="text-center">Disponible</th>
                        <th className="text-end">P. Unit.</th>
                        <th style={{ width: '110px' }} className="text-end">
                          A facturar
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendientes.map((item) => {
                        const actual = cantidadesPorDetalle[item.detalleVentaId] ?? 0;
                        return (
                          <tr key={item.detalleVentaId}>
                            <td>
                              <div className="fw-semibold small">{item.productoNombre}</div>
                              {item.nota && (
                                <div className="text-muted small">{item.nota}</div>
                              )}
                            </td>
                            <td className="text-center small">{item.cantidadVendida}</td>
                            <td className="text-center small">{item.cantidadFacturada}</td>
                            <td className="text-center small fw-semibold">
                              {item.cantidadDisponible}
                            </td>
                            <td className="text-end small">
                              {formatearMoneda(item.precioUnitario)}
                            </td>
                            <td className="text-end">
                              <input
                                type="number"
                                min={0}
                                max={item.cantidadDisponible}
                                disabled={item.cantidadDisponible <= 0}
                                className="form-control form-control-sm text-end"
                                value={actual}
                                onChange={(e) =>
                                  cambiarCantidadItem(
                                    item.detalleVentaId,
                                    item.cantidadDisponible,
                                    e.target.value
                                  )
                                }
                              />
                            </td>
                          </tr>
                        );
                      })}
                      {pendientes.length === 0 && (
                        <tr>
                          <td colSpan={6} className="text-center small text-muted py-3">
                            Selecciona una venta para ver sus ítems.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="d-flex flex-wrap justify-content-between align-items-center border-top pt-3 gap-3">
                <div className="small">
                  <div>Subtotal: <strong>{formatearMoneda(seleccionParcialCalculada.subtotal)}</strong></div>
                  <div>IGV (18%): <strong>{formatearMoneda(seleccionParcialCalculada.igv)}</strong></div>
                  <div className="fs-6">
                    Total a emitir: <strong>{formatearMoneda(seleccionParcialCalculada.total)}</strong>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-dark"
                  disabled={emitiendo || seleccionParcialCalculada.itemsPayload.length === 0}
                >
                  {emitiendo ? 'Emitiendo...' : `Emitir ${tipoComprobante}`}
                </button>
              </div>
            </form>
          </div>

          <div className="col-lg-5">
            <div className="comprobantes-card p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h2 className="h6 fw-bold mb-0">Vista previa de impresión</h2>
                {comprobanteActivo && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-dark"
                    onClick={() => handleImprimir(comprobanteActivo)}
                  >
                    <i className="bi bi-printer me-1" />
                    Imprimir / PDF
                  </button>
                )}
              </div>

              {!comprobanteActivo ? (
                <div className="small text-muted py-4 text-center">
                  Emite o selecciona un comprobante para ver su formato ({formatoSalida}).
                </div>
              ) : (
                <div
                  className={`comprobante-hoja ${
                    comprobanteActivo.formatoSalida === 'TICKETERA'
                      ? 'formato-ticketera'
                      : 'formato-a4'
                  }`}
                >
                  <div className="comprobante-hoja-titulo">
                    CANELA WHITE — {comprobanteActivo.tipoComprobante}
                  </div>
                  <div className="comprobante-hoja-numero">
                    {comprobanteActivo.numeroComprobante} · {comprobanteActivo.estado}
                  </div>
                  <hr className="my-2" />
                  <div className="small">
                    <div>
                      <strong>Cliente:</strong> {comprobanteActivo.nombreRazonSocial}
                    </div>
                    {comprobanteActivo.numeroDocumento && (
                      <div>
                        <strong>{comprobanteActivo.tipoDocumento}:</strong>{' '}
                        {comprobanteActivo.numeroDocumento}
                      </div>
                    )}
                    {comprobanteActivo.direccion && (
                      <div>
                        <strong>Dirección:</strong> {comprobanteActivo.direccion}
                      </div>
                    )}
                  </div>
                  <hr className="my-2" />
                  <table className="table table-sm mb-2">
                    <thead>
                      <tr>
                        <th>Cant.</th>
                        <th>Descripción</th>
                        <th className="text-end">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comprobanteActivo.detalles.map((d) => (
                        <tr key={d.id}>
                          <td>{d.cantidad}</td>
                          <td>{d.productoNombre}</td>
                          <td className="text-end">{formatearMoneda(d.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="small text-end">
                    <div>Op. Gravada: {formatearMoneda(comprobanteActivo.subtotal)}</div>
                    <div>IGV: {formatearMoneda(comprobanteActivo.igv)}</div>
                    <div className="fw-bold">Total: {formatearMoneda(comprobanteActivo.total)}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="row g-4 no-print">
          <div className="col-lg-8">
            <div className="comprobantes-card p-3 p-md-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h2 className="h6 fw-bold mb-0">Comprobantes emitidos</h2>
                  <div className="small text-muted">
                    Total: {comprobantes.length} · Página {paginaSegura} de {totalPaginas}
                  </div>
                </div>

                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-success"
                    onClick={handleExportarExcel}
                  >
                    Exportar Excel
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={handleExportarPdf}
                  >
                    Exportar PDF
                  </button>
                </div>
              </div>

              <div className="list-group list-group-flush">
                {comprobantesPaginados.map((c) => (
                  <div
                    key={c.id}
                    className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2"
                  >
                    <div>
                      <div className="fw-semibold small">
                        {c.numeroComprobante}{' '}
                        <span className="badge text-bg-secondary">{c.tipoComprobante}</span>{' '}
                        <span className="badge text-bg-light border">{c.formatoSalida}</span>
                      </div>
                      <div className="text-muted small">
                        Venta #{c.ventaId} · {c.nombreRazonSocial} · {formatearMoneda(c.total)} ·{' '}
                        <strong>{c.estado}</strong>
                      </div>
                    </div>

                    <div className="d-flex gap-1">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setComprobanteActivo(c)}
                      >
                        Ver
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-dark"
                        onClick={() => handleImprimir(c)}
                      >
                        Imprimir
                      </button>
                      {c.estado === 'EMITIDO' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => handleAnular(c.id)}
                        >
                          Anular
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {comprobantesPaginados.length === 0 && (
                  <div className="small text-muted py-2">Aún no hay comprobantes emitidos.</div>
                )}
              </div>

              {comprobantes.length > POR_PAGINA && (
                <div className="d-flex justify-content-between align-items-center mt-3 pt-2 border-top">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-dark"
                    disabled={paginaSegura <= 1}
                    onClick={() => setPaginaActual((p) => Math.max(1, p - 1))}
                  >
                    Anterior
                  </button>

                  <div className="d-flex gap-1">
                    {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((num) => (
                      <button
                        key={num}
                        type="button"
                        className={`btn btn-sm ${
                          num === paginaSegura ? 'btn-dark' : 'btn-outline-dark'
                        }`}
                        onClick={() => setPaginaActual(num)}
                      >
                        {num}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline-dark"
                    disabled={paginaSegura >= totalPaginas}
                    onClick={() => setPaginaActual((p) => Math.min(totalPaginas, p + 1))}
                  >
                    Siguiente
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="col-lg-4">
            <div className="comprobantes-card p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h2 className="h6 fw-bold mb-0">Detalle / Vista previa</h2>
                {comprobanteActivo && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-dark"
                    onClick={() => handleImprimir(comprobanteActivo)}
                  >
                    <i className="bi bi-printer me-1" />
                    Imprimir / PDF
                  </button>
                )}
              </div>

              {!comprobanteActivo ? (
                <div className="small text-muted py-4 text-center">
                  Selecciona &quot;Ver&quot; en un comprobante para inspeccionarlo.
                </div>
              ) : (
                <div
                  className={`comprobante-hoja ${
                    comprobanteActivo.formatoSalida === 'TICKETERA'
                      ? 'formato-ticketera'
                      : 'formato-a4'
                  }`}
                >
                  <div className="comprobante-hoja-titulo">
                    CANELA WHITE — {comprobanteActivo.tipoComprobante}
                  </div>
                  <div className="comprobante-hoja-numero">
                    {comprobanteActivo.numeroComprobante} · {comprobanteActivo.estado}
                  </div>
                  <hr className="my-2" />
                  <div className="small">
                    <div>
                      <strong>Cliente:</strong> {comprobanteActivo.nombreRazonSocial}
                    </div>
                    {comprobanteActivo.numeroDocumento && (
                      <div>
                        <strong>{comprobanteActivo.tipoDocumento}:</strong>{' '}
                        {comprobanteActivo.numeroDocumento}
                      </div>
                    )}
                    {comprobanteActivo.direccion && (
                      <div>
                        <strong>Dirección:</strong> {comprobanteActivo.direccion}
                      </div>
                    )}
                  </div>
                  <hr className="my-2" />
                  <table className="table table-sm mb-2">
                    <thead>
                      <tr>
                        <th>Cant.</th>
                        <th>Descripción</th>
                        <th className="text-end">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comprobanteActivo.detalles.map((d) => (
                        <tr key={d.id}>
                          <td>{d.cantidad}</td>
                          <td>{d.productoNombre}</td>
                          <td className="text-end">{formatearMoneda(d.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="small text-end">
                    <div>Op. Gravada: {formatearMoneda(comprobanteActivo.subtotal)}</div>
                    <div>IGV: {formatearMoneda(comprobanteActivo.igv)}</div>
                    <div className="fw-bold">Total: {formatearMoneda(comprobanteActivo.total)}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {modoImpresion === 'COMPROBANTE' && comprobanteActivo && (
        <div className="solo-impresion">
          <div
            className={`comprobante-hoja ${
              comprobanteActivo.formatoSalida === 'TICKETERA'
                ? 'formato-ticketera'
                : 'formato-a4'
            }`}
          >
            <div className="comprobante-hoja-titulo">
              CANELA WHITE — {comprobanteActivo.tipoComprobante}
            </div>
            <div className="comprobante-hoja-numero">
              {comprobanteActivo.numeroComprobante}
            </div>
            <hr className="my-2" />
            <div className="small">
              <div>
                <strong>Cliente:</strong> {comprobanteActivo.nombreRazonSocial}
              </div>
              {comprobanteActivo.numeroDocumento && (
                <div>
                  <strong>{comprobanteActivo.tipoDocumento}:</strong>{' '}
                  {comprobanteActivo.numeroDocumento}
                </div>
              )}
              {comprobanteActivo.direccion && (
                <div>
                  <strong>Dirección:</strong> {comprobanteActivo.direccion}
                </div>
              )}
            </div>
            <hr className="my-2" />
            <table className="table table-sm mb-2">
              <thead>
                <tr>
                  <th>Cant.</th>
                  <th>Producto</th>
                  <th className="text-end">P. Unit.</th>
                  <th className="text-end">Total</th>
                </tr>
              </thead>
              <tbody>
                {comprobanteActivo.detalles.map((d) => (
                  <tr key={d.id}>
                    <td>{d.cantidad}</td>
                    <td>{d.productoNombre}</td>
                    <td className="text-end">{formatearMoneda(d.precioUnitario)}</td>
                    <td className="text-end">{formatearMoneda(d.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="small text-end">
              <div>Subtotal: {formatearMoneda(comprobanteActivo.subtotal)}</div>
              <div>IGV (18%): {formatearMoneda(comprobanteActivo.igv)}</div>
              <div className="fw-bold">Total: {formatearMoneda(comprobanteActivo.total)}</div>
            </div>
          </div>
        </div>
      )}

      {modoImpresion === 'LISTADO' && (
        <div className="solo-impresion p-3">
          <h2 className="h5 fw-bold mb-2">Mis comprobantes emitidos — Canela White</h2>
          <table className="table table-sm table-bordered">
            <thead>
              <tr>
                <th>Número</th>
                <th>Tipo</th>
                <th>Venta</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {comprobantes.map((c) => (
                <tr key={c.id}>
                  <td>{c.numeroComprobante}</td>
                  <td>{c.tipoComprobante}</td>
                  <td>#{c.ventaId}</td>
                  <td>{c.nombreRazonSocial}</td>
                  <td>{formatearMoneda(c.total)}</td>
                  <td>{c.estado}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default ComprobantesView;