package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.ClienteDao;
import com.canelawhite.canela_white_backend.dao.ComprobanteDao;
import com.canelawhite.canela_white_backend.dao.VentaDao;
import com.canelawhite.canela_white_backend.dao.VentaDao.DetalleVentaRow;
import com.canelawhite.canela_white_backend.dao.VentaDao.VentaRow;
import com.canelawhite.canela_white_backend.dto.ComprobanteCreateRequest;
import com.canelawhite.canela_white_backend.dto.ComprobanteItemRequest;
import com.canelawhite.canela_white_backend.dto.ComprobanteResponse;
import com.canelawhite.canela_white_backend.dto.DetalleVentaPendienteResponse;
import com.canelawhite.canela_white_backend.exception.ApiException;
import com.canelawhite.canela_white_backend.model.Comprobante;
import com.canelawhite.canela_white_backend.model.ComprobanteDetalle;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ComprobanteService {

    private static final BigDecimal FACTOR_IGV = new BigDecimal("1.18");
    private static final Set<String> TIPOS_COMPROBANTE = Set.of("TICKET", "BOLETA", "FACTURA");
    private static final Set<String> FORMATOS_SALIDA = Set.of("TICKETERA", "A4_PDF");

    private final ComprobanteDao comprobanteDao;
    private final VentaDao ventaDao;
    private final ClienteDao clienteDao;

    private record LineaFacturar(
            Long detalleVentaId,
            Integer productoId,
            int cantidad,
            BigDecimal precioUnitario,
            BigDecimal subtotal,
            BigDecimal total
    ) {}

    private record DatosAdquirente(
            Long clienteId,
            String tipoCliente,
            String tipoDocumento,
            String numeroDocumento,
            String nombreRazonSocial,
            String direccion
    ) {}

    public ComprobanteService(
            ComprobanteDao comprobanteDao,
            VentaDao ventaDao,
            ClienteDao clienteDao
    ) {
        this.comprobanteDao = comprobanteDao;
        this.ventaDao = ventaDao;
        this.clienteDao = clienteDao;
    }

    public List<ComprobanteResponse> listarRecientes(int limite) {
        int safeLimit = Math.min(Math.max(limite, 1), 100);
        return comprobanteDao.listarRecientes(safeLimit).stream()
                .map(this::armarRespuesta)
                .toList();
    }

    public List<ComprobanteResponse> listarPorVenta(Long ventaId) {
        buscarVentaPagadaOError(ventaId, false);
        return comprobanteDao.listarPorVenta(ventaId).stream()
                .map(this::armarRespuesta)
                .toList();
    }

    public ComprobanteResponse obtener(Long id) {
        Comprobante c = comprobanteDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "COMPROBANTE_NO_ENCONTRADO",
                        "El comprobante no existe"));
        return armarRespuesta(c);
    }

    public List<DetalleVentaPendienteResponse> listarPendientesPorVenta(Long ventaId) {
        buscarVentaPagadaOError(ventaId, false);
        List<DetalleVentaRow> detalles = ventaDao.listarDetallesPorVenta(ventaId);

        return detalles.stream().map(det -> {
            int facturada = comprobanteDao.cantidadFacturadaEmitidaPorDetalleVenta(det.id());
            int disponible = Math.max(0, det.cantidad() - facturada);
            return new DetalleVentaPendienteResponse(
                    det.id(),
                    det.ventaId(),
                    det.productoId(),
                    det.productoNombre(),
                    det.cantidad(),
                    facturada,
                    disponible,
                    det.precioUnitario(),
                    det.nota()
            );
        }).toList();
    }

    @Transactional
    public ComprobanteResponse emitir(ComprobanteCreateRequest req, Integer usuarioId) {
        VentaRow venta = buscarVentaPagadaOError(req.ventaId(), true);

        String tipoComprobante = normalizarUpper(req.tipoComprobante());
        if (!TIPOS_COMPROBANTE.contains(tipoComprobante)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "TIPO_COMPROBANTE_INVALIDO",
                    "El tipo de comprobante debe ser TICKET, BOLETA o FACTURA");
        }

        String formatoSalida = normalizarUpper(req.formatoSalida());
        if (!FORMATOS_SALIDA.contains(formatoSalida)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "FORMATO_SALIDA_INVALIDO",
                    "El formato de salida debe ser TICKETERA o A4_PDF");
        }

        DatosAdquirente adquirente = validarYNormalizarAdquirente(tipoComprobante, req);
        Long clienteIdResuelto = clienteDao.asegurarClienteDesdeComprobante(
                adquirente.clienteId(),
                adquirente.tipoCliente(),
                adquirente.tipoDocumento(),
                adquirente.numeroDocumento(),
                adquirente.nombreRazonSocial(),
                adquirente.direccion()
        );

        List<DetalleVentaRow> detallesVenta = ventaDao.listarDetallesPorVenta(venta.id());
        if (detallesVenta.isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VENTA_SIN_DETALLES",
                    "La venta no tiene ítems registrados");
        }

        List<LineaFacturar> lineas = prepararLineasAFacturar(detallesVenta, req.items());

        BigDecimal total = lineas.stream()
                .map(LineaFacturar::total)
                .reduce(moneda(BigDecimal.ZERO), (a, b) -> moneda(a.add(b)));
        BigDecimal subtotal = moneda(total.divide(FACTOR_IGV, 2, RoundingMode.HALF_UP));
        BigDecimal igv = moneda(total.subtract(subtotal));

        String serie = obtenerSerie(tipoComprobante);
        int correlativo = comprobanteDao.siguienteCorrelativo(serie);
        String numeroComprobante = serie + "-" + String.format("%08d", correlativo);

        Comprobante creado = comprobanteDao.insertarComprobante(
                venta.id(),
                clienteIdResuelto,
                tipoComprobante,
                formatoSalida,
                serie,
                correlativo,
                numeroComprobante,
                adquirente.tipoCliente(),
                adquirente.tipoDocumento(),
                adquirente.numeroDocumento(),
                adquirente.nombreRazonSocial(),
                adquirente.direccion(),
                subtotal,
                igv,
                total,
                "EMITIDO",
                usuarioId
        );

        for (LineaFacturar linea : lineas) {
            comprobanteDao.insertarDetalle(
                    creado.id(),
                    linea.detalleVentaId(),
                    linea.productoId(),
                    linea.cantidad(),
                    linea.precioUnitario(),
                    linea.subtotal(),
                    linea.total()
            );
        }

        return obtener(creado.id());
    }

    @Transactional
    public ComprobanteResponse anular(Long id) {
        Comprobante actual = comprobanteDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "COMPROBANTE_NO_ENCONTRADO",
                        "El comprobante no existe"));

        if (!"EMITIDO".equals(actual.estado())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "COMPROBANTE_YA_ANULADO",
                    "El comprobante ya se encuentra anulado");
        }

        if (comprobanteDao.anularComprobante(id) == 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "NO_SE_PUDO_ANULAR",
                    "No se pudo anular el comprobante");
        }

        return obtener(id);
    }

    private VentaRow buscarVentaPagadaOError(Long ventaId, boolean exigirPagada) {
        VentaRow venta = ventaDao.buscarPorId(ventaId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "VENTA_NO_ENCONTRADA",
                        "La venta indicada no existe"));

        if (exigirPagada && !"PAGADA".equals(venta.estado())) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "VENTA_NO_PAGADA",
                    "Solo se pueden emitir comprobantes de ventas en estado PAGADA");
        }
        return venta;
    }

    private DatosAdquirente validarYNormalizarAdquirente(String tipoComprobante, ComprobanteCreateRequest req) {
        String tipoCliente = normalizarUpperOrNull(req.tipoCliente());
        String tipoDocumento = normalizarUpperOrNull(req.tipoDocumento());
        String numeroDoc = limpiarTexto(req.numeroDocumento());
        String nombreRazon = limpiarTexto(req.nombreRazonSocial());
        String direccion = limpiarTexto(req.direccion());

        if ("FACTURA".equals(tipoComprobante)) {
            if (numeroDoc == null || !numeroDoc.matches("\\d{11}")) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "RUC_INVALIDO",
                        "Para FACTURA debe ingresar un RUC válido de 11 dígitos");
            }
            if (nombreRazon == null || nombreRazon.isBlank()) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "RAZON_SOCIAL_REQUERIDA",
                        "Para FACTURA la razón social es obligatoria");
            }
            return new DatosAdquirente(
                    req.clienteId(),
                    "CORPORATIVO",
                    "RUC",
                    numeroDoc,
                    nombreRazon,
                    direccion
            );
        }

        // BOLETA o TICKET
        if (numeroDoc != null && !numeroDoc.isBlank()) {
            if ("RUC".equals(tipoDocumento)) {
                if (!numeroDoc.matches("\\d{11}")) {
                    throw new ApiException(
                            HttpStatus.BAD_REQUEST,
                            "RUC_INVALIDO",
                            "El RUC debe tener 11 dígitos");
                }
                if (nombreRazon == null) {
                    throw new ApiException(
                            HttpStatus.BAD_REQUEST,
                            "RAZON_SOCIAL_REQUERIDA",
                            "Debe ingresar la razón social del cliente");
                }
                return new DatosAdquirente(
                        req.clienteId(),
                        "CORPORATIVO",
                        "RUC",
                        numeroDoc,
                        nombreRazon,
                        direccion
                );
            }

            if (!numeroDoc.matches("\\d{8}")) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "DNI_INVALIDO",
                        "El DNI debe tener 8 dígitos");
            }
            String nombreFinal = nombreRazon != null ? nombreRazon : "CLIENTE";
            return new DatosAdquirente(
                    req.clienteId(),
                    "PERSONA_NATURAL",
                    "DNI",
                    numeroDoc,
                    nombreFinal,
                    direccion
            );
        }

        String nombreSinDoc = nombreRazon != null ? nombreRazon : "CLIENTE VARIOS";
        String tipoClienteFinal = tipoCliente != null ? tipoCliente : "PERSONA_NATURAL";
        return new DatosAdquirente(
                req.clienteId(),
                tipoClienteFinal,
                "SIN_DOC",
                null,
                nombreSinDoc,
                direccion
        );
    }

    private List<LineaFacturar> prepararLineasAFacturar(List<DetalleVentaRow> detallesVenta,
                                                        List<ComprobanteItemRequest> itemsReq) {
        Map<Long, DetalleVentaRow> mapaDetalles = detallesVenta.stream()
                .collect(Collectors.toMap(DetalleVentaRow::id, d -> d));

        // Agrupar cantidades solicitadas por detalleVentaId (si no envían items, toma todo lo disponible)
        Map<Long, Integer> cantidadesSolicitadas = new LinkedHashMap<>();
        if (itemsReq == null || itemsReq.isEmpty()) {
            for (DetalleVentaRow det : detallesVenta) {
                int facturada = comprobanteDao.cantidadFacturadaEmitidaPorDetalleVenta(det.id());
                int disponible = det.cantidad() - facturada;
                if (disponible > 0) {
                    cantidadesSolicitadas.put(det.id(), disponible);
                }
            }
            if (cantidadesSolicitadas.isEmpty()) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "VENTA_YA_FACTURADA",
                        "Todos los ítems de esta venta ya fueron facturados en comprobantes emitidos");
            }
        } else {
            for (ComprobanteItemRequest item : itemsReq) {
                if (item.cantidad() == null || item.cantidad() <= 0) {
                    throw new ApiException(
                            HttpStatus.BAD_REQUEST,
                            "CANTIDAD_INVALIDA",
                            "La cantidad a facturar debe ser mayor a cero");
                }
                cantidadesSolicitadas.merge(item.detalleVentaId(), item.cantidad(), Integer::sum);
            }
        }

        List<LineaFacturar> resultado = new ArrayList<>();
        for (Map.Entry<Long, Integer> entry : cantidadesSolicitadas.entrySet()) {
            Long detalleVentaId = entry.getKey();
            int cantSolicitada = entry.getValue();

            DetalleVentaRow det = mapaDetalles.get(detalleVentaId);
            if (det == null) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "DETALLE_VENTA_NO_PERTENECE",
                        "El ítem indicado no pertenece a la venta seleccionada");
            }

            int yaFacturada = comprobanteDao.cantidadFacturadaEmitidaPorDetalleVenta(detalleVentaId);
            int disponible = det.cantidad() - yaFacturada;
            if (cantSolicitada > disponible) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "CANTIDAD_EXCEDE_DISPONIBLE",
                        "La cantidad solicitada de '" + det.productoNombre()
                                + "' (" + cantSolicitada + ") supera el saldo disponible (" + disponible + ")");
            }

            BigDecimal precioUnitario = moneda(det.precioUnitario());
            BigDecimal totalLinea = moneda(precioUnitario.multiply(BigDecimal.valueOf(cantSolicitada)));
            BigDecimal subtotalLinea = moneda(totalLinea.divide(FACTOR_IGV, 2, RoundingMode.HALF_UP));

            resultado.add(new LineaFacturar(
                    det.id(),
                    det.productoId(),
                    cantSolicitada,
                    precioUnitario,
                    subtotalLinea,
                    totalLinea
            ));
        }

        return resultado;
    }

    private String obtenerSerie(String tipoComprobante) {
        return switch (tipoComprobante) {
            case "TICKET" -> "T001";
            case "BOLETA" -> "B001";
            case "FACTURA" -> "F001";
            default -> "T001";
        };
    }

    private ComprobanteResponse armarRespuesta(Comprobante c) {
        List<ComprobanteDetalle> detalles = comprobanteDao.listarDetallesPorComprobante(c.id());
        return ComprobanteResponse.from(c, detalles);
    }

    private BigDecimal moneda(BigDecimal valor) {
        return valor.setScale(2, RoundingMode.HALF_UP);
    }

    private String normalizarUpper(String s) {
        return s == null ? "" : s.trim().toUpperCase();
    }

    private String normalizarUpperOrNull(String s) {
        if (s == null || s.trim().isEmpty()) return null;
        return s.trim().toUpperCase();
    }

    private String limpiarTexto(String s) {
        if (s == null || s.trim().isEmpty()) return null;
        return s.trim();
    }
}