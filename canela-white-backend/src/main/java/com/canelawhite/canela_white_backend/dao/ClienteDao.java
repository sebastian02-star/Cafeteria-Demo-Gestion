package com.canelawhite.canela_white_backend.dao;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface ClienteDao {

    record ClienteRow(
            Long id,
            String tipoCliente,
            String tipoDocumento,
            String numeroDocumento,
            String nombres,
            String apellidos,
            String razonSocial,
            String nombreCompletoORazonSocial,
            String direccion,
            String telefono,
            String correo,
            boolean activo,
            OffsetDateTime fechaCreacion,
            OffsetDateTime fechaActualizacion
    ) {}

    List<ClienteRow> listar(String tipoCliente, String buscar, boolean incluirInactivos);

    Optional<ClienteRow> buscarPorId(Long id);

    Optional<ClienteRow> buscarPorDocumento(String numeroDocumento);

    Long asegurarClienteDesdeComprobante(
            Long clienteId,
            String tipoCliente,
            String tipoDocumento,
            String numeroDocumento,
            String nombreRazonSocial,
            String direccion
    );

    Long crear(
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
    );

    int actualizar(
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
    );

    int cambiarEstado(Long id, boolean activo);
}