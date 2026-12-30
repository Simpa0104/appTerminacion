// src/screens/historialLotes.tsx
import React, { useState, useEffect } from "react";
import { Text, View } from "react-native";
import { onSnapshot, deleteDoc } from "firebase/firestore";
import { coleccion, documento } from "../firebase/colecciones";
import useStyles from "../styles/useStyles";
import { ConfirmarEliminar, EmptyState, ERROR_CARGA, FormDialog, pesos, SearchBar, Stats } from "../components/ui";
import LotesList from "../components/lotesList";
import Layout from "../components/layout";
import { ServicioFiltro } from "../components/servicios";
import { esDelServicio, FiltroServicio } from "../utils/servicios";
import { useNavigation } from "@react-navigation/native";
import { Lote } from "../types/lote";
import RegistroLotes from "./registroLotes";
import { cambiarEstado } from "../services/lotesService";
import { porCobrar, textoEliminarLote } from "../utils/lotes";

export default function HistorialLotes() {
    const styles = useStyles();
    const [todos, setLotes] = useState<Lote[]>([]);
    const [servicio, setServicio] = useState<FiltroServicio>("Todos");
    const [loading, setLoading] = useState(true);
    const [errorCarga, setErrorCarga] = useState("");
    const [search, setSearch] = useState("");
    const [dialogoEliminar, setDialogoEliminar] = useState(false);
    const [loteAEliminar, setLoteAEliminar] = useState<Lote | null>(null);
    const [loteEditando, setLoteEditando] = useState<Lote | null>(null);
    const navigation = useNavigation();

    useEffect(() => {
        const unsubscribe = onSnapshot(coleccion("lotes"), (snapshot) => {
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

    const actualizarEstado = async (lote: Lote, nuevoEstado: string) => {
        if (nuevoEstado === lote.estado) return;
        try {
            await cambiarEstado(lote, nuevoEstado);
        } catch (err) {
            console.error("Error actualizando estado:", err);
            alert("No se pudo cambiar el estado del lote.");
        }
    };

    const confirmarEliminacion = (lote: Lote) => {
        setLoteAEliminar(lote);
        setDialogoEliminar(true);
    };

    const eliminarLote = async () => {
        if (!loteAEliminar) return;

        try {
            await deleteDoc(documento("lotes", loteAEliminar.id));
            setLotes((prev) => prev.filter(l => l.id !== loteAEliminar.id));
            setDialogoEliminar(false);
            setLoteAEliminar(null);
        } catch (err) {
            console.error("Error eliminando lote:", err);
            alert("Error al eliminar el lote");
        }
    };

    const lotes = todos.filter((l) => esDelServicio(l, servicio));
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

    const totalFacturado = lotes.reduce((sum, l) => sum + (Number(l.totalLote) || 0), 0);

    return (
        <Layout title="Historial" subtitle="Lotes completados">
            <ServicioFiltro value={servicio} onChange={setServicio} />
            <Stats
                items={[
                    { value: lotes.length, label: "Completados" },
                    { value: pesos(totalFacturado), label: "Facturado" },
                    { value: pesos(lotes.reduce((sum, l) => sum + porCobrar(l), 0)), label: "Por cobrar" },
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
                    enHistorial
                    onVer={(lote) => (navigation as any).navigate("LoteDetalles", { lote })}
                    onEditar={setLoteEditando}
                    onEliminar={confirmarEliminacion}
                    onEstado={actualizarEstado}
                />
            )}

            <FormDialog visible={!!loteEditando} title="Editar lote" onClose={() => setLoteEditando(null)}>
                {loteEditando && <RegistroLotes lote={loteEditando} onSuccess={() => setLoteEditando(null)} />}
            </FormDialog>

            <ConfirmarEliminar
                visible={dialogoEliminar}
                texto={textoEliminarLote(loteAEliminar)}
                onCancel={() => setDialogoEliminar(false)}
                onConfirm={eliminarLote}
            />
        </Layout>
    );
}
