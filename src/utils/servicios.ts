// Servicios del negocio y procesos de cada prenda.
import { num } from "./lotes";

export const SERVICIOS = ["Terminación", "Confección"] as const;
export type Servicio = (typeof SERVICIOS)[number];
export type FiltroServicio = "Todos" | Servicio;

export interface ProcesoPrenda {
  nombre: string;
  tipo: Servicio;
}

/** Procesos de terminación que se cobran por separado. */
export const PROCESOS = [
  { key: "pulir", label: "Pulir", precio: "precioPulir" },
  { key: "planchar", label: "Planchar", precio: "precioPlanchar" },
  { key: "etiquetar", label: "Etiquetar", precio: "precioEtiquetar" },
  { key: "placa", label: "Colocar placa", precio: "precioPlaca" },
  { key: "doblar", label: "Doblar", precio: "precioDoblar" },
  { key: "empacar", label: "Empacar", precio: "precioEmpacar" },
];

/** Opciones rápidas para las prendas de confección. Se pueden escribir otras. */
export const PROCESOS_SUGERIDOS: Record<Servicio, string[]> = {
  Confección: ["Cortar", "Filetear", "Armar", "Pegar mangas", "Pegar cuello", "Pegar cierre", "Hacer ojales", "Dobladillo"],
  Terminación: ["Abotonar", ...PROCESOS.map((p) => p.label)],
};

/** Las prendas y lotes creados antes de existir confección no tienen servicio: son de terminación. */
export const servicioDe = (dato?: { id?: string; servicio?: string } | null): Servicio =>
  dato?.servicio === "Confección" ? "Confección" : "Terminación";

export const esDelServicio = (dato: { id?: string; servicio?: string }, filtro: FiltroServicio) =>
  filtro === "Todos" || servicioDe(dato) === filtro;

export const mismoProceso = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Procesos de una prenda, sin precios. */
export function procesosDe(prenda: any): ProcesoPrenda[] {
  if (servicioDe(prenda) === "Confección") return prenda.procesosPrenda || [];
  return [
    ...(num(prenda?.cantidadBotones) ? ["Abotonar"] : []),
    ...PROCESOS.filter((p) => prenda?.[p.key]).map((p) => p.label),
    ...(prenda?.procesosPersonalizados || []).map((p: any) => String(p.nombre || "")).filter(Boolean),
  ].map((nombre) => ({ nombre, tipo: "Terminación" }));
}
