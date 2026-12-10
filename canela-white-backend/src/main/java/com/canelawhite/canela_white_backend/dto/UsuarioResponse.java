package com.canelawhite.canela_white_backend.dto;

import com.canelawhite.canela_white_backend.model.Usuario;
import java.time.OffsetDateTime;

public record UsuarioResponse(
        Integer id,
        String username,
        String nombreCompleto,
        String rol,
        boolean activo,
        OffsetDateTime fechaCreacion) {

    public static UsuarioResponse from(Usuario u) {
        return new UsuarioResponse(u.id(), u.username(), u.nombreCompleto(),
                u.rolNombre(), u.activo(), u.fechaCreacion());
    }
}
