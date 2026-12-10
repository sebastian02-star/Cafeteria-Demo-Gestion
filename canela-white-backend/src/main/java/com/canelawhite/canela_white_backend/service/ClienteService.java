package com.canelawhite.canela_white_backend.service;

import com.canelawhite.canela_white_backend.dao.ClienteDao;
import com.canelawhite.canela_white_backend.dao.ClienteDao.ClienteRow;
import com.canelawhite.canela_white_backend.dto.ClienteRequest;
import com.canelawhite.canela_white_backend.dto.ClienteResponse;
import com.canelawhite.canela_white_backend.exception.ApiException;
import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ClienteService {

    private record DatosClienteNormalizados(
            String tipoCliente,
            String tipoDocumento,
            String numeroDocumento,
            String nombres,
            String apellidos,
            String razonSocial,
            String nombreRazonSocial,
            String direccion,
            String telefono,
            String correo
    ) {}

    private final ClienteDao clienteDao;

    public ClienteService(ClienteDao clienteDao) {
        this.clienteDao = clienteDao;
    }

    public List<ClienteResponse> listar(String tipoCliente, String buscar, boolean incluirInactivos) {
        String tipoNorm = (tipoCliente != null && !tipoCliente.isBlank())
                ? tipoCliente.trim().toUpperCase()
                : null;

        if (tipoNorm != null
                && !"PERSONA_NATURAL".equals(tipoNorm)
                && !"CORPORATIVO".equals(tipoNorm)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "TIPO_CLIENTE_INVALIDO",
                    "El tipo de cliente debe ser PERSONA_NATURAL o CORPORATIVO"
            );
        }

        return clienteDao.listar(tipoNorm, buscar, incluirInactivos).stream()
                .map(this::mapear)
                .toList();
    }

    public ClienteResponse obtenerPorId(Long id) {
        ClienteRow row = clienteDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "CLIENTE_NO_ENCONTRADO",
                        "El cliente no existe"
                ));
        return mapear(row);
    }

    public ClienteResponse buscarPorDocumento(String numeroDocumento) {
        if (numeroDocumento == null || numeroDocumento.isBlank()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "DOCUMENTO_REQUERIDO",
                    "Debe indicar el número de documento"
            );
        }
        ClienteRow row = clienteDao.buscarPorDocumento(numeroDocumento.trim())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "CLIENTE_NO_ENCONTRADO",
                        "No se encontró cliente con ese documento"
                ));
        return mapear(row);
    }

    @Transactional
    public ClienteResponse crear(ClienteRequest req) {
        DatosClienteNormalizados datos = validarYNormalizar(req);

        if (datos.numeroDocumento() != null && clienteDao.buscarPorDocumento(datos.numeroDocumento()).isPresent()) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "CLIENTE_DUPLICADO",
                    "Ya existe un cliente registrado con el documento " + datos.numeroDocumento()
            );
        }

        boolean activo = req.activo() != null ? req.activo() : true;
        Long nuevoId = clienteDao.crear(
                datos.tipoCliente(),
                datos.tipoDocumento(),
                datos.numeroDocumento(),
                datos.nombres(),
                datos.apellidos(),
                datos.razonSocial(),
                datos.nombreRazonSocial(),
                datos.direccion(),
                datos.telefono(),
                datos.correo(),
                activo
        );

        if (nuevoId == null) {
            throw new ApiException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "ERROR_CREAR_CLIENTE",
                    "No se pudo registrar el cliente"
            );
        }

        return obtenerPorId(nuevoId);
    }

    @Transactional
    public ClienteResponse actualizar(Long id, ClienteRequest req) {
        ClienteRow actual = clienteDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "CLIENTE_NO_ENCONTRADO",
                        "El cliente no existe"
                ));

        DatosClienteNormalizados datos = validarYNormalizar(req);

        if (datos.numeroDocumento() != null) {
            Optional<ClienteRow> existente = clienteDao.buscarPorDocumento(datos.numeroDocumento());
            if (existente.isPresent() && !existente.get().id().equals(id)) {
                throw new ApiException(
                        HttpStatus.CONFLICT,
                        "CLIENTE_DUPLICADO",
                        "Otro cliente ya utiliza el documento " + datos.numeroDocumento()
                );
            }
        }

        boolean activoFinal = req.activo() != null ? req.activo() : actual.activo();
        int filas = clienteDao.actualizar(
                id,
                datos.tipoCliente(),
                datos.tipoDocumento(),
                datos.numeroDocumento(),
                datos.nombres(),
                datos.apellidos(),
                datos.razonSocial(),
                datos.nombreRazonSocial(),
                datos.direccion(),
                datos.telefono(),
                datos.correo(),
                activoFinal
        );

        if (filas == 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "ERROR_ACTUALIZAR_CLIENTE",
                    "No se pudo actualizar el cliente"
            );
        }

        return obtenerPorId(id);
    }

    @Transactional
    public ClienteResponse cambiarEstado(Long id, boolean activo) {
        clienteDao.buscarPorId(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND,
                        "CLIENTE_NO_ENCONTRADO",
                        "El cliente no existe"
                ));

        int filas = clienteDao.cambiarEstado(id, activo);
        if (filas == 0) {
            throw new ApiException(
                    HttpStatus.CONFLICT,
                    "ERROR_ESTADO_CLIENTE",
                    "No se pudo actualizar el estado del cliente"
            );
        }

        return obtenerPorId(id);
    }

    private DatosClienteNormalizados validarYNormalizar(ClienteRequest req) {
        if (req == null) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "DATOS_REQUERIDOS",
                    "Debe enviar los datos del cliente"
            );
        }

        String tipoCliente = (req.tipoCliente() != null && !req.tipoCliente().isBlank())
                ? req.tipoCliente().trim().toUpperCase()
                : "PERSONA_NATURAL";

        if (!"PERSONA_NATURAL".equals(tipoCliente) && !"CORPORATIVO".equals(tipoCliente)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "TIPO_CLIENTE_INVALIDO",
                    "El tipo de cliente debe ser PERSONA_NATURAL o CORPORATIVO"
            );
        }

        String numeroDoc = limpiarNull(req.numeroDocumento());
        String tipoDoc = (req.tipoDocumento() != null && !req.tipoDocumento().isBlank())
                ? req.tipoDocumento().trim().toUpperCase()
                : (numeroDoc != null
                        ? ("CORPORATIVO".equals(tipoCliente) ? "RUC" : "DNI")
                        : "SIN_DOC");

        if ("RUC".equals(tipoDoc) || "CORPORATIVO".equals(tipoCliente)) {
            if (numeroDoc == null || !numeroDoc.matches("\\d{11}")) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "RUC_INVALIDO",
                        "El RUC debe tener exactamente 11 dígitos"
                );
            }
            tipoDoc = "RUC";
            tipoCliente = "CORPORATIVO";
        } else if ("DNI".equals(tipoDoc)) {
            if (numeroDoc == null || !numeroDoc.matches("\\d{8}")) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "DNI_INVALIDO",
                        "El DNI debe tener exactamente 8 dígitos"
                );
            }
        } else if ("SIN_DOC".equals(tipoDoc)) {
            numeroDoc = null;
        }

        String nombres = limpiarNull(req.nombres());
        String apellidos = limpiarNull(req.apellidos());
        String razonSocial = limpiarNull(req.razonSocial());
        String direccion = limpiarNull(req.direccion());
        String telefono = limpiarNull(req.telefono());
        String correo = limpiarNull(req.correo());

        String nombreRazonSocialFinal;
        if ("CORPORATIVO".equals(tipoCliente)) {
            if (razonSocial == null) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "RAZON_SOCIAL_REQUERIDA",
                        "La razón social es obligatoria para clientes corporativos"
                );
            }
            nombreRazonSocialFinal = razonSocial;
            nombres = null;
            apellidos = null;
        } else {
            String combinado = ((nombres != null ? nombres : "") + " " + (apellidos != null ? apellidos : "")).trim();
            if (combinado.isEmpty() && razonSocial != null) {
                String[] partes = razonSocial.split("\\s+", 2);
                nombres = partes[0];
                apellidos = partes.length > 1 ? partes[1] : null;
                combinado = razonSocial;
            }
            if (combinado.isEmpty()) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "NOMBRE_REQUERIDO",
                        "Debe ingresar los nombres y apellidos del cliente"
                );
            }
            nombreRazonSocialFinal = combinado;
            razonSocial = null;
        }

        return new DatosClienteNormalizados(
                tipoCliente,
                tipoDoc,
                numeroDoc,
                nombres,
                apellidos,
                razonSocial,
                nombreRazonSocialFinal,
                direccion,
                telefono,
                correo
        );
    }

    private String limpiarNull(String valor) {
        if (valor == null) return null;
        String trimmed = valor.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private ClienteResponse mapear(ClienteRow row) {
        return new ClienteResponse(
                row.id(),
                row.tipoCliente(),
                row.tipoDocumento(),
                row.numeroDocumento(),
                row.nombres(),
                row.apellidos(),
                row.razonSocial(),
                row.nombreCompletoORazonSocial(),
                row.direccion(),
                row.telefono(),
                row.correo(),
                row.activo(),
                row.fechaCreacion(),
                row.fechaActualizacion()
        );
    }
}