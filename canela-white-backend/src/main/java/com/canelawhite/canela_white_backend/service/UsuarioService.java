package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.RolDao;
import com.canelawhite.canela_white_backend.dao.UsuarioDao;
import com.canelawhite.canela_white_backend.dto.RolResponse;
import com.canelawhite.canela_white_backend.dto.UsuarioCreateRequest;
import com.canelawhite.canela_white_backend.dto.UsuarioResponse;
import com.canelawhite.canela_white_backend.dto.UsuarioUpdateRequest;
import com.canelawhite.canela_white_backend.exception.ApiException;
import com.canelawhite.canela_white_backend.model.Rol;
import com.canelawhite.canela_white_backend.model.Usuario;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioService {

    private static final String NAME_REGEX = "^[\\p{L}\\s'.-]+$";

    private final UsuarioDao usuarioDao;
    private final RolDao rolDao;
    private final PasswordEncoder encoder;

    public UsuarioService(UsuarioDao usuarioDao, RolDao rolDao, PasswordEncoder encoder) {
        this.usuarioDao = usuarioDao;
        this.rolDao = rolDao;
        this.encoder = encoder;
    }

    public List<UsuarioResponse> listar() {
        return usuarioDao.listar().stream().map(UsuarioResponse::from).toList();
    }

    public UsuarioResponse obtener(Integer id) {
        return usuarioDao.buscarPorId(id).map(UsuarioResponse::from)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                        "USUARIO_NO_ENCONTRADO", "El usuario no existe"));
    }

    public List<RolResponse> listarRoles() {
        return rolDao.listarActivos().stream()
                .map(r -> new RolResponse(r.id(), r.nombre())).toList();
    }

    @Transactional
    public UsuarioResponse crear(UsuarioCreateRequest req) {
        String username = req.username().trim().toLowerCase();
        String nombreCompleto = req.nombreCompleto().trim().replaceAll("\\s+", " ");

        validarNombre(nombreCompleto);

        Rol rol = rolDao.buscarPorId(req.rolId()).filter(Rol::activo)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST,
                        "ROL_INVALIDO", "El rol indicado no existe o está inactivo"));

        if (usuarioDao.buscarPorUsername(username).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "USUARIO_DUPLICADO", "Ese nombre de usuario ya existe");
        }

        Usuario nuevo = usuarioDao.crear(rol.id(), nombreCompleto, username,
                encoder.encode(req.password()));
        return UsuarioResponse.from(nuevo);
    }

    @Transactional
    public UsuarioResponse cambiarEstado(Integer id, boolean activo, Integer idUsuarioActual) {
        if (id.equals(idUsuarioActual) && !activo) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "AUTO_DESACTIVACION", "No puedes desactivar tu propio usuario");
        }
        if (usuarioDao.actualizarActivo(id, activo) == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND, "USUARIO_NO_ENCONTRADO", "El usuario no existe");
        }
        return obtener(id);
    }

    @Transactional
    public UsuarioResponse actualizar(Integer id, UsuarioUpdateRequest req) {
        obtener(id);

        String username = req.username().trim().toLowerCase();
        String nombreCompleto = req.nombreCompleto().trim().replaceAll("\\s+", " ");

        validarNombre(nombreCompleto);

        Rol rol = rolDao.buscarPorId(req.rolId()).filter(Rol::activo)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST,
                        "ROL_INVALIDO", "El rol indicado no existe o está inactivo"));

        usuarioDao.buscarPorUsername(username).ifPresent(existente -> {
            if (!existente.id().equals(id)) {
                throw new ApiException(HttpStatus.CONFLICT,
                        "USUARIO_DUPLICADO", "Ese nombre de usuario ya existe");
            }
        });

        String rawPass = req.password();
        String passwordHash = null;
        if (rawPass != null && !rawPass.isEmpty()) {
            if (rawPass.length() < 8 || rawPass.length() > 72) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "PASSWORD_INVALIDA", "La contraseña debe tener entre 8 y 72 caracteres");
            }
            passwordHash = encoder.encode(rawPass);
        }

        if (usuarioDao.actualizar(id, rol.id(), nombreCompleto, username, passwordHash) == 0) {
            throw new ApiException(HttpStatus.NOT_FOUND,
                    "USUARIO_NO_ENCONTRADO", "El usuario no existe");
        }

        return obtener(id);
    }

    private void validarNombre(String nombreCompleto) {
        if (nombreCompleto.isEmpty() || !nombreCompleto.matches(NAME_REGEX)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "NOMBRE_INVALIDO", "El nombre completo solo puede contener letras y espacios");
        }
    }
}