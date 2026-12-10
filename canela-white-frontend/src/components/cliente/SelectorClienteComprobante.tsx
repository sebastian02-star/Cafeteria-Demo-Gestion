import React, { useEffect, useState } from 'react';
import {
  clienteService,
  type ClienteDTO,
  type TipoCliente,
  type TipoDocumentoCliente,
} from '../../services/clienteService';

export interface DatosClienteFormulario {
  clienteId: number | null;
  tipoCliente: TipoCliente;
  tipoDocumento: TipoDocumentoCliente;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  razonSocial: string;
  direccion: string;
}

interface Props {
  value: DatosClienteFormulario;
  onChange: (next: DatosClienteFormulario) => void;
}

export const SelectorClienteComprobante: React.FC<Props> = ({ value, onChange }) => {
  const [clientes, setClientes] = useState<ClienteDTO[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    const cargar = async () => {
      setCargando(true);
      setError(null);
      try {
        const data = await clienteService.listar({
          tipoCliente: value.tipoCliente,
          buscar: busqueda,
        });
        if (activo) {
          setClientes(data);
        }
      } catch {
        if (activo) {
          setError('No se pudo cargar la lista de clientes.');
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    const timer = setTimeout(cargar, 200);
    return () => {
      activo = false;
      clearTimeout(timer);
    };
  }, [value.tipoCliente, busqueda]);

  const cambiarTipoCliente = (tipoCliente: TipoCliente) => {
    const tipoDocumento: TipoDocumentoCliente =
      tipoCliente === 'PERSONA_NATURAL' ? 'DNI' : 'RUC';

    onChange({
      clienteId: null,
      tipoCliente,
      tipoDocumento,
      numeroDocumento: '',
      nombres: '',
      apellidos: '',
      razonSocial: '',
      direccion: '',
    });
    setBusqueda('');
  };

  const seleccionarClienteExistente = (clienteIdStr: string) => {
    if (!clienteIdStr) {
      onChange({ ...value, clienteId: null });
      return;
    }
    const encontrado = clientes.find((c) => String(c.id) === clienteIdStr);
    if (!encontrado) return;

    onChange({
      clienteId: encontrado.id,
      tipoCliente: encontrado.tipoCliente,
      tipoDocumento: encontrado.tipoDocumento,
      numeroDocumento: encontrado.numeroDocumento ?? '',
      nombres: encontrado.nombres ?? '',
      apellidos: encontrado.apellidos ?? '',
      razonSocial: encontrado.razonSocial ?? '',
      direccion: encontrado.direccion ?? '',
    });
  };

  const esNatural = value.tipoCliente === 'PERSONA_NATURAL';

  return (
    <div className="border rounded p-3 bg-white">
      <div className="d-flex gap-2 mb-3">
        <button
          type="button"
          className={`btn btn-sm ${esNatural ? 'btn-dark' : 'btn-outline-dark'}`}
          onClick={() => cambiarTipoCliente('PERSONA_NATURAL')}
        >
          Persona natural (DNI)
        </button>
        <button
          type="button"
          className={`btn btn-sm ${!esNatural ? 'btn-dark' : 'btn-outline-dark'}`}
          onClick={() => cambiarTipoCliente('CORPORATIVO')}
        >
          Cliente corporativo (RUC)
        </button>
      </div>

      <div className="row g-2 mb-3">
        <div className="col-md-5">
          <label className="form-label small mb-1">
            Buscar cliente ({esNatural ? 'DNI / Nombre' : 'RUC / Razón social'})
          </label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder={esNatural ? 'Ej. 71234567 o Juan' : 'Ej. 20601234567 o Empresa'}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <div className="col-md-7">
          <label className="form-label small mb-1">
            Seleccionar cliente registrado (GET)
          </label>
          <select
            className="form-select form-select-sm"
            value={value.clienteId ?? ''}
            onChange={(e) => seleccionarClienteExistente(e.target.value)}
          >
            <option value="">
              {cargando ? 'Cargando clientes...' : '-- Seleccionar o escribir manualmente --'}
            </option>
            {clientes.map((cli) => (
              <option key={cli.id} value={cli.id}>
                {cli.numeroDocumento} — {cli.nombreCompletoORazonSocial}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="alert alert-warning py-1 px-2 small">{error}</div>}

      <div className="row g-2">
        <div className="col-md-4">
          <label className="form-label small mb-1">
            {esNatural ? 'DNI' : 'RUC'}
          </label>
          <input
            type="text"
            className="form-control form-control-sm"
            maxLength={esNatural ? 8 : 11}
            placeholder={esNatural ? '8 dígitos' : '11 dígitos'}
            value={value.numeroDocumento}
            onChange={(e) =>
              onChange({
                ...value,
                clienteId: null,
                numeroDocumento: e.target.value.replace(/\D/g, ''),
              })
            }
          />
        </div>

        {esNatural ? (
          <>
            <div className="col-md-4">
              <label className="form-label small mb-1">Nombres</label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={value.nombres}
                onChange={(e) =>
                  onChange({ ...value, clienteId: null, nombres: e.target.value })
                }
              />
            </div>
            <div className="col-md-4">
              <label className="form-label small mb-1">Apellidos (opcional)</label>
              <input
                type="text"
                className="form-control form-control-sm"
                value={value.apellidos}
                onChange={(e) =>
                  onChange({ ...value, clienteId: null, apellidos: e.target.value })
                }
              />
            </div>
          </>
        ) : (
          <div className="col-md-8">
            <label className="form-label small mb-1">Razón social</label>
            <input
              type="text"
              className="form-control form-control-sm"
              value={value.razonSocial}
              onChange={(e) =>
                onChange({ ...value, clienteId: null, razonSocial: e.target.value })
              }
            />
          </div>
        )}

        <div className="col-12">
          <label className="form-label small mb-1">Dirección</label>
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Dirección (opcional en persona natural / recomendada en corporativo)"
            value={value.direccion}
            onChange={(e) =>
              onChange({ ...value, clienteId: null, direccion: e.target.value })
            }
          />
        </div>
      </div>
    </div>
  );
};