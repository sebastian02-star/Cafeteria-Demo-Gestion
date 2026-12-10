package com.canelawhite.canela_white_backend.dao;

import com.canelawhite.canela_white_backend.model.Comprobante;
import com.canelawhite.canela_white_backend.model.ComprobanteDetalle;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ComprobanteDao {

    int siguienteCorrelativo(String serie);

    Comprobante insertarComprobante(
            Long ventaId,
            Long clienteId,
            String tipoComprobante,
            String formatoSalida,
            String serie,
            int correlativo,
            String numeroComprobante,
            String tipoCliente,
            String tipoDocumento,
            String numeroDocumento,
            String nombreRazonSocial,
            String direccion,
            BigDecimal subtotal,
            BigDecimal igv,
            BigDecimal total,
            String estado,
            Integer emitidoPor);

    ComprobanteDetalle insertarDetalle(
            Long comprobanteId,
            Long detalleVentaId,
            Integer productoId,
            int cantidad,
            BigDecimal precioUnitario,
            BigDecimal subtotal,
            BigDecimal total);

    int cantidadFacturadaEmitidaPorDetalleVenta(Long detalleVentaId);

    Optional<Comprobante> buscarPorId(Long id);

    List<Comprobante> listarPorVenta(Long ventaId);

    List<Comprobante> listarRecientes(int limite);

    List<ComprobanteDetalle> listarDetallesPorComprobante(Long comprobanteId);

    int anularComprobante(Long id);
}