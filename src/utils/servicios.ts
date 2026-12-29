// Servicios del negocio y procesos de cada prenda.
import { num } from "./lotes";

export type TipoProceso = "Terminación" | "Confección";
export type Servicio = TipoProceso | "Ambos";
export type FiltroServicio = "Todos" | Servicio;
type ConServicio = { id?: string; servicio?: string };

export const SERVICIOS: readonly Servicio[] = ["Terminación", "Confección", "Ambos"];

export interface ProcesoPrenda {
  nombre: string;
  tipo: TipoProceso;
}

/** Proceso de terminación: su precio, y cuántas veces va en la prenda (por ejemplo, 6 botones). */
export interface ProcesoCobrado {
  nombre: string;
  precio: number;
  cantidad: number;
}

/** Las prendas y lotes creados antes de existir confección no tienen servicio: son de terminación. */
export const servicioDe = (dato?: ConServicio | null): Servicio =>
  dato?.servicio === "Confección" || dato?.servicio === "Ambos" ? dato.servicio : "Terminación";

export const nombreServicio = (dato?: ConServicio | null) => {
  const servicio = servicioDe(dato);
  return servicio === "Ambos" ? "Confección y terminación" : servicio;
};

export const esDelServicio = (dato: ConServicio, filtro: FiltroServicio) => filtro === "Todos" || servicioDe(dato) === filtro;

/** Una prenda con los dos servicios también sirve para un lote que solo lleva uno. */
export const sirvePara = (prenda: ConServicio, servicio: Servicio) =>
  servicioDe(prenda) === servicio || servicioDe(prenda) === "Ambos";

/** Un lote con los dos servicios pasa primero por confección y luego por terminación. */
export const estadosDe = (servicio: Servicio) =>
  servicio === "Ambos"
    ? ["Recibido", "En confección", "En terminación", "Completado"]
    : ["Recibido", "En proceso", "Completado"];

/** Ajusta el estado cuando se cambia el servicio de un lote ya empezado. */
export const estadoValido = (estado: string | undefined, servicio: Servicio) => {
  if (!estado || estadosDe(servicio).includes(estado)) return estado || "Recibido";
  return servicio === "Ambos" ? "En confección" : "En proceso";
};

export const mismoProceso = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Casillas fijas de las prendas antiguas. Hoy cada proceso se escribe a mano. */
const PROCESOS_ANTIGUOS = [
  { key: "pulir", label: "Pulir", precio: "precioPulir" },
  { key: "planchar", label: "Planchar", precio: "precioPlanchar" },
  { key: "etiquetar", label: "Etiquetar", precio: "precioEtiquetar" },
  { key: "placa", label: "Colocar placa", precio: "precioPlaca" },
  { key: "doblar", label: "Doblar", precio: "precioDoblar" },
  { key: "empacar", label: "Empacar", precio: "precioEmpacar" },
];

/** Al guardar, las casillas antiguas se vacían porque sus procesos ya pasaron a la lista. */
export const SIN_CASILLAS_ANTIGUAS = {
  precioAbotonar: 0,
  cantidadBotones: 0,
  ...Object.fromEntries(PROCESOS_ANTIGUOS.flatMap((p) => [[p.key, false], [p.precio, 0]])),
};

/** Procesos de terminación con precio, también los de prendas antiguas. */
export function procesosCobrados(prenda: any): ProcesoCobrado[] {
  return [
    ...(num(prenda?.cantidadBotones) ? [{ nombre: "Abotonar", precio: num(prenda.precioAbotonar), cantidad: num(prenda.cantidadBotones) }] : []),
    ...PROCESOS_ANTIGUOS.filter((p) => prenda?.[p.key]).map((p) => ({ nombre: p.label, precio: num(prenda[p.precio]), cantidad: 1 })),
    ...(prenda?.procesosPersonalizados || []).map((p: any) => ({
      nombre: String(p.nombre || ""),
      precio: num(p.precio),
      cantidad: num(p.cantidad) || 1,
    })),
  ];
}

/** Procesos de una prenda sin precios, según el servicio que se le va a hacer. */
export function procesosDe(prenda: any, servicio: Servicio = servicioDe(prenda)): ProcesoPrenda[] {
  const anotados: ProcesoPrenda[] = prenda?.procesosPrenda || [];
  // Con precio por prenda completa, los de terminación también son solo informativos.
  if (servicioDe(prenda) === "Confección") return anotados;
  return [
    ...(servicio === "Terminación" ? [] : anotados),
    ...(servicio === "Confección"
      ? []
      : procesosCobrados(prenda).filter((p) => p.nombre).map((p) => ({ nombre: p.nombre, tipo: "Terminación" as const }))),
  ];
}

/** Lo que se cobra de una prenda por cada servicio. */
export function preciosDe(prenda: any) {
  const servicio = servicioDe(prenda);
  const total = num(prenda?.precioTotal);
  if (servicio === "Ambos") return { confeccion: num(prenda.precioConfeccion), terminacion: num(prenda.precioTerminacion), total };
  return { confeccion: servicio === "Confección" ? total : 0, terminacion: servicio === "Terminación" ? total : 0, total };
}

/** Precio de la prenda para un lote de ese servicio. */
export const precioPara = (prenda: any, servicio: Servicio) => {
  const { confeccion, terminacion, total } = preciosDe(prenda);
  return servicio === "Ambos" ? total : servicio === "Confección" ? confeccion : terminacion;
};

/** Procesos que ya se escribieron en otras prendas, del más usado al menos usado. */
export function procesosUsados(prendas: any[], tipo: TipoProceso): string[] {
  const usos = new Map<string, { nombre: string; veces: number }>();
  for (const { nombre } of prendas.flatMap((p) => procesosDe(p)).filter((p) => p.tipo === tipo)) {
    const clave = nombre.trim().toLowerCase();
    usos.set(clave, { nombre: usos.get(clave)?.nombre ?? nombre, veces: (usos.get(clave)?.veces ?? 0) + 1 });
  }
  return [...usos.values()].sort((a, b) => b.veces - a.veces).slice(0, 15).map((u) => u.nombre);
}
