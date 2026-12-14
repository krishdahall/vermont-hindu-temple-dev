"use client";

export function DeleteSubmitButton({ label = "Delete" }: { label?: string }) {
  return <button className="button danger" type="submit" onClick={(event) => {
    if (!window.confirm("Delete this item? This cannot be undone.")) event.preventDefault();
  }}>{label}</button>;
}
