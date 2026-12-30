// Acceso a las colecciones de Firestore.
// La cuenta de prueba trabaja en colecciones aparte y nunca toca los datos del negocio.
import { collection, doc } from "firebase/firestore";
import { auth } from "./auth";
import { db } from "./firebaseConfig";

export type Coleccion = "clientes" | "prendas" | "lotes" | "operarias" | "trabajos" | "pagosOperarias";

/** El mismo UID está en `firestore.rules`. */
const CUENTA_DE_PRUEBA = "WvOvXZFKkYO6el3D3wUimPIWCAZ2";

export const esCuentaDePrueba = () => auth.currentUser?.uid === CUENTA_DE_PRUEBA;

const ruta = (nombre: Coleccion) => (esCuentaDePrueba() ? `prueba_${nombre}` : nombre);

export const coleccion = (nombre: Coleccion) => collection(db, ruta(nombre));

export const documento = (nombre: Coleccion, id: string) => doc(db, ruta(nombre), id);
