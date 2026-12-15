"use client";

/** Buton de formular care cere confirmare înainte (ex. „Trimite noutatea la N agenții”). */
export function ButonCuConfirmare({
  actiune,
  text,
  intrebare,
  className,
}: {
  actiune: (f: FormData) => Promise<void>;
  text: string;
  intrebare: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      formAction={actiune}
      className={className}
      onClick={(e) => {
        if (!window.confirm(intrebare)) e.preventDefault();
      }}
    >
      {text}
    </button>
  );
}
