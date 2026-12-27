import { addDoc, getDocs, writeBatch } from "firebase/firestore";
import { coleccion, documento } from "../firebase/colecciones";
import { db } from "../firebase/firebaseConfig";

export interface DatosCliente {
  nombreCliente: string;
  empresa: string;
  celular: string;
  nit: string;
  direccionEmpresa: string;
  ciudadEmpresa: string;
}

const igualar = (nombre: unknown) => String(nombre || "").trim().toLowerCase();

/** Error que se le puede mostrar tal cual a quien usa la app. */
export class NombreRepetido extends Error {}

/**
 * Crea o edita un cliente. Los lotes guardan el nombre del cliente, así que
 * al cambiarlo también se cambia en sus lotes.
 */
export async function guardarCliente(datos: DatosCliente, actual?: { id: string; nombreCliente?: string }) {
  const nombre = datos.nombreCliente.trim();
  const nuevos = { ...datos, nombreCliente: nombre };
  const cambiaNombre = !actual || actual.nombreCliente !== nombre;

  if (cambiaNombre) {
    const clientes = await getDocs(coleccion("clientes"));
    if (clientes.docs.some((d) => d.id !== actual?.id && igualar(d.data().nombreCliente) === igualar(nombre))) {
      throw new NombreRepetido("Ya hay un cliente con ese nombre. Escribe uno distinto.");
    }
  }

  if (!actual) {
    await addDoc(coleccion("clientes"), nuevos);
    return;
  }

  const lotes = cambiaNombre && actual.nombreCliente
    ? (await getDocs(coleccion("lotes"))).docs.filter((d) => d.data().cliente === actual.nombreCliente)
    : [];
  // Firestore acepta hasta 500 cambios juntos. El cliente va en el último grupo:
  // si algo falla antes, conserva su nombre y se puede repetir.
  for (let i = 0; ; i += 499) {
    const grupo = lotes.slice(i, i + 499);
    const ultimo = i + 499 >= lotes.length;
    const batch = writeBatch(db);
    grupo.forEach((d) => batch.update(documento("lotes", d.id), { cliente: nombre }));
    if (ultimo) batch.update(documento("clientes", actual.id), { ...nuevos });
    await batch.commit();
    if (ultimo) return;
  }
}
