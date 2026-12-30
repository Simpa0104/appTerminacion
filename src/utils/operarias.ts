// Cuentas de las operarias y costos de los lotes.
import { Lote } from "../types/lote";
import { PagoOperaria, Trabajo } from "../types/operaria";
import { num } from "./lotes";

const sumar = (lista: { valor: number }[]) => lista.reduce((suma, x) => suma + num(x.valor), 0);

/** Parte de un trabajo que le toca a un lote. Los pesos que no se pueden repartir van al primero. */
export function valorEnLote(trabajo: Trabajo, loteId: string) {
  const posicion = trabajo.loteIds.indexOf(loteId);
  if (posicion < 0) return 0;
  const parte = Math.floor(num(trabajo.valor) / trabajo.loteIds.length);
  return posicion === 0 ? num(trabajo.valor) - parte * (trabajo.loteIds.length - 1) : parte;
}

export function costosDe(lote: Lote, trabajos: Trabajo[]) {
  const insumos = sumar(lote.insumosComprados || []);
  const operarias = trabajos.reduce((suma, t) => suma + valorEnLote(t, lote.id), 0);
  return { insumos, operarias, total: insumos + operarias, ganancia: num(lote.totalLote) - insumos - operarias };
}

/** Saldo negativo: se le adelantó más de lo que ha trabajado. */
export function cuentaDe(operariaId: string, trabajos: Trabajo[], pagos: PagoOperaria[]) {
  const ganado = sumar(trabajos.filter((t) => t.operariaId === operariaId));
  const pagado = sumar(pagos.filter((p) => p.operariaId === operariaId));
  return { ganado, pagado, saldo: ganado - pagado };
}

/** Texto único para elegir cada lote: los activos primero y los más nuevos arriba. */
export function opcionesDeLotes(lotes: Lote[]) {
  const orden = [...lotes].sort(
    (a, b) =>
      Number(a.estado === "Completado") - Number(b.estado === "Completado") ||
      String(b.fechaEntrada || "").localeCompare(String(a.fechaEntrada || ""))
  );
  const usados = new Set<string>();
  return orden.map((lote) => {
    const base = [lote.referenciaLote || "Sin ref.", lote.cliente, lote.tipoPrenda].filter(Boolean).join(" · ");
    let texto = usados.has(base) && lote.fechaEntrada ? `${base} · ${lote.fechaEntrada}` : base;
    for (let n = 2; usados.has(texto); n++) texto = `${base} (${n})`;
    usados.add(texto);
    return { id: lote.id, texto };
  });
}

export const nombreLote = (lotes: Lote[], id: string) => {
  const lote = lotes.find((l) => l.id === id);
  return lote ? lote.referenciaLote || "Sin ref." : "Lote eliminado";
};
