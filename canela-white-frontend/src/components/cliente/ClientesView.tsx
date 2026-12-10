import React, { useCallback, useEffect, useState } from 'react';
import {
  clienteService,
  type ClienteDTO,
  type ClientePayload,
  type TipoCliente,
  type TipoDocumento,
} from '../../services/clienteService';
import './ClientesView.css';

type FiltroTipoCliente = 'TODOS' | TipoCliente;

interface FormState {
  tipoCliente: TipoCliente;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombres: string;
  apellidos: string;
  razonSocial: string;
  direccion: string;
  telefono: string;
  correo: string;
  activo: boolean;
}

const FORM_INICIAL: FormState = {
  tipoCliente: 'PERSONA_NATURAL',
  tipoDocumento: 'DNI',
  numeroDocumento: '',
  nombres: '',
  apellidos: '',
  razonSocial: '',
  direccion: '',
  telefono: '',
  correo: '',
  activo: true,
};

const SOLO_LETRAS_REGEX = /^[\p{L}\s]+$/u;
const SOLO_LETRAS_FILTRO_REGEX = /[^\p{L}\s]/gu;
const TELEFONO_REGEX = /^[0-9+\-\s()]{6,25}$/;
const CORREO_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const ClientesView: React.FC = () => {
  const [clientes, setClientes] = useState<ClienteDTO[]>([]);
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipoCliente>('TODOS');
  const [buscar, setBuscar] = useState('');
  const [incluirInactivos, setIncluirInactivos] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(FORM_INICIAL);
  const [guardando, setGuardando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [procesandoId, setProcesandoId] = useState<number | null>(null);

  const cargarClientes = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const data = await clienteService.listar({
        tipoCliente: filtroTipo === 'TODOS' ? undefined : filtroTipo,
        buscar,
        incluirInactivos,
      });
      setClientes(data);
    } catch {
      setError('No se pudo obtener el listado de clientes.');
    } finally {
      setCargando(false);
    }
  }, [filtroTipo, buscar, incluirInactivos]);

  useEffect(() => {
    let vigente = true;
    const timer = setTimeout(() => {
      if (vigente) {
        void cargarClientes();
      }
    }, 220);
    return () => {
      vigente = false;
      clearTimeout(timer);
    };
  }, [cargarClientes]);

  const abrirNuevoCliente = () => {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setErrorForm(null);
    setMensajeExito(null);
    setMostrarFormulario(true);
  };

  const abrirEditarCliente = (cli: ClienteDTO) => {
    const esCorp = cli.tipoCliente === 'CORPORATIVO';
    setEditandoId(cli.id);
    setForm({
      tipoCliente: cli.tipoCliente,
      tipoDocumento: esCorp ? 'RUC' : (cli.tipoDocumento ?? 'DNI'),
      numeroDocumento: cli.numeroDocumento ?? '',
      nombres: cli.nombres ?? '',
      apellidos: cli.apellidos ?? '',
      razonSocial: cli.razonSocial ?? '',
      direccion: cli.direccion ?? '',
      telefono: cli.telefono ?? '',
      correo: cli.correo ?? '',
      activo: cli.activo,
    });
    setErrorForm(null);
    setMensajeExito(null);
    setMostrarFormulario(true);
  };

  const cerrarFormulario = useCallback(() => {
    setMostrarFormulario(false);
    setEditandoId(null);
    setErrorForm(null);
    setForm(FORM_INICIAL);
  }, []);

  useEffect(() => {
    if (!mostrarFormulario) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !guardando) {
        cerrarFormulario();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mostrarFormulario, guardando, cerrarFormulario]);

  const handleTipoClienteChange = (nuevoTipo: TipoCliente) => {
    setErrorForm(null);
    setForm((prev) => ({
      ...prev,
      tipoCliente: nuevoTipo,
      tipoDocumento: nuevoTipo === 'CORPORATIVO' ? 'RUC' : 'DNI',
      numeroDocumento: '',
      razonSocial: nuevoTipo === 'CORPORATIVO' ? prev.razonSocial : '',
      nombres: nuevoTipo === 'PERSONA_NATURAL' ? prev.nombres : '',
      apellidos: nuevoTipo === 'PERSONA_NATURAL' ? prev.apellidos : '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorForm(null);
    setMensajeExito(null);

    const docLimpio = form.numeroDocumento.trim();
    const nombresLimpios = form.nombres.trim();
    const apellidosLimpios = form.apellidos.trim();
    const razonSocialLimpia = form.razonSocial.trim();
    const direccionLimpia = form.direccion.trim();
    const telefonoLimpio = form.telefono.trim();
    const correoLimpio = form.correo.trim();

    const esCorporativo = form.tipoCliente === 'CORPORATIVO';
    const tipoDocFinal: TipoDocumento = esCorporativo ? 'RUC' : form.tipoDocumento;

    if (!docLimpio) {
      setErrorForm('El número de documento no puede quedar vacío.');
      return;
    }

    if (esCorporativo || tipoDocFinal === 'RUC') {
      if (!/^\d{11}$/.test(docLimpio)) {
        setErrorForm('El RUC debe contener exactamente 11 dígitos numéricos.');
        return;
      }
      if (!razonSocialLimpia) {
        setErrorForm('La razón social no puede quedar vacía.');
        return;
      }
      if (!SOLO_LETRAS_REGEX.test(razonSocialLimpia)) {
        setErrorForm('La razón social solo debe contener letras y espacios.');
        return;
      }
    } else if (tipoDocFinal === 'DNI') {
      if (!/^\d{8}$/.test(docLimpio)) {
        setErrorForm('El DNI debe contener exactamente 8 dígitos numéricos.');
        return;
      }
      if (!nombresLimpios) {
        setErrorForm('Los nombres no pueden quedar vacíos.');
        return;
      }
      if (!SOLO_LETRAS_REGEX.test(nombresLimpios)) {
        setErrorForm('Los nombres solo deben contener letras y espacios.');
        return;
      }
      if (!apellidosLimpios) {
        setErrorForm('Los apellidos no pueden quedar vacíos.');
        return;
      }
      if (!SOLO_LETRAS_REGEX.test(apellidosLimpios)) {
        setErrorForm('Los apellidos solo deben contener letras y espacios.');
        return;
      }
    } else {
      if (docLimpio.length < 4 || docLimpio.length > 20 || !/^[A-Za-z0-9-]+$/.test(docLimpio)) {
        setErrorForm('El documento debe tener entre 4 y 20 caracteres alfanuméricos válidos.');
        return;
      }
      if (!nombresLimpios) {
        setErrorForm('Los nombres no pueden quedar vacíos.');
        return;
      }
      if (!SOLO_LETRAS_REGEX.test(nombresLimpios)) {
        setErrorForm('Los nombres solo deben contener letras y espacios.');
        return;
      }
      if (!apellidosLimpios) {
        setErrorForm('Los apellidos no pueden quedar vacíos.');
        return;
      }
      if (!SOLO_LETRAS_REGEX.test(apellidosLimpios)) {
        setErrorForm('Los apellidos solo deben contener letras y espacios.');
        return;
      }
    }

    if (!direccionLimpia) {
      setErrorForm('La dirección no puede quedar vacía.');
      return;
    }

    if (telefonoLimpio && !TELEFONO_REGEX.test(telefonoLimpio)) {
      setErrorForm('El teléfono debe tener entre 6 y 25 caracteres válidos.');
      return;
    }

    if (!correoLimpio) {
      setErrorForm('El correo electrónico no puede quedar vacío.');
      return;
    }

    if (correoLimpio.length > 150 || !CORREO_REGEX.test(correoLimpio)) {
      setErrorForm('Ingresa un correo electrónico válido (ej. cliente@correo.com).');
      return;
    }

    const payload: ClientePayload = {
      tipoCliente: form.tipoCliente,
      tipoDocumento: tipoDocFinal,
      numeroDocumento: docLimpio,
      nombres: esCorporativo ? null : nombresLimpios,
      apellidos: esCorporativo ? null : apellidosLimpios,
      razonSocial: esCorporativo ? razonSocialLimpia : null,
      direccion: direccionLimpia,
      telefono: telefonoLimpio || null,
      correo: correoLimpio,
      activo: form.activo,
    };

    setGuardando(true);
    try {
      if (editandoId !== null) {
        await clienteService.actualizar(editandoId, payload);
        setMensajeExito('Cliente actualizado correctamente.');
      } else {
        await clienteService.crear(payload);
        setMensajeExito('Cliente registrado correctamente.');
      }
      cerrarFormulario();
      await cargarClientes();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        'No se pudo guardar el cliente.';
      setErrorForm(msg);
    } finally {
      setGuardando(false);
    }
  };

  const handleToggleEstado = async (cli: ClienteDTO) => {
    setError(null);
    setMensajeExito(null);
    setProcesandoId(cli.id);
    try {
      const siguienteEstado = !cli.activo;
      await clienteService.cambiarEstado(cli.id, siguienteEstado);
      setMensajeExito(
        siguienteEstado ? 'Cliente reactivado.' : 'Cliente desactivado.'
      );
      await cargarClientes();
    } catch {
      setError('No se pudo cambiar el estado del cliente.');
    } finally {
      setProcesandoId(null);
    }
  };

  const totalNaturales = clientes.filter(
    (c) => c.tipoCliente === 'PERSONA_NATURAL'
  ).length;
  const totalCorporativos = clientes.filter(
    (c) => c.tipoCliente === 'CORPORATIVO'
  ).length;

  const esCorpForm = form.tipoCliente === 'CORPORATIVO';
  const esRucForm = esCorpForm || form.tipoDocumento === 'RUC';
  const esDniForm = !esRucForm && form.tipoDocumento === 'DNI';

  return (
    <section className="clientes-view">
      <header className="clientes-header">
        <div>
          <h1 className="clientes-title">Clientes registrados</h1>
          <p className="clientes-subtitle">
            Gestión de personas naturales (DNI / CE / Pasaporte) y clientes corporativos (RUC) para comprobantes
          </p>
        </div>

        <div className="clientes-header-actions">
          <div className="clientes-resumen">
            <span className="clientes-chip">Total: {clientes.length}</span>
            <span className="clientes-chip">Naturales: {totalNaturales}</span>
            <span className="clientes-chip">Corporativos: {totalCorporativos}</span>
          </div>

          <button
            type="button"
            className="clientes-btn-primary"
            onClick={abrirNuevoCliente}
          >
            + Nuevo cliente
          </button>
        </div>
      </header>

      {mensajeExito && <div className="clientes-success">{mensajeExito}</div>}
      {error && <div className="clientes-error">{error}</div>}

      {mostrarFormulario && (
        <div
          className="clientes-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="clientes-modal-title"
          onClick={() => {
            if (!guardando) cerrarFormulario();
          }}
        >
          <form
            className="clientes-modal-card clientes-form"
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            noValidate
          >
            <div className="clientes-form-header">
              <div>
                <h2 id="clientes-modal-title">
                  {editandoId !== null ? `Editar cliente #${editandoId}` : 'Registrar nuevo cliente'}
                </h2>
                <p className="clientes-modal-subtitle">
                  Completa los campos obligatorios según el tipo de documento
                </p>
              </div>
              <button
                type="button"
                className="clientes-modal-close"
                aria-label="Cerrar ventana"
                onClick={cerrarFormulario}
                disabled={guardando}
              >
                ×
              </button>
            </div>

            {errorForm && <div className="clientes-error">{errorForm}</div>}

            <div className="clientes-form-grid">
              <div className="clientes-field">
                <label htmlFor="cli-tipo">Tipo de cliente *</label>
                <select
                  id="cli-tipo"
                  value={form.tipoCliente}
                  onChange={(e) => handleTipoClienteChange(e.target.value as TipoCliente)}
                >
                  <option value="PERSONA_NATURAL">Persona natural</option>
                  <option value="CORPORATIVO">Cliente corporativo</option>
                </select>
              </div>

              <div className="clientes-field">
                <label htmlFor="cli-tipo-doc">Tipo de documento *</label>
                <select
                  id="cli-tipo-doc"
                  value={esCorpForm ? 'RUC' : form.tipoDocumento}
                  disabled={esCorpForm}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      tipoDocumento: e.target.value as TipoDocumento,
                      numeroDocumento: '',
                    }))
                  }
                >
                  {esCorpForm ? (
                    <option value="RUC">RUC</option>
                  ) : (
                    <>
                      <option value="DNI">DNI</option>
                      <option value="RUC">RUC</option>
                      <option value="CE">CE</option>
                      <option value="PASAPORTE">PASAPORTE</option>
                    </>
                  )}
                </select>
              </div>

              <div className="clientes-field">
                <label htmlFor="cli-num-doc">
                  {esRucForm
                    ? 'Número de RUC (11 dígitos) *'
                    : esDniForm
                      ? 'Número de DNI (8 dígitos) *'
                      : 'Número de documento (4–20) *'}
                </label>
                <input
                  id="cli-num-doc"
                  type="text"
                  inputMode={esRucForm || esDniForm ? 'numeric' : 'text'}
                  maxLength={esRucForm ? 11 : esDniForm ? 8 : 20}
                  placeholder={
                    esRucForm
                      ? 'Ej. 20601234567'
                      : esDniForm
                        ? 'Ej. 45127890'
                        : 'Ej. CE0012345'
                  }
                  value={form.numeroDocumento}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      numeroDocumento:
                        esRucForm || esDniForm
                          ? e.target.value.replace(/\D/g, '')
                          : e.target.value.slice(0, 20),
                    }))
                  }
                />
              </div>

              {esCorpForm ? (
                <div className="clientes-field clientes-field-wide">
                  <label htmlFor="cli-razon">Razón social  *</label>
                  <input
                    id="cli-razon"
                    type="text"
                    maxLength={150}
                    placeholder="Ej. Inversiones Canela SAC"
                    value={form.razonSocial}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        razonSocial: e.target.value.replace(SOLO_LETRAS_FILTRO_REGEX, ''),
                      }))
                    }
                  />
                </div>
              ) : (
                <>
                  <div className="clientes-field">
                    <label htmlFor="cli-nombres">Nombres  *</label>
                    <input
                      id="cli-nombres"
                      type="text"
                      maxLength={120}
                      placeholder="Ej. Ana María"
                      value={form.nombres}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          nombres: e.target.value.replace(SOLO_LETRAS_FILTRO_REGEX, ''),
                        }))
                      }
                    />
                  </div>
                  <div className="clientes-field">
                    <label htmlFor="cli-apellidos">Apellidos (solo letras) *</label>
                    <input
                      id="cli-apellidos"
                      type="text"
                      maxLength={120}
                      placeholder="Ej. Garcia Perez"
                      value={form.apellidos}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          apellidos: e.target.value.replace(SOLO_LETRAS_FILTRO_REGEX, ''),
                        }))
                      }
                    />
                  </div>
                </>
              )}

              <div className="clientes-field clientes-field-wide">
                <label htmlFor="cli-direccion">Dirección *</label>
                <input
                  id="cli-direccion"
                  type="text"
                  maxLength={250}
                  placeholder="Ej. Jr. Moquegua 420, Lima"
                  value={form.direccion}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, direccion: e.target.value }))
                  }
                />
              </div>

              <div className="clientes-field">
                <label htmlFor="cli-telefono">Teléfono *</label>
                <input
                  id="cli-telefono"
                  type="text"
                  inputMode="tel"
                  maxLength={25}
                  placeholder="Ej. 951234567"
                  value={form.telefono}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      telefono: e.target.value.replace(/[^0-9+\-\s()]/g, ''),
                    }))
                  }
                />
              </div>

              <div className="clientes-field">
                <label htmlFor="cli-correo">Correo electrónico *</label>
                <input
                  id="cli-correo"
                  type="email"
                  maxLength={150}
                  placeholder="Ej. cliente@correo.com"
                  value={form.correo}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, correo: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="clientes-form-footer">
              <label className="clientes-checkbox">
                <input
                  type="checkbox"
                  checked={form.activo}
                  onChange={(e) => setForm((prev) => ({ ...prev, activo: e.target.checked }))}
                />
                <span>Cliente activo</span>
              </label>

              <div className="clientes-modal-actions">
                <button
                  type="button"
                  className="clientes-btn-secondary"
                  onClick={cerrarFormulario}
                  disabled={guardando}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="clientes-btn-primary"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando...'
                    : editandoId !== null
                      ? 'Guardar cambios'
                      : 'Registrar cliente'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <div className="clientes-toolbar">
        <div className="clientes-tabs" role="tablist" aria-label="Filtrar por tipo de cliente">
          <button
            type="button"
            className={`clientes-tab-btn ${filtroTipo === 'TODOS' ? 'active' : ''}`}
            onClick={() => setFiltroTipo('TODOS')}
          >
            Todos
          </button>
          <button
            type="button"
            className={`clientes-tab-btn ${filtroTipo === 'PERSONA_NATURAL' ? 'active' : ''}`}
            onClick={() => setFiltroTipo('PERSONA_NATURAL')}
          >
            Persona natural (DNI)
          </button>
          <button
            type="button"
            className={`clientes-tab-btn ${filtroTipo === 'CORPORATIVO' ? 'active' : ''}`}
            onClick={() => setFiltroTipo('CORPORATIVO')}
          >
            Cliente corporativo (RUC)
          </button>
        </div>

        <div className="clientes-toolbar-right">
          <label className="clientes-checkbox">
            <input
              type="checkbox"
              checked={incluirInactivos}
              onChange={(e) => setIncluirInactivos(e.target.checked)}
            />
            <span>Mostrar inactivos</span>
          </label>

          <div className="clientes-search-box">
            <input
              type="text"
              className="clientes-search-input"
              placeholder="Buscar por DNI, RUC, nombre o razón social..."
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="clientes-card">
        {cargando ? (
          <div className="clientes-state">Cargando clientes...</div>
        ) : clientes.length === 0 ? (
          <div className="clientes-state">
            No se encontraron clientes con los filtros seleccionados.
          </div>
        ) : (
          <div className="clientes-table-wrap">
            <table className="clientes-table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Documento</th>
                  <th>Nombre / Razón social</th>
                  <th>Dirección</th>
                  <th>Contacto</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((cli) => {
                  const esNatural = cli.tipoCliente === 'PERSONA_NATURAL';
                  const ocupado = procesandoId === cli.id;
                  return (
                    <tr key={cli.id} className={!cli.activo ? 'fila-inactiva' : ''}>
                      <td>
                        <span
                          className={`badge-tipo ${
                            esNatural ? 'badge-natural' : 'badge-corporativo'
                          }`}
                        >
                          {esNatural ? 'Persona natural' : 'Corporativo'}
                        </span>
                      </td>
                      <td className="clientes-doc">
                        {cli.tipoDocumento}: {cli.numeroDocumento}
                      </td>
                      <td className="clientes-nombre">
                        {cli.nombreCompletoORazonSocial}
                      </td>
                      <td>
                        {cli.direccion ? (
                          cli.direccion
                        ) : (
                          <span className="clientes-muted">Sin dirección</span>
                        )}
                      </td>
                      <td>
                        {cli.telefono || cli.correo ? (
                          <span>
                            {[cli.telefono, cli.correo].filter(Boolean).join(' · ')}
                          </span>
                        ) : (
                          <span className="clientes-muted">—</span>
                        )}
                      </td>
                      <td>
                        <span className={cli.activo ? 'badge-activo' : 'badge-inactivo'}>
                          {cli.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="clientes-acciones">
                        <button
                          type="button"
                          className="clientes-btn-accion"
                          disabled={ocupado}
                          onClick={() => abrirEditarCliente(cli)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className={`clientes-btn-accion ${
                            cli.activo ? 'btn-desactivar' : 'btn-activar'
                          }`}
                          disabled={ocupado}
                          onClick={() => void handleToggleEstado(cli)}
                        >
                          {ocupado
                            ? '...'
                            : cli.activo
                              ? 'Desactivar'
                              : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};

export default ClientesView;