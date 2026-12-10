import { type ReactNode, useEffect } from 'react';

interface ModalDialogProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}

export function ModalDialog({
  isOpen,
  title,
  subtitle,
  onClose,
  children,
}: ModalDialogProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="cw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cw-modal-panel">
        <div className="cw-modal-header">
          <div>
            <h2 className="h6 fw-bold mb-0 cw-text-espresso">{title}</h2>
            {subtitle && <p className="small cw-text-muted mb-0 mt-1">{subtitle}</p>}
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Cerrar"
            onClick={onClose}
          />
        </div>
        <div className="cw-modal-body">{children}</div>
      </div>
    </div>
  );
}