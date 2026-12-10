package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.ComprobanteDao;
import com.canelawhite.canela_white_backend.model.Comprobante;
import com.canelawhite.canela_white_backend.model.ComprobanteDetalle;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

@Repository
public class ComprobanteDaoImpl implements ComprobanteDao {

    private static final RowMapper<Comprobante> COMPROBANTE_MAPPER = (rs, i) -> new Comprobante(
            rs.getLong("id"),
            rs.getLong("venta_id"),
            rs.getObject("cliente_id", Long.class),
            rs.getString("tipo_comprobante"),
            rs.getString("formato_salida"),
            rs.getString("serie"),
            rs.getInt("correlativo"),
            rs.getString("numero_comprobante"),
            rs.getString("tipo_cliente"),
            rs.getString("tipo_documento"),
            rs.getString("numero_documento"),
            rs.getString("nombre_razon_social"),
            rs.getString("direccion"),
            rs.getBigDecimal("subtotal"),
            rs.getBigDecimal("igv"),
            rs.getBigDecimal("total"),
            rs.getString("estado"),
            rs.getObject("emitido_por", Integer.class),
            rs.getObject("fecha_emision", OffsetDateTime.class));

    private static final RowMapper<ComprobanteDetalle> DETALLE_MAPPER = (rs, i) -> new ComprobanteDetalle(
            rs.getLong("id"),
            rs.getLong("comprobante_id"),
            rs.getLong("detalle_venta_id"),
            rs.getInt("producto_id"),
            rs.getString("producto_nombre"),
            rs.getInt("cantidad"),
            rs.getBigDecimal("precio_unitario"),
            rs.getBigDecimal("subtotal"),
            rs.getBigDecimal("total"));

    private final JdbcTemplate jdbc;

    public ComprobanteDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public int siguienteCorrelativo(String serie) {
        Integer siguiente = jdbc.queryForObject(
                "SELECT COALESCE(MAX(correlativo), 0) + 1 FROM comprobante WHERE serie = ?",
                Integer.class,
                serie);
        return siguiente != null ? siguiente : 1;
    }

    @Override
    public Comprobante insertarComprobante(Long ventaId,
                                           Long clienteId,
                                           String tipoComprobante,
                                           String formatoSalida,
                                           String serie,
                                           int correlativo,
                                           String numeroComprobante,
                                           String tipoCliente,
                                           String tipoDocumento,
                                           String numeroDocumento,
                                           String nombreRazonSocial,
                                           String direccion,
                                           BigDecimal subtotal,
                                           BigDecimal igv,
                                           BigDecimal total,
                                           String estado,
                                           Integer emitidoPor) {
        Long id = jdbc.queryForObject(
                """
                INSERT INTO comprobante (
                    venta_id, cliente_id, tipo_comprobante, formato_salida,
                    serie, correlativo, numero_comprobante,
                    tipo_cliente, tipo_documento, numero_documento,
                    nombre_razon_social, direccion,
                    subtotal, igv, total, estado, emitido_por
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                RETURNING id
                """,
                Long.class,
                ventaId,
                clienteId,
                tipoComprobante,
                formatoSalida,
                serie,
                correlativo,
                numeroComprobante,
                tipoCliente,
                tipoDocumento,
                numeroDocumento,
                nombreRazonSocial,
                direccion,
                subtotal,
                igv,
                total,
                estado,
                emitidoPor);

        return buscarPorId(id).orElseThrow();
    }

    @Override
    public ComprobanteDetalle insertarDetalle(Long comprobanteId,
                                            Long detalleVentaId,
                                            Integer productoId,
                                            int cantidad,
                                            BigDecimal precioUnitario,
                                            BigDecimal subtotal,
                                            BigDecimal total) {
        Long id = jdbc.queryForObject(
                """
                INSERT INTO comprobante_detalle (
                    comprobante_id, detalle_venta_id, producto_id,
                    cantidad, precio_unitario, subtotal, total
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                RETURNING id
                """,
                Long.class,
                comprobanteId,
                detalleVentaId,
                productoId,
                cantidad,
                precioUnitario,
                subtotal,
                total);

        return jdbc.query(
                """
                SELECT cd.id, cd.comprobante_id, cd.detalle_venta_id, cd.producto_id,
                       p.nombre AS producto_nombre, cd.cantidad, cd.precio_unitario,
                       cd.subtotal, cd.total
                FROM comprobante_detalle cd
                JOIN producto p ON p.id = cd.producto_id
                WHERE cd.id = ?
                """,
                DETALLE_MAPPER,
                id).stream().findFirst().orElseThrow();
    }

    @Override
    public int cantidadFacturadaEmitidaPorDetalleVenta(Long detalleVentaId) {
        Integer suma = jdbc.queryForObject(
                """
                SELECT COALESCE(SUM(cd.cantidad), 0)
                FROM comprobante_detalle cd
                JOIN comprobante c ON c.id = cd.comprobante_id
                WHERE cd.detalle_venta_id = ? AND c.estado = 'EMITIDO'
                """,
                Integer.class,
                detalleVentaId);
        return suma != null ? suma : 0;
    }

    @Override
    public Optional<Comprobante> buscarPorId(Long id) {
        return jdbc.query(
                """
                SELECT id, venta_id, cliente_id, tipo_comprobante, formato_salida,
                       serie, correlativo, numero_comprobante,
                       tipo_cliente, tipo_documento, numero_documento,
                       nombre_razon_social, direccion,
                       subtotal, igv, total, estado, emitido_por, fecha_emision
                FROM comprobante
                WHERE id = ?
                """,
                COMPROBANTE_MAPPER,
                id).stream().findFirst();
    }

    @Override
    public List<Comprobante> listarPorVenta(Long ventaId) {
        return jdbc.query(
                """
                SELECT id, venta_id, cliente_id, tipo_comprobante, formato_salida,
                       serie, correlativo, numero_comprobante,
                       tipo_cliente, tipo_documento, numero_documento,
                       nombre_razon_social, direccion,
                       subtotal, igv, total, estado, emitido_por, fecha_emision
                FROM comprobante
                WHERE venta_id = ?
                ORDER BY fecha_emision DESC, id DESC
                """,
                COMPROBANTE_MAPPER,
                ventaId);
    }

    @Override
    public List<Comprobante> listarRecientes(int limite) {
        return jdbc.query(
                """
                SELECT id, venta_id, cliente_id, tipo_comprobante, formato_salida,
                       serie, correlativo, numero_comprobante,
                       tipo_cliente, tipo_documento, numero_documento,
                       nombre_razon_social, direccion,
                       subtotal, igv, total, estado, emitido_por, fecha_emision
                FROM comprobante
                ORDER BY fecha_emision DESC, id DESC
                LIMIT ?
                """,
                COMPROBANTE_MAPPER,
                limite);
    }

    @Override
    public List<ComprobanteDetalle> listarDetallesPorComprobante(Long comprobanteId) {
        return jdbc.query(
                """
                SELECT cd.id, cd.comprobante_id, cd.detalle_venta_id, cd.producto_id,
                       p.nombre AS producto_nombre, cd.cantidad, cd.precio_unitario,
                       cd.subtotal, cd.total
                FROM comprobante_detalle cd
                JOIN producto p ON p.id = cd.producto_id
                WHERE cd.comprobante_id = ?
                ORDER BY cd.id
                """,
                DETALLE_MAPPER,
                comprobanteId);
    }

    @Override
    public int anularComprobante(Long id) {
        return jdbc.update(
                """
                UPDATE comprobante
                SET estado = 'ANULADO'
                WHERE id = ? AND estado = 'EMITIDO'
                """,
                id);
    }
}