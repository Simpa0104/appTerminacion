// Cambios sobre un lote. Las entregas, los pagos y los insumos se guardan dentro del mismo lote.
import { arrayRemove, arrayUnion, updateDoc } from "firebase/firestore";
import { documento } from "../firebase/colecciones";
import { Entrega, Insumo, Lote, Pago } from "../types/lote";
import { hoy } from "../utils/fechas";

const ref = (id: string) => documento("lotes", id);

const nuevoId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export async function cambiarEstado(lote: Lote, estado: string) {
  const cambios: Partial<Lote> = { estado };
  if (estado === "Completado") {
    cambios.fechaCompletado = hoy();
    // Desde aquí se sabe cuánto debe el cliente por este lote.
    if (!lote.pagos) cambios.pagos = [];
  }
  await updateDoc(ref(lote.id), cambios);
}

export const agregarEntrega = (loteId: string, entrega: Omit<Entrega, "id">) =>
  updateDoc(ref(loteId), { entregas: arrayUnion({ id: nuevoId(), ...entrega }) });

export const quitarEntrega = (loteId: string, entrega: Entrega) =>
  updateDoc(ref(loteId), { entregas: arrayRemove(entrega) });

export const agregarPago = (loteId: string, pago: Omit<Pago, "id">) =>
  updateDoc(ref(loteId), { pagos: arrayUnion({ id: nuevoId(), ...pago }) });

export const quitarPago = (loteId: string, pago: Pago) =>
  updateDoc(ref(loteId), { pagos: arrayRemove(pago) });

export const agregarInsumo = (loteId: string, insumo: Omit<Insumo, "id">) =>
  updateDoc(ref(loteId), { insumosComprados: arrayUnion({ id: nuevoId(), ...insumo }) });

export const quitarInsumo = (loteId: string, insumo: Insumo) =>
  updateDoc(ref(loteId), { insumosComprados: arrayRemove(insumo) });

/** Empieza a llevar el saldo de un lote antiguo que quedó sin pagar. */
export const empezarPagos = (loteId: string) => updateDoc(ref(loteId), { pagos: [] });
