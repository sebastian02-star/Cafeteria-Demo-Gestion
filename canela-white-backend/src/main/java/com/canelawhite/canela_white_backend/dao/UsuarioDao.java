package com.canelawhite.canela_white_backend.dao;

import com.canelawhite.canela_white_backend.model.Usuario;
import java.util.List;
import java.util.Optional;

public interface UsuarioDao {
    List<Usuario> listar();
    Optional<Usuario> buscarPorId(Integer id);
    Optional<Usuario> buscarPorUsername(String username);
    boolean existePorRol(String rolNombre);
    Usuario crear(Integer rolId, String nombreCompleto, String username, String passwordHash);
    int actualizarActivo(Integer id, boolean activo);
    int actualizar(Integer id, Integer id2, String nombreCompleto, String username, String passwordHash);
    
}
