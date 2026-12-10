package com.canelawhite.canela_white_backend.dao;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class CategoriaInventarioJdbcDao implements CategoriaInventarioDao {

    private final JdbcTemplate jdbcTemplate;

    public CategoriaInventarioJdbcDao(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private CategoriaInventarioRow mapRow(ResultSet rs, int rowNum) throws SQLException {
        return new CategoriaInventarioRow(
                rs.getLong("id"),
                rs.getString("nombre"),
                rs.getString("descripcion"),
                rs.getBoolean("activo"),
                rs.getObject("fecha_creacion", OffsetDateTime.class)
        );
    }

    @Override
    public List<CategoriaInventarioRow> listar(boolean incluirInactivas) {
        String sql = incluirInactivas
                ? """
                  SELECT id, nombre, descripcion, activo, fecha_creacion
                  FROM categoria_inventario
                  ORDER BY nombre ASC
                  """
                : """
                  SELECT id, nombre, descripcion, activo, fecha_creacion
                  FROM categoria_inventario
                  WHERE activo = TRUE
                  ORDER BY nombre ASC
                  """;
        return jdbcTemplate.query(sql, this::mapRow);
    }

    @Override
    public Optional<CategoriaInventarioRow> buscarPorId(Long id) {
        List<CategoriaInventarioRow> rows = jdbcTemplate.query(
                """
                SELECT id, nombre, descripcion, activo, fecha_creacion
                FROM categoria_inventario
                WHERE id = ?
                """,
                this::mapRow,
                id
        );
        return rows.stream().findFirst();
    }

    @Override
    public boolean existePorId(Long id) {
        Boolean exists = jdbcTemplate.queryForObject(
                "SELECT EXISTS(SELECT 1 FROM categoria_inventario WHERE id = ?)",
                Boolean.class,
                id
        );
        return Boolean.TRUE.equals(exists);
    }

    @Override
    public boolean existeNombre(String nombre, Long excluirId) {
        Boolean exists;
        if (excluirId == null) {
            exists = jdbcTemplate.queryForObject(
                    """
                    SELECT EXISTS(
                        SELECT 1 FROM categoria_inventario
                        WHERE LOWER(BTRIM(nombre)) = LOWER(BTRIM(?))
                    )
                    """,
                    Boolean.class,
                    nombre
            );
        } else {
            exists = jdbcTemplate.queryForObject(
                    """
                    SELECT EXISTS(
                        SELECT 1 FROM categoria_inventario
                        WHERE LOWER(BTRIM(nombre)) = LOWER(BTRIM(?))
                          AND id <> ?
                    )
                    """,
                    Boolean.class,
                    nombre,
                    excluirId
            );
        }
        return Boolean.TRUE.equals(exists);
    }

    @Override
    public CategoriaInventarioRow crear(String nombre, String descripcion) {
        return jdbcTemplate.queryForObject(
                """
                INSERT INTO categoria_inventario (nombre, descripcion, activo)
                VALUES (BTRIM(?), ?, TRUE)
                RETURNING id, nombre, descripcion, activo, fecha_creacion
                """,
                this::mapRow,
                nombre,
                descripcion
        );
    }

    @Override
    public int actualizar(Long id, String nombre, String descripcion, boolean activo) {
        return jdbcTemplate.update(
                """
                UPDATE categoria_inventario
                SET nombre = BTRIM(?),
                    descripcion = ?,
                    activo = ?
                WHERE id = ?
                """,
                nombre,
                descripcion,
                activo,
                id
        );
    }
}