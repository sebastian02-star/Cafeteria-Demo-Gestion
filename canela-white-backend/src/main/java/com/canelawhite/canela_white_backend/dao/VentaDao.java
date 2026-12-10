package com.canelawhite.canela_white_backend.dao;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface VentaDao {
    record VentaRow(
            Long id,
            OffsetDateTime fecha,
            Integer usuarioId,
            BigDecimal igvPorcentaje,
            BigDecimal subtotal,
            BigDecimal igv,
            BigDecimal total,
            String estado,
            Integer anuladaPor,
            String motivoAnulacion,
            OffsetDateTime fechaAnulacion) {}

    record DetalleVentaRow(
            Long id,
            Long ventaId,
            Integer productoId,
            String productoNombre,
            Integer cantidad,
            BigDecimal precioUnitario,
            BigDecimal subtotal,
            String nota) {}

    record PagoRow(
            Long id,
            Long ventaId,
            String metodo,
            BigDecimal montoRecibido,
            BigDecimal vuelto,
            OffsetDateTime fecha) {}

    VentaRow insertarVenta(
            Integer usuarioId,
            BigDecimal igvPorcentaje,
            BigDecimal subtotal,
            BigDecimal igv,
            BigDecimal total);

    DetalleVentaRow insertarDetalle(
            Long ventaId,
            Integer productoId,
            Integer cantidad,
            BigDecimal precioUnitario,
            BigDecimal subtotal,
            String nota);

    PagoRow insertarPago(
            Long ventaId,
            String metodo,
            BigDecimal montoRecibido,
            BigDecimal vuelto);

    Optional<VentaRow> buscarPorId(Long id);
    List<VentaRow> listarRecientes(int limite);
    List<DetalleVentaRow> listarDetallesPorVenta(Long ventaId);
    Optional<PagoRow> buscarPagoPorVenta(Long ventaId);
    int anularVenta(Long id, Integer anuladaPor, String motivoAnulacion);

    int anularVentaConIncidencia(
            Long id,
            Integer anuladaPor,
            String motivoAnulacion,
            Boolean dineroDevuelto,
            String detalleIncidencia,
            boolean canceladaDesdeBarista);

    int actualizarTotalesVenta(
            Long id,
            BigDecimal igvPorcentaje,
            BigDecimal subtotal,
            BigDecimal igv,
            BigDecimal total);

    void eliminarDetallesPorVenta(Long ventaId);
}