package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.InventarioDao;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class InventarioDaoImpl implements InventarioDao {

    private static final String SELECT_BASE = """
            SELECT i.id, i.codigo, i.nombre,
                   i.categoria_id, c.nombre AS categoria_nombre,
                   i.stock_actual, i.stock_minimo, i.costo_unitario,
                   i.activo, i.actualizado_por, i.fecha_creacion, i.fecha_actualizacion
            FROM inventario i
            JOIN categoria_inventario c ON c.id = i.categoria_id
            """;

    private static final RowMapper<InventarioRow> MAPPER = (rs, i) -> new InventarioRow(
            rs.getLong("id"),
            rs.getString("codigo"),
            rs.getString("nombre"),
            rs.getLong("categoria_id"),
            rs.getString("categoria_nombre"),
            rs.getInt("stock_actual"),
            rs.getInt("stock_minimo"),
            rs.getBigDecimal("costo_unitario"),
            rs.getBoolean("activo"),
            rs.getObject("actualizado_por", Integer.class),
            rs.getObject("fecha_creacion", OffsetDateTime.class),
            rs.getObject("fecha_actualizacion", OffsetDateTime.class)
    );

    private final JdbcTemplate jdbc;

    public InventarioDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<InventarioRow> listarTodos(boolean incluirInactivos) {
        if (incluirInactivos) {
            return jdbc.query(SELECT_BASE + " ORDER BY i.nombre ASC, i.id ASC", MAPPER);
        }
        return jdbc.query(SELECT_BASE + " WHERE i.activo = TRUE ORDER BY i.nombre ASC, i.id ASC", MAPPER);
    }

    @Override
    public Optional<InventarioRow> buscarPorId(Long id) {
        return jdbc.query(SELECT_BASE + " WHERE i.id = ?", MAPPER, id).stream().findFirst();
    }

    @Override
    public boolean existeCodigo(String codigo, Long excluirId) {
        if (excluirId == null) {
            Integer count = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM inventario WHERE LOWER(codigo) = LOWER(?)",
                    Integer.class,
                    codigo);
            return count != null && count > 0;
        }
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM inventario WHERE LOWER(codigo) = LOWER(?) AND id <> ?",
                Integer.class,
                codigo,
                excluirId);
        return count != null && count > 0;
    }

    @Override
    public InventarioRow insertar(
            String codigo,
            String nombre,
            Long categoriaId,
            int stockActual,
            int stockMinimo,
            BigDecimal costoUnitario,
            Integer usuarioId
    ) {
        Long id = jdbc.queryForObject(
                """
                INSERT INTO inventario (
                    codigo, nombre, categoria_id,
                    stock_actual, stock_minimo, costo_unitario,
                    activo, actualizado_por
                )
                VALUES (?, ?, ?, ?, ?, ?, TRUE, ?)
                RETURNING id
                """,
                Long.class,
                codigo,
                nombre,
                categoriaId,
                stockActual,
                stockMinimo,
                costoUnitario,
                usuarioId);
        return buscarPorId(id).orElseThrow();
    }

    @Override
    public int actualizar(
            Long id,
            String codigo,
            String nombre,
            Long categoriaId,
            int stockActual,
            int stockMinimo,
            BigDecimal costoUnitario,
            boolean activo,
            Integer usuarioId
    ) {
        return jdbc.update(
                """
                UPDATE inventario
                SET codigo = ?,
                    nombre = ?,
                    categoria_id = ?,
                    stock_actual = ?,
                    stock_minimo = ?,
                    costo_unitario = ?,
                    activo = ?,
                    actualizado_por = ?,
                    fecha_actualizacion = NOW()
                WHERE id = ?
                """,
                codigo,
                nombre,
                categoriaId,
                stockActual,
                stockMinimo,
                costoUnitario,
                activo,
                usuarioId,
                id);
    }

    @Override
    public int cambiarEstado(Long id, boolean activo, Integer usuarioId) {
        return jdbc.update(
                """
                UPDATE inventario
                SET activo = ?,
                    actualizado_por = ?,
                    fecha_actualizacion = NOW()
                WHERE id = ?
                """,
                activo,
                usuarioId,
                id);
    }
}