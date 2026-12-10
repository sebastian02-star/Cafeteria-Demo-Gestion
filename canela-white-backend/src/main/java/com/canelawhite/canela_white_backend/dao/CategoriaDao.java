package com.canelawhite.canela_white_backend.dao;

import java.util.List;
import java.util.Optional;

public interface CategoriaDao {
    record CategoriaRow(Integer id, String nombre) {}

    List<CategoriaRow> listar();
    Optional<CategoriaRow> buscarPorId(Integer id);
    boolean existePorId(Integer id);
    Optional<CategoriaRow> buscarPorNombre(String nombre);
    CategoriaRow crear(String nombre);
    int actualizar(Integer id, String nombre);
}