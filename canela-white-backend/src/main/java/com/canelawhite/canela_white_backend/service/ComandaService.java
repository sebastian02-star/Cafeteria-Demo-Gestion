package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.ComandaBaristaDao;
import com.canelawhite.canela_white_backend.dao.ComandaBaristaDao.ComandaRow;
import com.canelawhite.canela_white_backend.dao.ProductoDao;
import com.canelawhite.canela_white_backend.dao.ProductoDao.ProductoRow;
import com.canelawhite.canela_white_backend.dao.VentaDao;
import com.canelawhite.canela_white_backend.dao.VentaDao.DetalleVentaRow;
import com.canelawhite.canela_white_backend.dto.ActualizarPedidoRequest;
import com.canelawhite.canela_white_backend.dto.CambiarEstadoComandaRequest;
import com.canelawhite.canela_white_backend.dto.ComandaItemResponse;
import com.canelawhite.canela_white_backend.dto.ComandaResponse;
import com.canelawhite.canela_white_backend.dto.VentaItemRequest;
import com.canelawhite.canela_white_backend.exception.ApiException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ComandaService {

    private static final BigDecimal IGV_PORCENTAJE = new BigDecimal("18.00");
    private static final BigDecimal FACTOR_IGV = new BigDecimal("1.18");

    private final ComandaBaristaDao comandaBaristaDao;
    private final VentaDao ventaDao;
    private final ProductoDao productoDao;
    private final JdbcTemplate jdbc;

    public ComandaService(ComandaBaristaDao comandaBaristaDao,
                          VentaDao ventaDao,
                          ProductoDao productoDao,
                          JdbcTemplate jdbc) {
        this.comandaBaristaDao = comandaBaristaDao;
        this.ventaDao = ventaDao;
        this.productoDao = productoDao;
        this.jdbc = jdbc;
    }

    public List<ComandaResponse> listarActivas() {
        return comandaBaristaDao.listarActivas().stream()
                .map(this::armarRespuestaCompleta)
                .toList();
    }

    public List<ComandaResponse> listarTodas() {
        return comandaBaristaDao.listarTodas().stream()
                .map(this::armarRespuestaCompleta)
                .toList();
    }

    @Transactional
    public ComandaResponse actualizarEstado(Long id, String nuevoEstado) {
        return actualizarEstado(
                id,
                new CambiarEstadoComandaRequest(nuevoEstado, null, null),
                null);
    }

    @Transactional
    public ComandaResponse actualizarEstado(Long id,
                                            CambiarEstadoComandaRequest req,
                                            Integer usuarioId) {
        ComandaRow actual = comandaBaristaDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                        "COMANDA_NO_ENCONTRADA", "La comanda no existe"));

        String estadoActual = actual.estado();
        String destino = req.estado().trim().toUpperCase();

        validarTransicion(estadoActual, destino);

        if ("CANCELADA".equals(destino)) {
            if (req.dineroDevuelto() == null) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "DEVOLUCION_REQUERIDA",
                        "Debe indicar si se devolvió el dinero al cliente (Sí o No)");
            }

            String incidencia = req.detalleIncidencia() == null ? "" : req.detalleIncidencia().trim();
            if (incidencia.isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "INCIDENCIA_REQUERIDA",
                        "Debe indicar la descripción del problema o qué ocurrió");
            }

            String motivoCorto = incidencia.length() > 200
                    ? incidencia.substring(0, 200)
                    : incidencia;

            ventaDao.anularVentaConIncidencia(
                    actual.ventaId(),
                    usuarioId,
                    motivoCorto,
                    req.dineroDevuelto(),
                    incidencia,
                    true);

            if (comandaBaristaDao.actualizarEstadoConIncidencia(
                    id, destino, req.dineroDevuelto(), incidencia, usuarioId) == 0) {
                throw new ApiException(HttpStatus.CONFLICT,
                        "COMANDA_CERRADA", "No se pudo cancelar la comanda");
            }
        } else {
            if (comandaBaristaDao.actualizarEstado(id, destino) == 0) {
                throw new ApiException(HttpStatus.CONFLICT,
                        "COMANDA_CERRADA", "No se pudo actualizar la comanda");
            }
        }

        ComandaRow actualizada = comandaBaristaDao.buscarPorId(id).orElseThrow();
        return armarRespuestaCompleta(actualizada);
    }

    @Transactional
    public ComandaResponse actualizarPedido(Long id,
                                            ActualizarPedidoRequest req,
                                            Integer usuarioId) {
        ComandaRow actual = comandaBaristaDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                        "COMANDA_NO_ENCONTRADA", "La comanda no existe"));

        if (!"PENDIENTE".equals(actual.estado())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "PEDIDO_NO_MODIFICABLE",
                    "Solo se puede modificar el pedido mientras esté en PENDIENTE y no haya entrado en preparación");
        }

        String clienteLimpio = (req.nombreCliente() != null && !req.nombreCliente().isBlank())
                ? req.nombreCliente().trim()
                : null;

        jdbc.update(
                """
                UPDATE comanda_barista
                SET nombre_cliente = ?, actualizada_por = ?, fecha_actualizacion = now()
                WHERE id = ? AND estado = 'PENDIENTE'
                """,
                clienteLimpio, usuarioId, id);

        ventaDao.eliminarDetallesPorVenta(actual.ventaId());

        BigDecimal totalConIgv = BigDecimal.ZERO;
        for (VentaItemRequest item : req.items()) {
            ProductoRow prod = productoDao.buscarPorId(item.productoId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST,
                            "PRODUCTO_NO_EXISTE", "El producto seleccionado no existe"));

            if (!Boolean.TRUE.equals(prod.activo())) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "PRODUCTO_INACTIVO", "El producto '" + prod.nombre() + "' no está activo");
            }

            if (item.cantidad() <= 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "CANTIDAD_INVALIDA", "La cantidad debe ser mayor a cero");
            }

            BigDecimal precioUnit = moneda(prod.precio());
            BigDecimal subLinea = moneda(precioUnit.multiply(BigDecimal.valueOf(item.cantidad())));
            String notaLimpia = (item.nota() != null && !item.nota().isBlank())
                    ? item.nota().trim()
                    : null;

            ventaDao.insertarDetalle(
                    actual.ventaId(), prod.id(), item.cantidad(), precioUnit, subLinea, notaLimpia);
            totalConIgv = moneda(totalConIgv.add(subLinea));
        }

        BigDecimal subtotalSinIgv = moneda(totalConIgv.divide(FACTOR_IGV, 2, RoundingMode.HALF_UP));
        BigDecimal igvCalculado = moneda(totalConIgv.subtract(subtotalSinIgv));

        ventaDao.actualizarTotalesVenta(
                actual.ventaId(), IGV_PORCENTAJE, subtotalSinIgv, igvCalculado, totalConIgv);

        ComandaRow actualizada = comandaBaristaDao.buscarPorId(id).orElseThrow();
        return armarRespuestaCompleta(actualizada);
    }

    private void validarTransicion(String actual, String destino) {
        if ("ENTREGADA".equals(actual) || "CANCELADA".equals(actual)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "COMANDA_CERRADA",
                    "No se puede modificar una comanda ya entregada o cancelada");
        }

        if (actual.equals(destino)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "MISMO_ESTADO",
                    "La comanda ya se encuentra en estado " + destino);
        }

        boolean valida = switch (actual) {
            case "PENDIENTE" -> "EN_PREPARACION".equals(destino) || "CANCELADA".equals(destino);
            case "EN_PREPARACION" -> "ENTREGADA".equals(destino) || "CANCELADA".equals(destino);
            default -> false;
        };

        if (!valida) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "TRANSICION_INVALIDA",
                    "No se puede cambiar de " + actual + " a " + destino);
        }
    }

    private ComandaResponse armarRespuestaCompleta(ComandaRow row) {
        List<DetalleVentaRow> detalles = ventaDao.listarDetallesPorVenta(row.ventaId());
        List<ComandaItemResponse> items = detalles.stream()
                .map(d -> new ComandaItemResponse(
                        d.id(),
                        d.productoId(),
                        d.productoNombre(),
                        d.cantidad(),
                        d.precioUnitario(),
                        d.subtotal(),
                        d.nota()))
                .toList();

        Boolean dineroDevuelto = jdbc.queryForObject(
                "SELECT dinero_devuelto FROM comanda_barista WHERE id = ?",
                Boolean.class, row.id());

        String detalleIncidencia = jdbc.queryForObject(
                "SELECT detalle_incidencia FROM comanda_barista WHERE id = ?",
                String.class, row.id());

        return ComandaResponse.from(row, items, dineroDevuelto, detalleIncidencia);
    }

    private BigDecimal moneda(BigDecimal valor) {
        return valor.setScale(2, RoundingMode.HALF_UP);
    }
}