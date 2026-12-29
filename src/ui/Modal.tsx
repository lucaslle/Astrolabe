import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';

type Props = { title: string; alert?: boolean; onClose: () => void; children: ComponentChildren };

/** The browser keeps the focus inside and closes on Escape. */
export const Modal = ({ title, alert, onClose, children }: Props) => {
  const box = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = box.current;
    const opener = document.activeElement;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>('input, select')?.focus();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);
  return (
    <dialog ref={box} role={alert ? 'alertdialog' : 'dialog'} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} style={`width: calc(100% - 32px); max-width: ${alert ? 460 : 520}px; max-height: min(760px, calc(100% - 32px)); overflow-y: auto; box-sizing: border-box; background: var(--card); border-radius: 28px; padding: 24px`}>
      {children}
    </dialog>
  );
};

type ConfirmProps = { title: string; text: string; button: string; onYes: () => void; onNo: () => void };

export const Confirm = ({ title, text, button, onYes, onNo }: ConfirmProps) => (
  <Modal title={title} alert onClose={onNo}>
    <h2 class="dialog-title">{title}</h2>
    <p class="muted" style="margin: 12px 0 20px">{text}</p>
    <div class="row wrap" style="justify-content: flex-end">
      <button type="button" class="button" onClick={onNo}>Annuler</button>
      <button type="button" class="button strong" onClick={onYes}>{button}</button>
    </div>
  </Modal>
);
