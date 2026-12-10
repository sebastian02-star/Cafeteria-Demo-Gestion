package com.canelawhite.canela_white_backend.dao;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProductoDao {
    record ProductoRow(
            Integer id,
            Integer categoriaId,
            String categoriaNombre,
            String nombre,
            BigDecimal precio,
            boolean activo) {}

    List<ProductoRow> listar(boolean soloActivos);
    Optional<ProductoRow> buscarPorId(Integer id);
    ProductoRow crear(Integer categoriaId, String nombre, BigDecimal precio);
    int actualizar(Integer id, Integer categoriaId, String nombre, BigDecimal precio, boolean activo);
}