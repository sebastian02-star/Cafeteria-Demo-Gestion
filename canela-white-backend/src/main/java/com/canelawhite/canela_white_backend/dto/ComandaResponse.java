package com.canelawhite.canela_white_backend.dto;

import com.canelawhite.canela_white_backend.dao.ComandaBaristaDao.ComandaRow;
import java.time.OffsetDateTime;
import java.util.List;

public record ComandaResponse(
        Long id,
        Long ventaId,
        String nombreCliente,
        String estado,
        OffsetDateTime fechaCreacion,
        OffsetDateTime fechaActualizacion,
        Boolean dineroDevuelto,
        String detalleIncidencia,
        List<ComandaItemResponse> items) {

    public static ComandaResponse from(ComandaRow row) {
        return new ComandaResponse(
                row.id(),
                row.ventaId(),
                row.nombreCliente(),
                row.estado(),
                row.fechaCreacion(),
                row.fechaActualizacion(),
                null,
                null,
                List.of());
    }

    public static ComandaResponse from(ComandaRow row,
                                       List<ComandaItemResponse> items,
                                       Boolean dineroDevuelto,
                                       String detalleIncidencia) {
        return new ComandaResponse(
                row.id(),
                row.ventaId(),
                row.nombreCliente(),
                row.estado(),
                row.fechaCreacion(),
                row.fechaActualizacion(),
                dineroDevuelto,
                detalleIncidencia,
                items == null ? List.of() : items);
    }
}