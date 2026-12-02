"use client";

import { useEffect, useState } from "react";
import { useInterfaceLocale } from "@/app/providers";
import { t } from "@/lib/i18n/translate";

export type LocationValue = {
  countryCode: string;
  stateCode: string;
  city: string;
};

type Choice = { code?: string; name: string };

type Props = {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
  /** Se false, omite o seletor de país (já definido fora). */
  showCountry?: boolean;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  selectClassName?: string;
  labelClassName?: string;
  allowEmptyCountry?: boolean;
  /** Nomes HTML para submit de formulário GET/POST. */
  names?: {
    country?: string;
    state?: string;
    city?: string;
  };
};

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { credentials: "same-origin" });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

/**
 * País + Estado/Província/Região + Cidade a partir da base geo compartilhada.
 * Quando o país não tem divisão administrativa, o campo de estado some.
 */
export default function LocationFields({
  value,
  onChange,
  showCountry = true,
  disabled = false,
  required = false,
  className,
  selectClassName,
  labelClassName,
  allowEmptyCountry = false,
  names,
}: Props) {
  const locale = useInterfaceLocale();
  const [countries, setCountries] = useState<Choice[]>([]);
  const [states, setStates] = useState<Array<{ code: string; name: string }>>([]);
  const [cities, setCities] = useState<Choice[]>([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [statesReady, setStatesReady] = useState(false);

  const country = (value.countryCode || "").trim().toUpperCase();
  const hasStates = states.length > 0;

  useEffect(() => {
    let ativo = true;
    const params = new URLSearchParams({ locale });
    void fetchJson<{ countries: Array<{ code: string; name: string }> }>(
      `/api/geo/countries?${params.toString()}`,
    ).then((data) => {
      if (!ativo || !data?.countries) return;
      setCountries(data.countries);
    });
    return () => {
      ativo = false;
    };
  }, [locale]);

  useEffect(() => {
    if (!country) {
      setStates([]);
      setStatesReady(false);
      return;
    }
    let ativo = true;
    setLoadingStates(true);
    setStatesReady(false);
    const params = new URLSearchParams({ country, locale });
    void fetchJson<{ states: Array<{ code: string; name: string }> }>(
      `/api/geo/states?${params.toString()}`,
    )
      .then((data) => {
        if (!ativo) return;
        setStates(Array.isArray(data?.states) ? data.states : []);
      })
      .finally(() => {
        if (ativo) {
          setLoadingStates(false);
          setStatesReady(true);
        }
      });
    return () => {
      ativo = false;
    };
  }, [country, locale]);

  useEffect(() => {
    if (!country || !statesReady) {
      setCities([]);
      return;
    }
    // Com estados: só carrega cidades após escolher o estado.
    if (hasStates && !value.stateCode) {
      setCities([]);
      return;
    }
    let ativo = true;
    setLoadingCities(true);
    const params = new URLSearchParams({ country, locale });
    if (value.stateCode) params.set("state", value.stateCode);
    void fetchJson<{ cities: Array<{ name: string }> }>(`/api/geo/cities?${params.toString()}`)
      .then((data) => {
        if (!ativo) return;
        setCities(Array.isArray(data?.cities) ? data.cities : []);
      })
      .finally(() => {
        if (ativo) setLoadingCities(false);
      });
    return () => {
      ativo = false;
    };
  }, [country, statesReady, hasStates, value.stateCode, locale]);

  return (
    <div className={className}>
      {showCountry ? (
        <label className={labelClassName}>
          {t("surface.jobs.country")}
          <select
            className={selectClassName}
            name={names?.country}
            value={value.countryCode}
            disabled={disabled}
            required={required && !allowEmptyCountry}
            onChange={(event) => {
              const next = event.target.value;
              onChange({ countryCode: next, stateCode: "", city: "" });
            }}
          >
            {allowEmptyCountry ? (
              <option value="">{t("surface.jobs.allCountries")}</option>
            ) : null}
            {countries.map((item) => (
              <option key={item.code || item.name} value={item.code || ""}>
                {item.code ? `${item.code} — ${item.name}` : item.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      {country && (loadingStates || hasStates) ? (
        <label className={labelClassName}>
          {t("surface.jobs.state")}
          {required ? " *" : ""}
          <select
            className={selectClassName}
            name={names?.state}
            value={value.stateCode}
            disabled={disabled || loadingStates || !hasStates}
            required={required && hasStates}
            onChange={(event) => {
              onChange({ ...value, stateCode: event.target.value, city: "" });
            }}
          >
            <option value="">
              {loadingStates ? t("internal.pro.loadingCities") : t("surface.jobs.allStates")}
            </option>
            {states.map((state) => (
              <option key={state.code} value={state.code}>
                {state.code} — {state.name}
              </option>
            ))}
          </select>
        </label>
      ) : names?.state ? (
        <input type="hidden" name={names.state} value="" />
      ) : null}

      {country ? (
        <label className={labelClassName}>
          {t("surface.jobs.city")}
          {required ? " *" : ""}
          {cities.length > 0 || loadingCities ? (
            <select
              className={selectClassName}
              name={names?.city}
              value={value.city}
              disabled={disabled || loadingCities || (hasStates && !value.stateCode)}
              required={required}
              onChange={(event) => onChange({ ...value, city: event.target.value })}
            >
              <option value="">
                {loadingCities
                  ? t("internal.pro.loadingCities")
                  : hasStates && !value.stateCode
                    ? t("internal.pro.pickState")
                    : t("surface.jobs.city")}
              </option>
              {value.city && !cities.some((city) => city.name === value.city) ? (
                <option value={value.city}>{value.city}</option>
              ) : null}
              {cities.map((city) => (
                <option key={city.name} value={city.name}>
                  {city.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              className={selectClassName}
              name={names?.city}
              value={value.city}
              disabled={disabled || (hasStates && !value.stateCode)}
              required={required}
              maxLength={80}
              placeholder={
                hasStates && !value.stateCode ? t("internal.pro.pickState") : t("surface.jobs.city")
              }
              onChange={(event) => onChange({ ...value, city: event.target.value })}
            />
          )}
        </label>
      ) : names?.city ? (
        <input type="hidden" name={names.city} value="" />
      ) : null}
    </div>
  );
}
