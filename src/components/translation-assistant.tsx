"use client";

import { Languages, RefreshCw, Sparkles } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { translateAdminContent } from "@/app/admin/translation-actions";
import type { Localized } from "@/lib/content";

type FieldDefinition = { name: string; label: string };
type FormControl = HTMLInputElement | HTMLTextAreaElement;

function namedControl(form: HTMLFormElement, name: string): FormControl | null {
  const element = form.elements.namedItem(name);
  return element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement ? element : null;
}

function applyTranslation(form: HTMLFormElement, name: string, translation: string) {
  const target = namedControl(form, `${name}_ne`);
  if (!target) return;
  target.value = translation;
  target.dataset.aiGenerated = "true";
  target.dispatchEvent(new Event("input", { bubbles: true }));
}

export function TranslationAssistant({ fields }: { fields: FieldDefinition[] }) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState("");
  const [error, setError] = useState(false);

  function generate(event: React.MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.form;
    if (!form) return;
    const missing = fields.flatMap((field) => {
      const english = namedControl(form, `${field.name}_en`)?.value.trim() ?? "";
      const nepali = namedControl(form, `${field.name}_ne`)?.value.trim() ?? "";
      return english && !nepali ? [{ ...field, text: english }] : [];
    });
    if (!missing.length) {
      setError(false);
      setStatus("There are no empty Nepali fields with English text to translate.");
      return;
    }
    setStatus("");
    startTransition(async () => {
      const result = await translateAdminContent({ fields: missing });
      if (!result.ok) {
        setError(true);
        setStatus(result.message);
        return;
      }
      for (const [name, translation] of Object.entries(result.translations)) applyTranslation(form, name, translation);
      setError(false);
      setStatus(`${Object.keys(result.translations).length} Nepali draft${Object.keys(result.translations).length === 1 ? "" : "s"} generated. Review before saving.`);
    });
  }

  return (
    <div className="translation-assistant full">
      <div>
        <span className="translation-kicker"><Sparkles size={15} /> Nepali translation assistant</span>
        <p>Generate drafts for empty Nepali fields, then review and edit them before saving.</p>
      </div>
      <button className="button secondary small" type="button" onClick={generate} disabled={pending}>
        <Languages size={16} />{pending ? "Generating…" : "Generate missing Nepali"}
      </button>
      <p className={error ? "translation-message error" : "translation-message"} role="status" aria-live="polite">{status}</p>
    </div>
  );
}

export function BilingualFields({ name, label, value, multiline = false, required = true }: { name: string; label: string; value?: Localized; multiline?: boolean; required?: boolean }) {
  const id = useId().replaceAll(":", "");
  const [pending, startTransition] = useTransition();
  const [hasNepali, setHasNepali] = useState(Boolean(value?.ne));
  const [message, setMessage] = useState("");
  const Input = multiline ? "textarea" : "input";

  function regenerate(event: React.MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.form;
    if (!form) return;
    const source = namedControl(form, `${name}_en`)?.value.trim() ?? "";
    const target = namedControl(form, `${name}_ne`);
    if (!source) {
      setMessage("Add English text first.");
      return;
    }
    if (target?.value.trim() && !window.confirm(`Replace the current Nepali ${label.toLowerCase()} with a new generated draft?`)) return;
    setMessage("");
    startTransition(async () => {
      const result = await translateAdminContent({ fields: [{ name, label, text: source }] });
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      applyTranslation(form, name, result.translations[name]);
      setHasNepali(true);
      setMessage("AI-assisted draft generated. Review before saving.");
    });
  }

  return (
    <>
      <div className="field">
        <label htmlFor={`${id}-${name}_en`}>{label} (English)</label>
        <Input id={`${id}-${name}_en`} name={`${name}_en`} defaultValue={value?.en ?? ""} required={required} />
      </div>
      <div className="field translation-target">
        <div className="translation-label-row">
          <label htmlFor={`${id}-${name}_ne`}>{label} (नेपाली)</label>
          <button className="translation-regenerate" type="button" onClick={regenerate} disabled={pending}>
            <RefreshCw size={13} />{pending ? "Generating…" : hasNepali ? "Regenerate" : "Generate"}
          </button>
        </div>
        <Input id={`${id}-${name}_ne`} name={`${name}_ne`} defaultValue={value?.ne ?? ""} required={required} lang="ne" onInput={(event) => setHasNepali(Boolean(event.currentTarget.value.trim()))} />
        <span className="translation-draft"><Sparkles size={12} /> AI-assisted draft—please review</span>
        {message && <span className="field-help" role="status" aria-live="polite">{message}</span>}
      </div>
    </>
  );
}
