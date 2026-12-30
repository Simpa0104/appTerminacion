// Cuentas de un lote: prendas, entregas y pagos.
import { Lote } from "../types/lote";
import { diasHasta, esFecha } from "./fechas";

export const TALLAS = ["xs", "s", "m", "l", "xl"] as const;

export const num = (valor: unknown) => Number(valor) || 0;

export const sumarTallas = (valores: any) => TALLAS.reduce((suma, talla) => suma + num(valores?.[talla]), 0);

/** Deja solo números y una coma decimal. El punto se toma como separador de miles. */
export const limpiarPesos = (texto: string) => {
  const [entero, ...decimales] = texto.replace(/[^\d,]/g, "").split(",");
  return decimales.length ? `${entero},${decimales.join("")}` : entero;
};

export const leerPesos = (texto: string) => num(texto.replace(/\./g, "").replace(",", "."));

export const escribirPesos = (valor: number) => (valor ? String(valor).replace(".", ",") : "");

/** Cantidades con decimales, como 7,5 horas. Aquí el punto también es decimal. */
export const limpiarCantidad = (texto: string) => {
  const [entero, ...decimales] = texto.replace(/[^\d.,]/g, "").split(/[.,]/);
  return decimales.length ? `${entero},${decimales.join("")}` : entero;
};

export const leerCantidad = (texto: string) => num(texto.replace(",", "."));

export function entregasDe(lote: Lote) {
  const lista = lote.entregas || [];
  const buenas = lista.reduce((suma, e) => suma + num(e.buenas), 0);
  const segundas = lista.reduce((suma, e) => suma + num(e.segundas), 0);
  const entregadas = buenas + segundas;
  return { lista, buenas, segundas, entregadas, faltan: Math.max(0, num(lote.totalPrendas) - entregadas) };
}

/** Los lotes completados antes de existir los pagos no tienen esa lista: no se sabe si se pagaron. */
export const sinRegistroDePagos = (lote: Lote) => lote.estado === "Completado" && !lote.pagos;

export function pagosDe(lote: Lote) {
  const lista = lote.pagos || [];
  const abonado = lista.reduce((suma, p) => suma + num(p.valor), 0);
  return { lista, abonado, saldo: num(lote.totalLote) - abonado };
}

/** Lo que el cliente debe por un lote ya terminado. */
export const porCobrar = (lote: Lote) =>
  lote.estado === "Completado" && lote.pagos ? Math.max(0, pagosDe(lote).saldo) : 0;

/** Precio por prenda guardado en el lote, o deducido del total en los lotes antiguos. */
export function precioUnitarioDe(lote: Lote) {
  if (lote.precioUnitario != null) return num(lote.precioUnitario);
  const prendas = num(lote.totalPrendas);
  return prendas ? num(lote.totalLote) / prendas : 0;
}

/** Desde cuántos días antes un lote aparece como próximo a entregar. */
export const DIAS_PROXIMOS = 7;

/** Días que faltan para la entrega, negativo si va atrasado. Null si no tiene fecha o ya se entregó todo. */
export function diasParaEntrega(lote: Lote) {
  const { entregadas, faltan } = entregasDe(lote);
  if (lote.estado === "Completado" || !esFecha(lote.fechaPrometida) || (entregadas > 0 && faltan === 0)) return null;
  return diasHasta(lote.fechaPrometida!);
}

export const textoPlazo = (dias: number) => {
  if (dias === 0) return "Entrega hoy";
  if (dias === 1) return "Entrega mañana";
  if (dias > 0) return `Faltan ${dias} días`;
  return dias === -1 ? "Atrasado 1 día" : `Atrasado ${-dias} días`;
};

/** Lotes atrasados y próximos a entregar, primero el más urgente. */
export function entregasPendientes(lotes: Lote[]) {
  const conPlazo = lotes
    .flatMap((lote) => {
      const dias = diasParaEntrega(lote);
      return dias === null ? [] : [{ lote, dias }];
    })
    .sort((a, b) => a.dias - b.dias);
  return {
    atrasados: conPlazo.filter((p) => p.dias < 0),
    proximos: conPlazo.filter((p) => p.dias >= 0 && p.dias <= DIAS_PROXIMOS),
  };
}

export const fechaDeCierre = (lote: Lote) => lote.fechaCompletado || lote.fechaSalida || "";

export const textoEliminarLote = (lote: Lote | null) =>
  `¿Seguro que quieres eliminar el lote ${lote?.referenciaLote || ""}?` +
  (lote?.pagos?.length || lote?.entregas?.length || lote?.insumosComprados?.length
    ? " También se borran sus entregas, pagos e insumos. Lo que se le debe a las operarias se conserva."
    : "");
