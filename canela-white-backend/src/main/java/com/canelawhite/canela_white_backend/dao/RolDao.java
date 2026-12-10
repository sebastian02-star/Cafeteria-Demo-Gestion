package com.canelawhite.canela_white_backend.dao;

import com.canelawhite.canela_white_backend.model.Rol;
import java.util.List;
import java.util.Optional;

public interface RolDao {
    List<Rol> listarActivos();
    Optional<Rol> buscarPorId(Integer id);
    Optional<Rol> buscarPorNombre(String nombre);
}
