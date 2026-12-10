package com.canelawhite.canela_white_backend.dao;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface CategoriaInventarioDao {

    record CategoriaInventarioRow(
            Long id,
            String nombre,
            String descripcion,
            boolean activo,
            OffsetDateTime fechaCreacion
    ) {}

    List<CategoriaInventarioRow> listar(boolean incluirInactivas);

    Optional<CategoriaInventarioRow> buscarPorId(Long id);

    boolean existePorId(Long id);

    boolean existeNombre(String nombre, Long excluirId);

    CategoriaInventarioRow crear(String nombre, String descripcion);

    int actualizar(Long id, String nombre, String descripcion, boolean activo);
}