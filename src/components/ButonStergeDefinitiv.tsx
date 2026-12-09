"use client";

/** „Șterge definitiv” / „Șterge toate”, cu confirmare (anunțurile retrase sau expirate din „Contul meu”). */
export function ButonStergeDefinitiv({
  actiune,
  text = "Șterge definitiv",
  intrebare = "Ștergi definitiv anunțul, cu pozele lui? Nu se poate anula.",
}: {
  actiune: (f: FormData) => Promise<void>;
  text?: string;
  intrebare?: string;
}) {
  return (
    <button
      type="submit"
      formAction={actiune}
      className="secundar buton-sterge"
      onClick={(e) => {
        if (!window.confirm(intrebare)) e.preventDefault();
      }}
    >
      {text}
    </button>
  );
}
