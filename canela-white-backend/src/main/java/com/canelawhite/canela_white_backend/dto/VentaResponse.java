package com.canelawhite.canela_white_backend.dto;

import com.canelawhite.canela_white_backend.dao.VentaDao.DetalleVentaRow;
import com.canelawhite.canela_white_backend.dao.VentaDao.PagoRow;
import com.canelawhite.canela_white_backend.dao.VentaDao.VentaRow;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record VentaResponse(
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
        OffsetDateTime fechaAnulacion,
        List<DetalleItemResponse> detalles,
        PagoResponse pago,
        Long comandaId) {

    public record DetalleItemResponse(
            Long id,
            Integer productoId,
            String productoNombre,
            Integer cantidad,
            BigDecimal precioUnitario,
            BigDecimal subtotal,
            String nota) {

        public static DetalleItemResponse from(DetalleVentaRow row) {
            return new DetalleItemResponse(
                    row.id(),
                    row.productoId(),
                    row.productoNombre(),
                    row.cantidad(),
                    row.precioUnitario(),
                    row.subtotal(),
                    row.nota());
        }
    }

    public record PagoResponse(
            Long id,
            String metodo,
            BigDecimal montoRecibido,
            BigDecimal vuelto,
            OffsetDateTime fecha) {

        public static PagoResponse from(PagoRow row) {
            return new PagoResponse(
                    row.id(),
                    row.metodo(),
                    row.montoRecibido(),
                    row.vuelto(),
                    row.fecha());
        }
    }

    public static VentaResponse from(VentaRow v, List<DetalleVentaRow> detalles,
                                     PagoRow pago, Long comandaId) {
        return new VentaResponse(
                v.id(),
                v.fecha(),
                v.usuarioId(),
                v.igvPorcentaje(),
                v.subtotal(),
                v.igv(),
                v.total(),
                v.estado(),
                v.anuladaPor(),
                v.motivoAnulacion(),
                v.fechaAnulacion(),
                detalles.stream().map(DetalleItemResponse::from).toList(),
                pago != null ? PagoResponse.from(pago) : null,
                comandaId);
    }
}
