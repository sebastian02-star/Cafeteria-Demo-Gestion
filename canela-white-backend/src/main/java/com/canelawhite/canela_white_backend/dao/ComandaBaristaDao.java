package com.canelawhite.canela_white_backend.dao;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface ComandaBaristaDao {
    record ComandaRow(
            Long id,
            Long ventaId,
            String nombreCliente,
            String estado,
            OffsetDateTime fechaCreacion,
            OffsetDateTime fechaActualizacion) {}

    ComandaRow crear(Long ventaId, String nombreCliente);
    List<ComandaRow> listarActivas();
    List<ComandaRow> listarTodas();
    Optional<ComandaRow> buscarPorId(Long id);
    Optional<ComandaRow> buscarPorVentaId(Long ventaId);
    int actualizarEstado(Long id, String nuevoEstado);
    int actualizarEstadoConIncidencia(Long id,
                                      String nuevoEstado,
                                      Boolean dineroDevuelto,
                                      String detalleIncidencia,
                                      Integer actualizadaPor);
}