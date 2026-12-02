"use client";

import { useEffect, useState } from "react";
import { useInterfaceLocale } from "@/app/providers";
import { registrationCountryChoices } from "@/lib/identity/registration-region";
import { t } from "@/lib/i18n/translate";

type RegistrationCountryFieldProps = {
  id: string;
  value: string;
  onChange: (countryCode: string) => void;
  disabled?: boolean;
  labelClassName?: string;
  selectClassName?: string;
  hintClassName?: string;
};

export default function RegistrationCountryField({
  id,
  value,
  onChange,
  disabled = false,
  labelClassName,
  selectClassName,
  hintClassName,
}: RegistrationCountryFieldProps) {
  const locale = useInterfaceLocale();
  // Nomes via Intl.DisplayNames divergem entre Node e browser (ex.: HK) —
  // montar a lista só no cliente evita mismatch de hidratação.
  const [choices, setChoices] = useState<{ code: string; name: string }[] | null>(null);

  useEffect(() => {
    setChoices(registrationCountryChoices(locale));
  }, [locale]);

  const options = choices ?? [{ code: value || "BR", name: value || "BR" }];

  return (
    <div>
      <label className={labelClassName} htmlFor={id}>
        {t("registration.country.label")} *
      </label>
      <select
        id={id}
        className={selectClassName}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((country) => (
          <option key={country.code} value={country.code}>
            {country.name}
          </option>
        ))}
      </select>
      {value !== "BR" ? (
        <p className={hintClassName} role="status">
          {t("registration.company.intlDocumentsHint")}
        </p>
      ) : null}
    </div>
  );
}
