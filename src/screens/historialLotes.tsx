// src/screens/historialLotes.tsx
import React, { useState, useEffect } from "react";
import { Text, View } from "react-native";
import { collection, onSnapshot, doc, deleteDoc, updateDoc } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import useStyles from "../styles/useStyles";
import { ConfirmarEliminar, EmptyState, ERROR_CARGA, pesos, SearchBar, Stats } from "../components/ui";
import LotesList from "../components/lotesList";
import Layout from "../components/layout";
import { useNavigation } from "@react-navigation/native";
import { Lote } from "../types/lote";

export default function HistorialLotes() {
    const styles = useStyles();
    const [lotes, setLotes] = useState<Lote[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorCarga, setErrorCarga] = useState("");
    const [search, setSearch] = useState("");
    const [dialogoEliminar, setDialogoEliminar] = useState(false);
    const [loteAEliminar, setLoteAEliminar] = useState<Lote | null>(null);
    const navigation = useNavigation();

    useEffect(() => {
        const unsubscribe = onSnapshot(collection(db, "lotes"), (snapshot) => {
            const lotesData = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Lote));
            // Filtrar solo los lotes COMPLETADOS
            const lotesCompletados = lotesData.filter(l => l.estado === "Completado");
            // Ordenar por fecha de salida (más reciente primero)
            lotesCompletados.sort((a, b) => {
                const dateA = new Date(a.fechaSalida || 0);
                const dateB = new Date(b.fechaSalida || 0);
                return dateB.getTime() - dateA.getTime();
            });
            setLotes(lotesCompletados);
            setLoading(false);
        }, (err) => {
            console.error("Error cargando lotes:", err);
            setErrorCarga(ERROR_CARGA);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const actualizarEstado = async (id: string, nuevoEstado: string) => {
        try {
            await updateDoc(doc(db, "lotes", id), { estado: nuevoEstado });
            setLotes((prev) => prev.map((l) => (l.id === id ? { ...l, estado: nuevoEstado } : l)));
        } catch (err) {
            console.error("Error actualizando estado:", err);
        }
    };

    const confirmarEliminacion = (lote: Lote) => {
        setLoteAEliminar(lote);
        setDialogoEliminar(true);
    };

    const eliminarLote = async () => {
        if (!loteAEliminar) return;

        try {
            await deleteDoc(doc(db, "lotes", loteAEliminar.id));
            setLotes((prev) => prev.filter(l => l.id !== loteAEliminar.id));
            setDialogoEliminar(false);
            setLoteAEliminar(null);
        } catch (err) {
            console.error("Error eliminando lote:", err);
            alert("Error al eliminar el lote");
        }
    };

    const term = search.trim().toLowerCase();
    const lotesFiltrados = lotes.filter((lote) => {
        if (!term) return true;
        return (
            String(lote.cliente || "").toLowerCase().includes(term) ||
            String(lote.referenciaLote || "").toLowerCase().includes(term) ||
            String(lote.referenciaPrenda || "").toLowerCase().includes(term) ||
            String(lote.tipoPrenda || "").toLowerCase().includes(term)
        );
    });

    // Calcular solo ingresos totales
    const totalIngresoHistorial = lotes.reduce((sum, l) => sum + (Number(l.totalLote) || 0), 0);

    return (
        <Layout title="Historial" subtitle="Lotes completados">
            <Stats
                items={[
                    { value: lotes.length, label: "Completados" },
                    { value: pesos(totalIngresoHistorial), label: "Ingresos totales" },
                ]}
            />
            <View style={styles.toolbar}>
                <SearchBar placeholder="Buscar en el historial" value={search} onChangeText={setSearch} />
            </View>

            <Text style={styles.sectionTitle}>Lotes completados</Text>
            {loading ? (
                <EmptyState loading text="Cargando historial..." />
            ) : errorCarga ? (
              <EmptyState text={errorCarga} />
            ) : lotesFiltrados.length === 0 ? (
                <EmptyState
                    text={
                        search
                            ? "No se encontraron lotes con ese criterio"
                            : "Los lotes aparecerán aquí cuando cambies su estado a Completado"
                    }
                />
            ) : (
                <LotesList
                    lotes={lotesFiltrados}
                    onVer={(lote) => (navigation as any).navigate("LoteDetalles", { lote })}
                    onEliminar={confirmarEliminacion}
                    onEstado={actualizarEstado}
                />
            )}

            <ConfirmarEliminar
                visible={dialogoEliminar}
                texto={`¿Seguro que quieres eliminar el lote ${loteAEliminar?.referenciaLote || ""}?`}
                onCancel={() => setDialogoEliminar(false)}
                onConfirm={eliminarLote}
            />
        </Layout>
    );
}
