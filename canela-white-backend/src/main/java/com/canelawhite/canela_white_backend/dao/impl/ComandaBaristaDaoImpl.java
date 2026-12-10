package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.ComandaBaristaDao;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class ComandaBaristaDaoImpl implements ComandaBaristaDao {

    private static final String SELECT_BASE = """
            SELECT id, venta_id, nombre_cliente, estado, fecha_creacion, fecha_actualizacion
            FROM comanda_barista
            """;

    private static final RowMapper<ComandaRow> MAPPER = (rs, i) -> new ComandaRow(
            rs.getLong("id"),
            rs.getLong("venta_id"),
            rs.getString("nombre_cliente"),
            rs.getString("estado"),
            rs.getObject("fecha_creacion", OffsetDateTime.class),
            rs.getObject("fecha_actualizacion", OffsetDateTime.class));

    private final JdbcTemplate jdbc;

    public ComandaBaristaDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public ComandaRow crear(Long ventaId, String nombreCliente) {
        Long id = jdbc.queryForObject(
                "INSERT INTO comanda_barista (venta_id, nombre_cliente) VALUES (?, ?) RETURNING id",
                Long.class, ventaId, nombreCliente);
        return buscarPorId(id).orElseThrow();
    }

    @Override
    public List<ComandaRow> listarActivas() {
        return jdbc.query(
                SELECT_BASE + " WHERE estado IN ('PENDIENTE', 'EN_PREPARACION') ORDER BY fecha_creacion ASC, id ASC",
                MAPPER);
    }

    @Override
    public List<ComandaRow> listarTodas() {
        return jdbc.query(SELECT_BASE + " ORDER BY fecha_creacion DESC, id DESC", MAPPER);
    }

    @Override
    public Optional<ComandaRow> buscarPorId(Long id) {
        return jdbc.query(SELECT_BASE + " WHERE id = ?", MAPPER, id).stream().findFirst();
    }

    @Override
    public Optional<ComandaRow> buscarPorVentaId(Long ventaId) {
        return jdbc.query(SELECT_BASE + " WHERE venta_id = ?", MAPPER, ventaId).stream().findFirst();
    }

    @Override
    public int actualizarEstado(Long id, String nuevoEstado) {
        return jdbc.update(
                "UPDATE comanda_barista SET estado = ?, fecha_actualizacion = now() WHERE id = ?",
                nuevoEstado, id);
    }

    @Override
    public int actualizarEstadoConIncidencia(Long id,
                                             String nuevoEstado,
                                             Boolean dineroDevuelto,
                                             String detalleIncidencia,
                                             Integer actualizadaPor) {
        return jdbc.update(
                """
                UPDATE comanda_barista
                SET estado = ?,
                    dinero_devuelto = ?,
                    detalle_incidencia = ?,
                    actualizada_por = ?,
                    fecha_actualizacion = now()
                WHERE id = ?
                """,
                nuevoEstado, dineroDevuelto, detalleIncidencia, actualizadaPor, id);
    }
}