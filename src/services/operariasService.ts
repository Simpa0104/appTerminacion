import { addDoc, deleteDoc, getDocs, updateDoc } from "firebase/firestore";
import { coleccion, documento } from "../firebase/colecciones";
import { Operaria, PagoOperaria, Trabajo } from "../types/operaria";
import { NombreRepetido } from "./clientesService";

const igualar = (nombre: unknown) => String(nombre || "").trim().toLowerCase();

export async function guardarOperaria(datos: Omit<Operaria, "id">, id?: string) {
  const todas = await getDocs(coleccion("operarias"));
  if (todas.docs.some((d) => d.id !== id && igualar(d.data().nombre) === igualar(datos.nombre))) {
    throw new NombreRepetido("Ya hay una operaria con ese nombre. Escribe uno distinto.");
  }
  if (id) await updateDoc(documento("operarias", id), { ...datos });
  else await addDoc(coleccion("operarias"), datos);
}

export const eliminarOperaria = (id: string) => deleteDoc(documento("operarias", id));

export async function guardarTrabajo(datos: Omit<Trabajo, "id">, id?: string) {
  if (id) await updateDoc(documento("trabajos", id), { ...datos });
  else await addDoc(coleccion("trabajos"), datos);
}

export const eliminarTrabajo = (id: string) => deleteDoc(documento("trabajos", id));

export const agregarPagoOperaria = (pago: Omit<PagoOperaria, "id">) => addDoc(coleccion("pagosOperarias"), pago);

export const eliminarPagoOperaria = (id: string) => deleteDoc(documento("pagosOperarias", id));
