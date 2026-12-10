package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.MovimientoInventarioDao;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class MovimientoInventarioDaoImpl implements MovimientoInventarioDao {

    private static final String SELECT_CON_DETALLE = """
            SELECT m.id,
                   m.inventario_id,
                   i.codigo AS codigo_item,
                   i.nombre AS nombre_item,
                   i.categoria_id,
                   c.nombre AS categoria_nombre,
                   m.tipo,
                   m.cantidad,
                   m.costo_unitario,
                   m.stock_anterior,
                   m.stock_resultante,
                   m.motivo,
                   m.usuario_id,
                   m.fecha_creacion
            FROM movimiento_inventario m
            JOIN inventario i ON i.id = m.inventario_id
            JOIN categoria_inventario c ON c.id = i.categoria_id
            """;

    private static final RowMapper<MovimientoInventarioRow> MAPPER = (rs, rowNum) -> new MovimientoInventarioRow(
            rs.getLong("id"),
            rs.getLong("inventario_id"),
            rs.getString("codigo_item"),
            rs.getString("nombre_item"),
            rs.getLong("categoria_id"),
            rs.getString("categoria_nombre"),
            rs.getString("tipo"),
            rs.getInt("cantidad"),
            rs.getBigDecimal("costo_unitario"),
            rs.getInt("stock_anterior"),
            rs.getInt("stock_resultante"),
            rs.getString("motivo"),
            rs.getObject("usuario_id", Integer.class),
            rs.getObject("fecha_creacion", OffsetDateTime.class)
    );

    private final JdbcTemplate jdbc;

    public MovimientoInventarioDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public MovimientoInventarioRow insertar(
            Long inventarioId,
            String tipo,
            int cantidad,
            BigDecimal costoUnitario,
            int stockAnterior,
            int stockResultante,
            String motivo,
            Integer usuarioId
    ) {
        Long id = jdbc.queryForObject(
                """
                INSERT INTO movimiento_inventario (
                    inventario_id,
                    tipo,
                    cantidad,
                    costo_unitario,
                    stock_anterior,
                    stock_resultante,
                    motivo,
                    usuario_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id
                """,
                Long.class,
                inventarioId,
                tipo,
                cantidad,
                costoUnitario,
                stockAnterior,
                stockResultante,
                motivo,
                usuarioId);

        return jdbc.query(SELECT_CON_DETALLE + " WHERE m.id = ?", MAPPER, id)
                .stream()
                .findFirst()
                .orElseThrow();
    }

    @Override
    public List<MovimientoInventarioRow> listar(String tipo) {
        if (tipo == null || tipo.isBlank() || "TODOS".equalsIgnoreCase(tipo.trim())) {
            return jdbc.query(
                    SELECT_CON_DETALLE + " ORDER BY m.fecha_creacion DESC, m.id DESC",
                    MAPPER);
        }
        return jdbc.query(
                SELECT_CON_DETALLE + " WHERE m.tipo = ? ORDER BY m.fecha_creacion DESC, m.id DESC",
                MAPPER,
                tipo.trim().toUpperCase());
    }
}