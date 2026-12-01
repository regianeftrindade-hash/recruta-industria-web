"use client";

import { useState } from "react";
import LocationFields from "@/components/geo/LocationFields";
import styles from "./vagas.module.css";

type Props = {
  initialCountry: string;
  initialState: string;
  initialCity: string;
};

/** Filtros de localização da lista pública — estado/cidade acompanham o país sem esperar o submit. */
export default function VagasLocationFilters({
  initialCountry,
  initialState,
  initialCity,
}: Props) {
  const [value, setValue] = useState({
    countryCode: initialCountry,
    stateCode: initialState,
    city: initialCity,
  });

  return (
    <LocationFields
      className={styles.locationFields}
      selectClassName={styles.control}
      allowEmptyCountry
      names={{ country: "pais", state: "estado", city: "cidade" }}
      value={value}
      onChange={setValue}
    />
  );
}
