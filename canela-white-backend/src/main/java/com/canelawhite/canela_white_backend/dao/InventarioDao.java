package com.canelawhite.canela_white_backend.dao;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface InventarioDao {

    record InventarioRow(
            Long id,
            String codigo,
            String nombre,
            Long categoriaId,
            String categoriaNombre,
            int stockActual,
            int stockMinimo,
            BigDecimal costoUnitario,
            boolean activo,
            Integer actualizadoPor,
            OffsetDateTime fechaCreacion,
            OffsetDateTime fechaActualizacion
    ) {}

    List<InventarioRow> listarTodos(boolean incluirInactivos);

    Optional<InventarioRow> buscarPorId(Long id);

    boolean existeCodigo(String codigo, Long excluirId);

    InventarioRow insertar(
            String codigo,
            String nombre,
            Long categoriaId,
            int stockActual,
            int stockMinimo,
            BigDecimal costoUnitario,
            Integer usuarioId
    );

    int actualizar(
            Long id,
            String codigo,
            String nombre,
            Long categoriaId,
            int stockActual,
            int stockMinimo,
            BigDecimal costoUnitario,
            boolean activo,
            Integer usuarioId
    );

    int cambiarEstado(Long id, boolean activo, Integer usuarioId);
}