package com.canelawhite.canela_white_backend.security;

import com.canelawhite.canela_white_backend.dao.UsuarioDao;
import com.canelawhite.canela_white_backend.model.Usuario;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UsuarioDao usuarioDao;

    public JwtAuthFilter(JwtService jwtService, UsuarioDao usuarioDao) {
        this.jwtService = jwtService;
        this.usuarioDao = usuarioDao;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            try {
                String username = jwtService.extraerUsername(header.substring(7))
                        .trim().toLowerCase(Locale.ROOT);
                usuarioDao.buscarPorUsername(username)
                        .filter(Usuario::activo)
                        .ifPresent(u -> {
                            var auth = new UsernamePasswordAuthenticationToken(
                                    new AuthUser(u.id(), u.username(), u.rolNombre()),
                                    null,
                                    List.of(new SimpleGrantedAuthority("ROLE_" + u.rolNombre())));
                            SecurityContextHolder.getContext().setAuthentication(auth);
                        });
            } catch (JwtException | IllegalArgumentException e) {
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(request, response);
    }
}