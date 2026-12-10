package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.UsuarioDao;
import com.canelawhite.canela_white_backend.model.Usuario;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class UsuarioDaoImpl implements UsuarioDao {

    private static final String SELECT_BASE = """
            SELECT u.id, u.rol_id, r.nombre AS rol_nombre, u.nombre_completo, u.username,
                   u.password_hash, u.activo, u.fecha_creacion
            FROM usuario u
            JOIN rol r ON r.id = u.rol_id
            """;

    private static final RowMapper<Usuario> MAPPER = (rs, i) -> new Usuario(
            rs.getInt("id"),
            rs.getInt("rol_id"),
            rs.getString("rol_nombre"),
            rs.getString("nombre_completo"),
            rs.getString("username"),
            rs.getString("password_hash"),
            rs.getBoolean("activo"),
            rs.getObject("fecha_creacion", OffsetDateTime.class));

    private final JdbcTemplate jdbc;

    public UsuarioDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<Usuario> listar() {
        return jdbc.query(SELECT_BASE + " ORDER BY u.id ASC", MAPPER);
    }

    @Override
    public Optional<Usuario> buscarPorId(Integer id) {
        return jdbc.query(SELECT_BASE + " WHERE u.id = ?", MAPPER, id)
                .stream()
                .findFirst();
    }

    @Override
    public Optional<Usuario> buscarPorUsername(String username) {
        return jdbc.query(SELECT_BASE + " WHERE LOWER(u.username) = LOWER(?)", MAPPER, username)
                .stream()
                .findFirst();
    }

    @Override
    public boolean existePorRol(String rolNombre) {
        Boolean existe = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM usuario u JOIN rol r ON r.id = u.rol_id WHERE r.nombre = ?)",
                Boolean.class,
                rolNombre);
        return Boolean.TRUE.equals(existe);
    }

    @Override
    public Usuario crear(Integer rolId, String nombreCompleto, String username, String passwordHash) {
        Integer id = jdbc.queryForObject(
                "INSERT INTO usuario (rol_id, nombre_completo, username, password_hash) "
                        + "VALUES (?, ?, ?, ?) RETURNING id",
                Integer.class,
                rolId,
                nombreCompleto,
                username,
                passwordHash);
        return buscarPorId(id).orElseThrow();
    }

    @Override
    public int actualizarActivo(Integer id, boolean activo) {
        return jdbc.update("UPDATE usuario SET activo = ? WHERE id = ?", activo, id);
    }

    @Override
    public int actualizar(Integer id, Integer rolId, String nombreCompleto, String username, String passwordHash) {
        if (passwordHash != null) {
            return jdbc.update(
                    "UPDATE usuario SET rol_id = ?, nombre_completo = ?, username = ?, password_hash = ? WHERE id = ?",
                    rolId,
                    nombreCompleto,
                    username,
                    passwordHash,
                    id);
        }
        return jdbc.update(
                "UPDATE usuario SET rol_id = ?, nombre_completo = ?, username = ? WHERE id = ?",
                rolId,
                nombreCompleto,
                username,
                id);
    }
}