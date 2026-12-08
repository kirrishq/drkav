"use client";

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ContactActionList } from "@drkav/ui";
import type { ContactFabAction } from "@drkav/ui";

const QuestionContext = createContext<(() => void) | null>(null);

export function UltrakorQuestionProvider({ children, actions }: { children: ReactNode; actions: readonly ContactFabAction[] }) {
  const [open, setOpen] = useState(false);
  return <QuestionContext.Provider value={() => setOpen(true)}>
    {children}
    {open ? <QuestionDialog actions={actions} onClose={() => setOpen(false)} /> : null}
  </QuestionContext.Provider>;
}

export function UltrakorQuestionTrigger({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const open = useContext(QuestionContext);
  return <button className={className} type="button" onClick={() => { onClick?.(); open?.(); }}>{children}</button>;
}

function QuestionDialog({ actions, onClose }: { actions: readonly ContactFabAction[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.focus({ preventScroll: true });
    return () => { if (dialog?.open) dialog.close(); };
  }, []);
  return <dialog ref={ref} className="consultation-dialog" tabIndex={-1} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="consultation-dialog__content">
      <div className="consultation-dialog__header">
        <h2 className="type-h2 consultation-dialog__title" id={titleId}>Задать вопрос администратору</h2>
        <button className="consultation-dialog__close" aria-label="Закрыть способы связи" type="button" onClick={onClose}><svg aria-hidden="true" className="consultation-dialog__close-icon" viewBox="0 0 24 24" fill="none"><path d="m7 7 10 10M17 7 7 17" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" /></svg></button>
      </div>
      <ContactActionList actions={actions.filter(action => ["whatsapp", "telegram", "max"].includes(action.kind) || (action.kind === "phone" && action.label === "Позвонить администратору"))} />
    </div>
  </dialog>;
}
