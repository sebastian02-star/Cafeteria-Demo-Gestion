package com.canelawhite.canela_white_backend.controller;

import com.canelawhite.canela_white_backend.dto.LoginRequest;
import com.canelawhite.canela_white_backend.dto.LoginResponse;
import com.canelawhite.canela_white_backend.dto.UsuarioResponse;
import com.canelawhite.canela_white_backend.security.AuthUser;
import com.canelawhite.canela_white_backend.service.AuthService;
import com.canelawhite.canela_white_backend.service.UsuarioService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UsuarioService usuarioService;

    public AuthController(AuthService authService, UsuarioService usuarioService) {
        this.authService = authService;
        this.usuarioService = usuarioService;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public UsuarioResponse me(@AuthenticationPrincipal AuthUser actual) {
        return usuarioService.obtener(actual.id());
    }
}
