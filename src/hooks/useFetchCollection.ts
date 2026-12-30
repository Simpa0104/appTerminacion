// src/hooks/useFetchCollection.ts
import { useEffect, useState } from "react";
import { onSnapshot, query, where } from "firebase/firestore";
import { Coleccion, coleccion } from "../firebase/colecciones";

interface FirebaseDoc {
  id: string;
  [key: string]: any;
}

/** `contiene` busca dentro de una lista; `igual`, un valor exacto. Sin `valor` no se lee nada. */
interface Filtro {
  campo: string;
  tipo: "igual" | "contiene";
  valor: string | undefined;
}

export default function useFetchCollection(collectionName: Coleccion, filtro?: Filtro) {
  const [data, setData] = useState<FirebaseDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { campo, tipo, valor } = filtro ?? {};

  useEffect(() => {
    if (campo) setData([]);
    setError(null);
    if (campo && !valor) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const q = campo
      ? query(coleccion(collectionName), where(campo, tipo === "contiene" ? "array-contains" : "==", valor))
      : query(coleccion(collectionName));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setData(docs);
        setLoading(false);
      },
      (err) => {
        console.error("Error cargando colección:", err);
        setError("Error al cargar los datos");
        setLoading(false);
      }
    );

    // Limpieza al desmontar el componente
    return () => unsubscribe();
  }, [collectionName, campo, tipo, valor]);

  return { data, loading, error };
}
