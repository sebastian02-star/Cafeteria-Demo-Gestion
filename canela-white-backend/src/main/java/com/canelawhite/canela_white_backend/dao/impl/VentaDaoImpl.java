package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.VentaDao;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class VentaDaoImpl implements VentaDao {

    private static final RowMapper<VentaRow> VENTA_MAPPER = (rs, i) -> new VentaRow(
            rs.getLong("id"),
            rs.getObject("fecha", OffsetDateTime.class),
            rs.getInt("usuario_id"),
            rs.getBigDecimal("igv_porcentaje"),
            rs.getBigDecimal("subtotal"),
            rs.getBigDecimal("igv"),
            rs.getBigDecimal("total"),
            rs.getString("estado"),
            rs.getObject("anulada_por", Integer.class),
            rs.getString("motivo_anulacion"),
            rs.getObject("fecha_anulacion", OffsetDateTime.class));

    private static final RowMapper<DetalleVentaRow> DETALLE_MAPPER = (rs, i) -> new DetalleVentaRow(
            rs.getLong("id"),
            rs.getLong("venta_id"),
            rs.getInt("producto_id"),
            rs.getString("producto_nombre"),
            rs.getInt("cantidad"),
            rs.getBigDecimal("precio_unitario"),
            rs.getBigDecimal("subtotal"),
            rs.getString("nota"));

    private static final RowMapper<PagoRow> PAGO_MAPPER = (rs, i) -> new PagoRow(
            rs.getLong("id"),
            rs.getLong("venta_id"),
            rs.getString("metodo"),
            rs.getBigDecimal("monto_recibido"),
            rs.getBigDecimal("vuelto"),
            rs.getObject("fecha", OffsetDateTime.class));

    private final JdbcTemplate jdbc;

    public VentaDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public VentaRow insertarVenta(Integer usuarioId, BigDecimal igvPorcentaje,
                                BigDecimal subtotal, BigDecimal igv, BigDecimal total) {
        Long id = jdbc.queryForObject(
                "INSERT INTO venta (usuario_id, igv_porcentaje, subtotal, igv, total) "
                        + "VALUES (?, ?, ?, ?, ?) RETURNING id",
                Long.class, usuarioId, igvPorcentaje, subtotal, igv, total);
        return buscarPorId(id).orElseThrow();
    }

    @Override
    public DetalleVentaRow insertarDetalle(Long ventaId, Integer productoId, Integer cantidad,
                                           BigDecimal precioUnitario, BigDecimal subtotal, String nota) {
        Long id = jdbc.queryForObject(
                "INSERT INTO detalle_venta (venta_id, producto_id, cantidad, precio_unitario, subtotal, nota) "
                        + "VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
                Long.class, ventaId, productoId, cantidad, precioUnitario, subtotal, nota);
        return jdbc.query("""
                SELECT dv.id, dv.venta_id, dv.producto_id, p.nombre AS producto_nombre,
                       dv.cantidad, dv.precio_unitario, dv.subtotal, dv.nota
                FROM detalle_venta dv
                JOIN producto p ON p.id = dv.producto_id
                WHERE dv.id = ?
                """, DETALLE_MAPPER, id).stream().findFirst().orElseThrow();
    }

    @Override
    public PagoRow insertarPago(Long ventaId, String metodo, BigDecimal montoRecibido, BigDecimal vuelto) {
        Long id = jdbc.queryForObject(
                "INSERT INTO pago (venta_id, metodo, monto_recibido, vuelto) "
                        + "VALUES (?, ?, ?, ?) RETURNING id",
                Long.class, ventaId, metodo, montoRecibido, vuelto);
        return jdbc.query(
                "SELECT id, venta_id, metodo, monto_recibido, vuelto, fecha FROM pago WHERE id = ?",
                PAGO_MAPPER, id).stream().findFirst().orElseThrow();
    }

    @Override
    public Optional<VentaRow> buscarPorId(Long id) {
        return jdbc.query("""
                SELECT id, fecha, usuario_id, igv_porcentaje, subtotal, igv, total,
                       estado, anulada_por, motivo_anulacion, fecha_anulacion
                FROM venta WHERE id = ?
                """, VENTA_MAPPER, id).stream().findFirst();
    }

    @Override
    public List<VentaRow> listarRecientes(int limite) {
        return jdbc.query("""
                SELECT id, fecha, usuario_id, igv_porcentaje, subtotal, igv, total,
                       estado, anulada_por, motivo_anulacion, fecha_anulacion
                FROM venta ORDER BY fecha DESC, id DESC LIMIT ?
                """, VENTA_MAPPER, limite);
    }

    @Override
    public List<DetalleVentaRow> listarDetallesPorVenta(Long ventaId) {
        return jdbc.query("""
                SELECT dv.id, dv.venta_id, dv.producto_id, p.nombre AS producto_nombre,
                       dv.cantidad, dv.precio_unitario, dv.subtotal, dv.nota
                FROM detalle_venta dv
                JOIN producto p ON p.id = dv.producto_id
                WHERE dv.venta_id = ? ORDER BY dv.id
                """, DETALLE_MAPPER, ventaId);
    }

    @Override
    public Optional<PagoRow> buscarPagoPorVenta(Long ventaId) {
        return jdbc.query(
                "SELECT id, venta_id, metodo, monto_recibido, vuelto, fecha FROM pago WHERE venta_id = ?",
                PAGO_MAPPER, ventaId).stream().findFirst();
    }

    @Override
    public int anularVenta(Long id, Integer anuladaPor, String motivoAnulacion) {
        return jdbc.update("""
                UPDATE venta
                SET estado = 'ANULADA', anulada_por = ?, motivo_anulacion = ?, fecha_anulacion = now()
                WHERE id = ? AND estado = 'PAGADA'
                """, anuladaPor, motivoAnulacion, id);
    }

    @Override
    public int anularVentaConIncidencia(Long id,
                                        Integer anuladaPor,
                                        String motivoAnulacion,
                                        Boolean dineroDevuelto,
                                        String detalleIncidencia,
                                        boolean canceladaDesdeBarista) {
        return jdbc.update(
                """
                UPDATE venta
                SET estado = 'ANULADA',
                    anulada_por = ?,
                    motivo_anulacion = ?,
                    fecha_anulacion = now(),
                    dinero_devuelto = ?,
                    detalle_incidencia = ?,
                    cancelada_desde_barista = ?
                WHERE id = ? AND estado = 'PAGADA'
                """,
                anuladaPor, motivoAnulacion, dineroDevuelto, detalleIncidencia, canceladaDesdeBarista, id);
    }

    @Override
    public int actualizarTotalesVenta(Long id,
                                      BigDecimal igvPorcentaje,
                                      BigDecimal subtotal,
                                      BigDecimal igv,
                                      BigDecimal total) {
        return jdbc.update(
                """
                UPDATE venta
                SET igv_porcentaje = ?, subtotal = ?, igv = ?, total = ?
                WHERE id = ? AND estado = 'PAGADA'
                """,
                igvPorcentaje, subtotal, igv, total, id);
    }

    @Override
    public void eliminarDetallesPorVenta(Long ventaId) {
        jdbc.update("DELETE FROM detalle_venta WHERE venta_id = ?", ventaId);
    }
}