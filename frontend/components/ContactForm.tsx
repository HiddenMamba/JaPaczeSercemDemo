"use client";

import { useId, useState } from "react";

type Status = "idle" | "sending" | "success" | "error";

export function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const nameId = useId();
  const emailId = useId();
  const subjectId = useId();
  const messageId = useId();
  const errorId = useId();

  function update(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setStatus("success");
        setForm({ name: "", email: "", subject: "", message: "" });
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="rounded-[var(--radius-xl)] bg-[color-mix(in_srgb,var(--success)_12%,var(--surface-1))] border border-[var(--success)] p-8 text-center"
      >
        <div className="eyebrow mb-2" style={{ color: "var(--success)" }}>Potwierdzenie</div>
        <p className="text-[var(--text-primary)] font-medium max-w-prose mx-auto">
          Dziękujemy! Wiadomość została wysłana. Odpiszemy wkrótce.
        </p>
      </div>
    );
  }

  const sendError = status === "error";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
      aria-describedby={sendError ? errorId : undefined}
      noValidate
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field id={nameId} label="Imię i nazwisko" required>
          <input aria-label="Imię i nazwisko"
            id={nameId}
            type="text"
            autoComplete="name"
            required
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            className="input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none"
            placeholder="Jan Kowalski"
          />
        </Field>
        <Field id={emailId} label="Adres e-mail" required>
          <input aria-label="Adres e-mail"
            id={emailId}
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            className="input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none"
            placeholder="jan@example.com"
          />
        </Field>
      </div>

      <Field id={subjectId} label="Temat" required>
        <input aria-label="Temat wiadomości"
          id={subjectId}
          type="text"
          required
          value={form.subject}
          onChange={(e) => update("subject", e.target.value)}
          className="input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none"
          placeholder="Zapytanie o adopcję"
        />
      </Field>

      <Field id={messageId} label="Wiadomość" required>
        <textarea aria-label="Treść wiadomości"
          id={messageId}
          required
          rows={6}
          value={form.message}
          onChange={(e) => update("message", e.target.value)}
          className="input resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 hover:bg-[var(--interactive)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none motion-reduce:transform-none"
          placeholder="Napisz do nas..."
        />
      </Field>

      {sendError && (
        <p id={errorId} role="alert" className="text-[var(--danger)] text-sm">
          Coś poszło nie tak. Spróbuj ponownie lub napisz bezpośrednio na nasz adres e-mail.
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        aria-busy={status === "sending"}
        className="btn-primary w-full justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
      >
        {status === "sending" ? "Wysyłanie..." : "Wyślij wiadomość"}
      </button>
    </form>
  );
}

/**
 * Accessible label wrapper. Pairs the `<label htmlFor={id}>` with the
 * corresponding input via a stable `useId()` id generated once per field
 * in the parent component. This gives screen readers a proper accessible
 * name without having to duplicate copy into `aria-label`.
 */
function Field({
  id,
  label,
  required,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
        {label}{" "}
        {required && (
          <span aria-hidden="true" className="text-[var(--accent)]">*</span>
        )}
        {required && <span className="sr-only">(pole wymagane)</span>}
      </label>
      {children}
    </div>
  );
}
