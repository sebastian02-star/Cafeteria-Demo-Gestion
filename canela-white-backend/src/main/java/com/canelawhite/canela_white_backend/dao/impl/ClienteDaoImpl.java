package com.canelawhite.canela_white_backend.dao.impl;

import com.canelawhite.canela_white_backend.dao.ClienteDao;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class ClienteDaoImpl implements ClienteDao {

    private static final String SELECT_BASE = """
            SELECT id,
                   tipo_cliente,
                   tipo_documento,
                   numero_documento,
                   nombres,
                   apellidos,
                   razon_social,
                   CASE
                       WHEN tipo_cliente = 'CORPORATIVO' THEN COALESCE(razon_social, nombre_razon_social)
                       ELSE COALESCE(NULLIF(TRIM(CONCAT_WS(' ', nombres, apellidos)), ''), nombre_razon_social)
                   END AS nombre_completo_o_razon_social,
                   direccion,
                   telefono,
                   correo,
                   activo,
                   fecha_creacion,
                   fecha_actualizacion
            FROM cliente
            """;

    private static final String INSERT_CLIENTE_SQL = """
            INSERT INTO cliente (
                tipo_cliente,
                tipo_documento,
                numero_documento,
                nombres,
                apellidos,
                razon_social,
                nombre_razon_social,
                direccion,
                activo,
                fecha_creacion,
                fecha_actualizacion
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE, NOW(), NOW())
            """;

    private static final String INSERT_CLIENTE_COMPLETO_SQL = """
            INSERT INTO cliente (
                tipo_cliente,
                tipo_documento,
                numero_documento,
                nombres,
                apellidos,
                razon_social,
                nombre_razon_social,
                direccion,
                telefono,
                correo,
                activo,
                fecha_creacion,
                fecha_actualizacion
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
            """;

    private static final String UPDATE_CLIENTE_SQL = """
            UPDATE cliente
               SET tipo_cliente = ?,
                   tipo_documento = ?,
                   numero_documento = ?,
                   nombres = ?,
                   apellidos = ?,
                   razon_social = ?,
                   nombre_razon_social = ?,
                   direccion = ?,
                   telefono = ?,
                   correo = ?,
                   activo = ?,
                   fecha_actualizacion = NOW()
             WHERE id = ?
            """;

    private static final String CAMBIAR_ESTADO_SQL = """
            UPDATE cliente
               SET activo = ?,
                   fecha_actualizacion = NOW()
             WHERE id = ?
            """;

    private final JdbcTemplate jdbc;

    public ClienteDaoImpl(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private ClienteRow mapRow(ResultSet rs, int rowNum) throws SQLException {
        return new ClienteRow(
                rs.getLong("id"),
                rs.getString("tipo_cliente"),
                rs.getString("tipo_documento"),
                rs.getString("numero_documento"),
                rs.getString("nombres"),
                rs.getString("apellidos"),
                rs.getString("razon_social"),
                rs.getString("nombre_completo_o_razon_social"),
                rs.getString("direccion"),
                rs.getString("telefono"),
                rs.getString("correo"),
                rs.getBoolean("activo"),
                rs.getObject("fecha_creacion", OffsetDateTime.class),
                rs.getObject("fecha_actualizacion", OffsetDateTime.class)
        );
    }

    @Override
    public List<ClienteRow> listar(String tipoCliente, String buscar, boolean incluirInactivos) {
        StringBuilder sql = new StringBuilder(SELECT_BASE).append(" WHERE 1 = 1");
        List<Object> params = new ArrayList<>();

        if (!incluirInactivos) {
            sql.append(" AND activo = TRUE");
        }
        if (tipoCliente != null && !tipoCliente.isBlank()) {
            sql.append(" AND tipo_cliente = ?");
            params.add(tipoCliente.trim().toUpperCase());
        }
        if (buscar != null && !buscar.isBlank()) {
            String patron = "%" + buscar.trim() + "%";
            sql.append("""
                     AND (
                        numero_documento ILIKE ?
                        OR nombres ILIKE ?
                        OR apellidos ILIKE ?
                        OR razon_social ILIKE ?
                        OR CONCAT_WS(' ', nombres, apellidos) ILIKE ?
                     )
                    """);
            params.add(patron);
            params.add(patron);
            params.add(patron);
            params.add(patron);
            params.add(patron);
        }

        sql.append(" ORDER BY nombre_completo_o_razon_social ASC, id DESC");
        return jdbc.query(sql.toString(), this::mapRow, params.toArray());
    }

    @Override
    public Optional<ClienteRow> buscarPorId(Long id) {
        List<ClienteRow> rows = jdbc.query(
                SELECT_BASE + " WHERE id = ?",
                this::mapRow,
                id
        );
        return rows.stream().findFirst();
    }

    @Override
    public Optional<ClienteRow> buscarPorDocumento(String numeroDocumento) {
        List<ClienteRow> rows = jdbc.query(
                SELECT_BASE + " WHERE numero_documento = ?",
                this::mapRow,
                numeroDocumento
        );
        return rows.stream().findFirst();
    }

    @Override
    public Long asegurarClienteDesdeComprobante(
            Long clienteId,
            String tipoCliente,
            String tipoDocumento,
            String numeroDocumento,
            String nombreRazonSocial,
            String direccion
    ) {
        if (clienteId != null) {
            Optional<ClienteRow> existentePorId = buscarPorId(clienteId);
            if (existentePorId.isPresent()) {
                ClienteRow actual = existentePorId.get();
                if (!actual.activo()) {
                    jdbc.update("UPDATE cliente SET activo = TRUE, fecha_actualizacion = NOW() WHERE id = ?", actual.id());
                }
                if (direccion != null && !direccion.isBlank() && (actual.direccion() == null || actual.direccion().isBlank())) {
                    jdbc.update("UPDATE cliente SET direccion = ?, fecha_actualizacion = NOW() WHERE id = ?", direccion, actual.id());
                }
                return actual.id();
            }
        }

        if (numeroDocumento != null && !numeroDocumento.isBlank()) {
            Optional<ClienteRow> existentePorDoc = buscarPorDocumento(numeroDocumento.trim());
            if (existentePorDoc.isPresent()) {
                ClienteRow actual = existentePorDoc.get();
                if (!actual.activo()) {
                    jdbc.update("UPDATE cliente SET activo = TRUE, fecha_actualizacion = NOW() WHERE id = ?", actual.id());
                }
                if (direccion != null && !direccion.isBlank() && (actual.direccion() == null || actual.direccion().isBlank())) {
                    jdbc.update("UPDATE cliente SET direccion = ?, fecha_actualizacion = NOW() WHERE id = ?", direccion, actual.id());
                }
                return actual.id();
            }
        }

        final String nombreLimpio = nombreRazonSocial == null ? "" : nombreRazonSocial.trim();
        final boolean tieneDoc = numeroDocumento != null && !numeroDocumento.isBlank();
        final boolean esClienteGenerico = nombreLimpio.isEmpty()
                || "CLIENTE VARIOS".equalsIgnoreCase(nombreLimpio)
                || "CLIENTE".equalsIgnoreCase(nombreLimpio);

        if (!tieneDoc && esClienteGenerico) {
            return null;
        }

        final String tipoCli = "CORPORATIVO".equalsIgnoreCase(tipoCliente) ? "CORPORATIVO" : "PERSONA_NATURAL";
        final String tipoDoc = tieneDoc
                ? (tipoDocumento != null && !tipoDocumento.isBlank()
                        ? tipoDocumento.trim().toUpperCase()
                        : ("CORPORATIVO".equals(tipoCli) ? "RUC" : "DNI"))
                : "SIN_DOC";
        final String numDocFinal = tieneDoc ? numeroDocumento.trim() : null;

        final String nombresFinal;
        final String apellidosFinal;
        final String razonSocialFinal;

        if ("CORPORATIVO".equals(tipoCli)) {
            razonSocialFinal = nombreLimpio;
            nombresFinal = null;
            apellidosFinal = null;
        } else {
            String[] partes = nombreLimpio.split("\\s+", 2);
            nombresFinal = partes[0];
            apellidosFinal = partes.length > 1 ? partes[1] : "";
            razonSocialFinal = null;
        }

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(INSERT_CLIENTE_SQL, Statement.RETURN_GENERATED_KEYS);
            ps.setString(1, tipoCli);
            ps.setString(2, tipoDoc);
            ps.setString(3, numDocFinal);
            ps.setString(4, nombresFinal);
            ps.setString(5, apellidosFinal);
            ps.setString(6, razonSocialFinal);
            ps.setString(7, nombreLimpio);
            ps.setString(8, direccion);
            return ps;
        }, keyHolder);

        Number key = keyHolder.getKey();
        if (key != null) {
            return key.longValue();
        }

        Map<String, Object> keys = keyHolder.getKeys();
        if (keys != null && keys.get("id") instanceof Number numId) {
            return numId.longValue();
        }

        return null;
    }

    @Override
    public Long crear(
            String tipoCliente,
            String tipoDocumento,
            String numeroDocumento,
            String nombres,
            String apellidos,
            String razonSocial,
            String nombreRazonSocial,
            String direccion,
            String telefono,
            String correo,
            boolean activo
    ) {
        final String tipoCliFinal = tipoCliente;
        final String tipoDocFinal = tipoDocumento;
        final String numDocFinal = numeroDocumento;
        final String nombresFinal = nombres;
        final String apellidosFinal = apellidos;
        final String razonSocialFinal = razonSocial;
        final String nombreRazonSocialFinal = nombreRazonSocial;
        final String direccionFinal = direccion;
        final String telefonoFinal = telefono;
        final String correoFinal = correo;
        final boolean activoFinal = activo;

        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    INSERT_CLIENTE_COMPLETO_SQL,
                    new String[] { "id" }
            );
            ps.setString(1, tipoCliFinal);
            ps.setString(2, tipoDocFinal);
            ps.setString(3, numDocFinal);
            ps.setString(4, nombresFinal);
            ps.setString(5, apellidosFinal);
            ps.setString(6, razonSocialFinal);
            ps.setString(7, nombreRazonSocialFinal);
            ps.setString(8, direccionFinal);
            ps.setString(9, telefonoFinal);
            ps.setString(10, correoFinal);
            ps.setBoolean(11, activoFinal);
            return ps;
        }, keyHolder);

        Map<String, Object> keys = keyHolder.getKeys();
        if (keys != null && keys.get("id") instanceof Number numId) {
            return numId.longValue();
        }

        Number key = keyHolder.getKey();
        return key != null ? key.longValue() : null;
    }

    @Override
    public int actualizar(
            Long id,
            String tipoCliente,
            String tipoDocumento,
            String numeroDocumento,
            String nombres,
            String apellidos,
            String razonSocial,
            String nombreRazonSocial,
            String direccion,
            String telefono,
            String correo,
            boolean activo
    ) {
        return jdbc.update(
                UPDATE_CLIENTE_SQL,
                tipoCliente,
                tipoDocumento,
                numeroDocumento,
                nombres,
                apellidos,
                razonSocial,
                nombreRazonSocial,
                direccion,
                telefono,
                correo,
                activo,
                id
        );
    }

    @Override
    public int cambiarEstado(Long id, boolean activo) {
        return jdbc.update(CAMBIAR_ESTADO_SQL, activo, id);
    }
}