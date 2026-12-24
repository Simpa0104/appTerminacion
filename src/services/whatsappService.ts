// Prepara el aviso para enviarlo desde el WhatsApp de quien usa la app. No necesita claves.
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";

/** Agrega el 57 de Colombia si el número no trae indicativo. */
function formatearTelefono(celular: string): string {
  const numero = celular.replace(/\D/g, "");
  return numero.length > 10 ? numero : `57${numero}`;
}

/** Enlace de WhatsApp con el mensaje escrito, o null si el cliente no tiene celular. */
export async function crearAvisoCompletado(lote: any): Promise<string | null> {
  const clientes = await getDocs(
    query(collection(db, "clientes"), where("nombreCliente", "==", lote.cliente || ""))
  );
  const celular = clientes.empty ? "" : String(clientes.docs[0].data().celular || "").trim();
  if (!celular) return null;

  const mensaje = [
    `Hola, ${lote.cliente}. Su lote ${lote.referenciaLote || ""} ya está terminado.`,
    `Prenda: ${lote.tipoPrenda || "N/A"}`,
    `Cantidad: ${lote.totalPrendas || 0}`,
    `Total: $${(Number(lote.totalLote) || 0).toLocaleString("es-CO")}`,
    "Mary Terminación",
  ].join("\n");
  return `https://wa.me/${formatearTelefono(celular)}?text=${encodeURIComponent(mensaje)}`;
}
