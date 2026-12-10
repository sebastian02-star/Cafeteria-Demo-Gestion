package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.ComandaBaristaDao;
import com.canelawhite.canela_white_backend.dao.ProductoDao;
import com.canelawhite.canela_white_backend.dao.ProductoDao.ProductoRow;
import com.canelawhite.canela_white_backend.dao.VentaDao;
import com.canelawhite.canela_white_backend.dao.VentaDao.DetalleVentaRow;
import com.canelawhite.canela_white_backend.dao.VentaDao.PagoRow;
import com.canelawhite.canela_white_backend.dao.VentaDao.VentaRow;
import com.canelawhite.canela_white_backend.dto.AnularVentaRequest;
import com.canelawhite.canela_white_backend.dto.VentaCreateRequest;
import com.canelawhite.canela_white_backend.dto.VentaItemRequest;
import com.canelawhite.canela_white_backend.dto.VentaResponse;
import com.canelawhite.canela_white_backend.exception.ApiException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VentaService {

    private static final BigDecimal IGV_PORCENTAJE = new BigDecimal("18.00");
    private static final BigDecimal FACTOR_IGV = new BigDecimal("1.18");

    private final VentaDao ventaDao;
    private final ProductoDao productoDao;
    private final ComandaBaristaDao comandaBaristaDao;

    private record LineaPreparada(
            Integer productoId,
            int cantidad,
            BigDecimal precioUnitario,
            BigDecimal subtotalLinea,
            String nota) {}

    private record TotalesPago(
            BigDecimal montoRecibido,
            BigDecimal vuelto) {}

    public VentaService(VentaDao ventaDao,
                        ProductoDao productoDao,
                        ComandaBaristaDao comandaBaristaDao) {
        this.ventaDao = ventaDao;
        this.productoDao = productoDao;
        this.comandaBaristaDao = comandaBaristaDao;
    }

    public List<VentaResponse> listarRecientes(int limite) {
        int safeLimit = Math.min(Math.max(limite, 1), 100);
        return ventaDao.listarRecientes(safeLimit).stream()
                .map(this::armarRespuesta)
                .toList();
    }

    public VentaResponse obtener(Long id) {
        return armarRespuesta(buscarVentaOError(id));
    }

    @Transactional
    public VentaResponse registrarVenta(VentaCreateRequest req, Integer cajeroId) {
        List<LineaPreparada> lineas = req.items().stream()
                .map(this::prepararLinea)
                .toList();

        BigDecimal totalConIgv = lineas.stream()
                .map(LineaPreparada::subtotalLinea)
                .reduce(moneda(BigDecimal.ZERO), (a, b) -> moneda(a.add(b)));

        TotalesPago pagoCalculado = calcularPago(req.metodoPago(), req.montoRecibido(), totalConIgv);
        BigDecimal subtotalSinIgv = moneda(totalConIgv.divide(FACTOR_IGV, 2, RoundingMode.HALF_UP));
        BigDecimal igvCalculado = moneda(totalConIgv.subtract(subtotalSinIgv));

        VentaRow ventaCreada = ventaDao.insertarVenta(
                cajeroId,
                IGV_PORCENTAJE,
                subtotalSinIgv,
                igvCalculado,
                totalConIgv);

        for (LineaPreparada linea : lineas) {
            ventaDao.insertarDetalle(
                    ventaCreada.id(),
                    linea.productoId(),
                    linea.cantidad(),
                    linea.precioUnitario(),
                    linea.subtotalLinea(),
                    linea.nota());
        }

        ventaDao.insertarPago(
                ventaCreada.id(),
                req.metodoPago().trim().toUpperCase(),
                pagoCalculado.montoRecibido(),
                pagoCalculado.vuelto());

        String clienteLimpio = (req.nombreCliente() != null && !req.nombreCliente().isBlank())
                ? req.nombreCliente().trim()
                : null;
        comandaBaristaDao.crear(ventaCreada.id(), clienteLimpio);

        return obtener(ventaCreada.id());
    }

    @Transactional
    public VentaResponse anular(Long id, String motivo, Integer usuarioId) {
        return anular(id, new AnularVentaRequest(motivo, false, motivo), usuarioId);
    }

    @Transactional
    public VentaResponse anular(Long id, AnularVentaRequest req, Integer usuarioId) {
        VentaRow actual = buscarVentaOError(id);

        if (!"PAGADA".equals(actual.estado())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VENTA_YA_ANULADA",
                    "La venta ya se encuentra anulada");
        }

        String motivoLimpio = req == null || req.motivo() == null ? "" : req.motivo().trim();
        if (motivoLimpio.isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "MOTIVO_REQUERIDO",
                    "Debe indicar el motivo de anulación");
        }

        if (req.dineroDevuelto() == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "DEVOLUCION_REQUERIDA",
                    "Debe indicar si se devolvió el dinero al cliente (Sí o No)");
        }

        String incidenciaLimpia = (req.detalleIncidencia() != null && !req.detalleIncidencia().isBlank())
                ? req.detalleIncidencia().trim()
                : motivoLimpio;

        if (ventaDao.anularVentaConIncidencia(
                id, usuarioId, motivoLimpio, req.dineroDevuelto(), incidenciaLimpia, false) == 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "NO_SE_PUDO_ANULAR",
                    "No se pudo anular la venta");
        }

        comandaBaristaDao.buscarPorVentaId(id).ifPresent(cmd -> {
            if (!"ENTREGADA".equals(cmd.estado()) && !"CANCELADA".equals(cmd.estado())) {
                comandaBaristaDao.actualizarEstadoConIncidencia(
                        cmd.id(), "CANCELADA", req.dineroDevuelto(), incidenciaLimpia, usuarioId);
            }
        });

        return obtener(id);
    }

    private VentaRow buscarVentaOError(Long id) {
        return ventaDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "VENTA_NO_ENCONTRADA",
                        "El ticket de venta no existe"));
    }

    private LineaPreparada prepararLinea(VentaItemRequest item) {
        ProductoRow producto = productoDao.buscarPorId(item.productoId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "PRODUCTO_NO_EXISTE",
                        "El producto seleccionado no existe"));

        if (!Boolean.TRUE.equals(producto.activo())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "PRODUCTO_INACTIVO",
                    "El producto '" + producto.nombre() + "' no está activo");
        }

        int cantidad = item.cantidad();
        if (cantidad <= 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "CANTIDAD_INVALIDA",
                    "La cantidad debe ser mayor a cero");
        }

        BigDecimal precioUnitario = moneda(producto.precio());
        BigDecimal subtotalLinea = moneda(precioUnitario.multiply(BigDecimal.valueOf(cantidad)));
        String notaLimpia = item.nota() != null && !item.nota().trim().isEmpty()
                ? item.nota().trim()
                : null;

        return new LineaPreparada(
                producto.id(),
                cantidad,
                precioUnitario,
                subtotalLinea,
                notaLimpia);
    }

    private TotalesPago calcularPago(String metodoPago, BigDecimal montoRecibidoReq, BigDecimal totalConIgv) {
        String metodo = metodoPago.trim().toUpperCase();
        if (!"EFECTIVO".equals(metodo)) {
            return new TotalesPago(totalConIgv, moneda(BigDecimal.ZERO));
        }

        BigDecimal recibido = moneda(montoRecibidoReq);
        if (recibido.compareTo(totalConIgv) < 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "MONTO_INSUFICIENTE",
                    "El monto recibido en efectivo es menor al total a pagar");
        }

        return new TotalesPago(recibido, moneda(recibido.subtract(totalConIgv)));
    }

    private BigDecimal moneda(BigDecimal valor) {
        return valor.setScale(2, RoundingMode.HALF_UP);
    }

    private VentaResponse armarRespuesta(VentaRow v) {
        List<DetalleVentaRow> items = ventaDao.listarDetallesPorVenta(v.id());
        PagoRow pago = ventaDao.buscarPagoPorVenta(v.id()).orElse(null);
        return VentaResponse.from(v, items, pago, null);
    }
}