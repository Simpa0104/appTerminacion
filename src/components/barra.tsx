// Recuerda en este equipo si la barra de navegación está oculta.
import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CLAVE = "barraOculta";

const BarraContext = createContext({ oculta: false, alternar: () => {} });

export const useBarra = () => useContext(BarraContext);

export function BarraProvider({ children }: { children: React.ReactNode }) {
  const [oculta, setOculta] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CLAVE).then((valor) => setOculta(valor === "si")).catch(() => {});
  }, []);

  const alternar = () => {
    setOculta(!oculta);
    AsyncStorage.setItem(CLAVE, oculta ? "no" : "si").catch(() => {});
  };

  return <BarraContext.Provider value={{ oculta, alternar }}>{children}</BarraContext.Provider>;
}
