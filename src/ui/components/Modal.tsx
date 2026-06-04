import React, { useEffect, useRef, useCallback } from 'react';
import { X } from 'lucide-react';
import { Dialog } from '@base-ui/react/dialog';
import styles from './Modal.module.css';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  'aria-label'?: string;
}

function useFocusTrap(active: boolean) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const container = containerRef.current;
    if (!container) return;

    const focusable = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable.length > 0) {
      const closeBtn = container.querySelector<HTMLElement>('.modal-close');
      if (closeBtn) {
        closeBtn.focus();
      } else {
        (focusable[0] as HTMLElement).focus();
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      const focusableElements = container.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const first = focusableElements[0] as HTMLElement | undefined;
      const last = focusableElements[focusableElements.length - 1] as HTMLElement | undefined;

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [active]);

  return containerRef;
}

export default function Modal({ isOpen, onClose, title, children, 'aria-label': ariaLabel }: ModalProps) {
  const containerRef = useFocusTrap(isOpen);

  const handleOpenChange = useCallback((open: boolean) => {
    if (!open) onClose();
  }, [onClose]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className={styles['modal-overlay']}
          aria-hidden="true"
        />
        <Dialog.Popup
          ref={containerRef}
          className={styles['modal']}
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel || title || 'Диалоговое окно'}
          aria-describedby={undefined}
        >
          <Dialog.Close className={styles['modal-close']} aria-label="Закрыть">
            <X size={20} />
          </Dialog.Close>
          {title && <Dialog.Title className={styles['modal-title']}>{title}</Dialog.Title>}
          <div className={styles['modal-content']}>{children}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
