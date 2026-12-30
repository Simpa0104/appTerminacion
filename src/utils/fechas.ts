/** Fecha como YYYY-MM-DD en hora local. */
export const aTexto = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const hoy = () => aTexto(new Date());

export const esFecha = (texto?: string) => /^\d{4}-\d{2}-\d{2}$/.test(texto || "");

/** Días de hoy a esa fecha. Negativo si ya pasó. */
export const diasHasta = (fecha: string) => Math.round((Date.parse(fecha) - Date.parse(hoy())) / 86400000);

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

/** "2026-12" a "Diciembre 2026". */
export const nombreMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} ${mes.slice(0, 4)}`;

/** Mueve un mes "2026-12" hacia adelante o hacia atrás. */
export const moverMes = (mes: string, cantidad: number) =>
  aTexto(new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1 + cantidad, 1)).slice(0, 7);
