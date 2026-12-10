package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.UsuarioDao;
import com.canelawhite.canela_white_backend.dto.LoginRequest;
import com.canelawhite.canela_white_backend.dto.LoginResponse;
import com.canelawhite.canela_white_backend.exception.ApiException;
import com.canelawhite.canela_white_backend.model.Usuario;
import com.canelawhite.canela_white_backend.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UsuarioDao usuarioDao;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;

    public AuthService(UsuarioDao usuarioDao, PasswordEncoder encoder, JwtService jwtService) {
        this.usuarioDao = usuarioDao;
        this.encoder = encoder;
        this.jwtService = jwtService;
    }

    public LoginResponse login(LoginRequest req) {
        Usuario u = usuarioDao.buscarPorUsername(req.username().trim().toLowerCase())
                .filter(Usuario::activo)
                .filter(x -> encoder.matches(req.password(), x.passwordHash()))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED,
                        "CREDENCIALES_INVALIDAS", "Usuario o contraseña incorrectos"));

        return new LoginResponse(jwtService.generar(u.username()), "Bearer", u.id(), u.username(),
                u.nombreCompleto(), u.rolNombre(), jwtService.getExpirationMinutes());
    }
}
