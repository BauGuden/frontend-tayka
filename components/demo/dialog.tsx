'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function DemoDialog({ children, title, close, blockClose = false, className = '' }: {
  children: ReactNode;
  title: string;
  close: () => void;
  blockClose?: boolean;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { if (element?.open) element.close(); };
  }, []);

  return <dialog className={`showcase-dialog ${className}`} ref={dialog} aria-label={title}
    onCancel={event => { event.preventDefault(); if (!blockClose) close(); }}>
    <div className="showcase-dialog-body">
      <button className="showcase-close" type="button" onClick={close} disabled={blockClose} aria-label="Cerrar">×</button>
      {children}
    </div>
  </dialog>;
}
