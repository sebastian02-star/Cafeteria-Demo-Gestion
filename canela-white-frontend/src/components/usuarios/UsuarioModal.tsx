import { useEffect, useState, type FormEvent } from 'react';
import type {
  RolOption,
  Usuario,
  UsuarioCreateDTO,
  UsuarioUpdateDTO,
} from '../../types/usuario';

export interface UsuarioModalProps {
  isOpen: boolean;
  submitting: boolean;
  roles: RolOption[];
  usuario?: Usuario | null;
  onClose: () => void;
  onSave: (dto: UsuarioCreateDTO | UsuarioUpdateDTO, id?: number) => Promise<void> | void;
}

const NAME_ALLOWED_REGEX = /^[\p{L}\s'.-]+$/u;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;

function sanitizeNombre(raw: string): string {
  return raw.replace(/\d/g, '');
}

export function UsuarioModal({
  isOpen,
  submitting,
  roles,
  usuario = null,
  onClose,
  onSave,
}: UsuarioModalProps) {
  const isEditing = Boolean(usuario);

  const [nombreCompleto, setNombreCompleto] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rolId, setRolId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPassword('');
    setShowPassword(false);
    setError(null);

    if (usuario) {
      setNombreCompleto(sanitizeNombre(usuario.nombreCompleto ?? ''));
      setUsername(usuario.username ?? '');
      const matchedRol = roles.find(
        (r) => r.nombre.trim().toUpperCase() === (usuario.rol ?? '').trim().toUpperCase()
      );
      setRolId(matchedRol ? String(matchedRol.id) : roles.length > 0 ? String(roles[0].id) : '');
    } else {
      setNombreCompleto('');
      setUsername('');
      setRolId(roles.length > 0 ? String(roles[0].id) : '');
    }
  }, [isOpen, usuario, roles]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = nombreCompleto.trim().replace(/\s+/g, ' ');
    const cleanUser = username.trim().toLowerCase();
    const parsedRolId = Number(rolId);

    if (!cleanName) {
      setError('El nombre completo es obligatorio y no puede estar vacío.');
      return;
    }

    if (/\d/.test(cleanName) || !NAME_ALLOWED_REGEX.test(cleanName)) {
      setError('El nombre completo solo puede contener letras (no se permiten números).');
      return;
    }

    if (cleanName.length > 100) {
      setError('El nombre completo no puede superar los 100 caracteres.');
      return;
    }

    if (!cleanUser) {
      setError('El nombre de usuario es obligatorio y no puede estar vacío.');
      return;
    }

    if (cleanUser.length < 3 || cleanUser.length > 50 || !USERNAME_REGEX.test(cleanUser)) {
      setError('El usuario debe tener entre 3 y 50 caracteres (solo letras, números, ".", "_" o "-").');
      return;
    }

    if (!Number.isInteger(parsedRolId) || parsedRolId <= 0) {
      setError('Selecciona un rol válido.');
      return;
    }

    if (!isEditing) {
      if (!password || password.length < 8 || password.length > 72) {
        setError('La contraseña es obligatoria y debe tener entre 8 y 72 caracteres.');
        return;
      }

      setError(null);
      await onSave(
        {
          rolId: parsedRolId,
          nombreCompleto: cleanName,
          username: cleanUser,
          password,
        },
        undefined
      );
      return;
    }

    if (password.length > 0 && (password.length < 8 || password.length > 72)) {
      setError('Si ingresas una nueva contraseña, debe tener entre 8 y 72 caracteres.');
      return;
    }

    setError(null);
    const updatePayload: UsuarioUpdateDTO = {
      rolId: parsedRolId,
      nombreCompleto: cleanName,
      username: cleanUser,
      ...(password.length > 0 ? { password } : {}),
    };
    await onSave(updatePayload, usuario?.id);
  };

  return (
    <div
      className="cw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cw-usr-modal-title"
      onClick={() => !submitting && onClose()}
    >
      <div className="cw-modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="cw-modal-header">
          <div>
            <span className="cw-usr-badge-tag mb-1">
              {isEditing ? 'Edición de Cuenta' : 'Seguridad y Accesos'}
            </span>
            <h2 id="cw-usr-modal-title" className="h6 fw-bold mb-0 cw-text-espresso">
              {isEditing ? `Editar @${usuario?.username}` : 'Nuevo Usuario del Sistema'}
            </h2>
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar"
            disabled={submitting}
            onClick={onClose}
          />
        </div>

        <form onSubmit={handleSubmit} className="cw-modal-body d-flex flex-column gap-3">
          {error && <div className="alert alert-danger py-2 px-3 small mb-0">{error}</div>}

          <div>
            <label className="form-label small fw-semibold cw-text-espresso">
              Nombre completo <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              maxLength={100}
              className="form-control cw-input"
              placeholder="Ej. María Fernanda Quispe"
              value={nombreCompleto}
              onChange={(e) => {
                setNombreCompleto(sanitizeNombre(e.target.value));
                if (error) setError(null);
              }}
              disabled={submitting}
              autoFocus
            />
          </div>

          <div className="row g-2">
            <div className="col-12 col-sm-6">
              <label className="form-label small fw-semibold cw-text-espresso">
                Usuario (login) <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                maxLength={50}
                className="form-control cw-input"
                placeholder="Ej. maria.quispe"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.replace(/\s+/g, ''));
                  if (error) setError(null);
                }}
                disabled={submitting}
              />
              <div className="form-text small">3–50 caracteres: letras, números, . _ -</div>
            </div>

            <div className="col-12 col-sm-6">
              <label className="form-label small fw-semibold cw-text-espresso">
                Rol asignado <span className="text-danger">*</span>
              </label>
              <select
                className="form-select cw-input"
                value={rolId}
                onChange={(e) => {
                  setRolId(e.target.value);
                  if (error) setError(null);
                }}
                disabled={submitting || roles.length === 0}
              >
                {roles.length === 0 ? (
                  <option value="">Sin roles disponibles</option>
                ) : (
                  roles.map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      {r.nombre}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="form-label small fw-semibold cw-text-espresso">
              {isEditing ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}{' '}
              {!isEditing && <span className="text-danger">*</span>}
            </label>
            <div className="input-group">
              <input
                type={showPassword ? 'text' : 'password'}
                maxLength={72}
                className="form-control cw-input"
                placeholder={
                  isEditing
                    ? 'Déjala en blanco para mantener la actual'
                    : 'Mínimo 8 caracteres'
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                disabled={submitting}
              />
              <button
                type="button"
                className="btn cw-usr-btn-secondary"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={submitting}
                title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 pt-2 border-top">
            <button
              type="button"
              className="cw-usr-btn-secondary"
              disabled={submitting}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="cw-usr-btn-primary"
              disabled={submitting || roles.length === 0}
            >
              <i className={`bi ${isEditing ? 'bi-check-lg' : 'bi-person-check'}`} />
              {submitting
                ? isEditing
                  ? 'Guardando...'
                  : 'Registrando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Registrar usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}