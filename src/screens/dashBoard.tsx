// src/screens/dashBoard.tsx
import React, { useState, useEffect } from "react";
import { Linking, Text, View } from "react-native";
import { Button, Dialog, Portal } from "react-native-paper";
import { onSnapshot, deleteDoc } from "firebase/firestore";
import { coleccion, documento } from "../firebase/colecciones";
import RegistroLotes from "./registroLotes";
import RegistroPrendas from "./registroPrendas";
import Clientes from "./clientes";
import { colors } from "../styles/theme";
import useStyles from "../styles/useStyles";
import { ConfirmarEliminar, EmptyState, ERROR_CARGA, FormDialog, SearchBar, Stats } from "../components/ui";
import LotesList from "../components/lotesList";
import EntregasPendientes from "../components/plazoEntrega";
import Layout from "../components/layout";
import { objetivos } from "../components/guia";
import { ServicioFiltro } from "../components/servicios";
import { esDelServicio, FiltroServicio } from "../utils/servicios";
import { useNavigation } from "@react-navigation/native";
import { Lote } from "../types/lote";
import { crearAvisoCompletado } from "../services/whatsappService";
import { cambiarEstado } from "../services/lotesService";
import { textoEliminarLote } from "../utils/lotes";

export default function Dashboard() {
  const styles = useStyles();
  const [visibleForm, setVisibleForm] = useState<null | "lotes" | "prendas" | "clientes">(null);
  const [todos, setLotes] = useState<Lote[]>([]);
  const [servicio, setServicio] = useState<FiltroServicio>("Todos");
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [search, setSearch] = useState("");
  const [loteEditando, setLoteEditando] = useState<Lote | null>(null);
  const [dialogoEliminar, setDialogoEliminar] = useState(false);
  const [loteAEliminar, setLoteAEliminar] = useState<Lote | null>(null);
  const [aviso, setAviso] = useState<{ lote: Lote; enlace: string | null } | null>(null);
  const navigation = useNavigation();

  useEffect(() => {
    const unsubscribe = onSnapshot(coleccion("lotes"), (snapshot) => {
      const lotesData = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Lote));
      const lotesFiltradosEstado = lotesData.filter(lote => lote.estado !== "Completado");
      lotesFiltradosEstado.sort((a, b) => {
        const dateA = new Date(a.fechaEntrada || 0);
        const dateB = new Date(b.fechaEntrada || 0);
        return dateB.getTime() - dateA.getTime();
      });
      setLotes(lotesFiltradosEstado);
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
      return;
    }

    if (nuevoEstado === "Completado") {
      try {
        setAviso({ lote, enlace: await crearAvisoCompletado(lote) });
      } catch (err) {
        console.error("Error preparando el aviso:", err);
      }
    }
  };

  const enviarAviso = async () => {
    const enlace = aviso?.enlace;
    setAviso(null);
    if (!enlace) return;
    try {
      await Linking.openURL(enlace);
    } catch (err) {
      console.error("Error abriendo WhatsApp:", err);
      alert("No se pudo abrir WhatsApp.");
    }
  };

  const verLote = (lote: Lote) => (navigation as any).navigate("LoteDetalles", { lote });

  const handleCloseForm = () => {
    setVisibleForm(null);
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
    } catch (error) {
      console.error("Error eliminando lote:", error);
      alert("No se pudo eliminar el lote.");
    }
  };

  const lotes = todos.filter((l) => esDelServicio(l, servicio));
  const servicioNuevo = servicio === "Todos" ? undefined : servicio;
  const term = search.trim().toLowerCase();
  const lotesFiltrados = lotes.filter((lote) => {
    if (!term) return true;
    return (
      String(lote.cliente || "").toLowerCase().includes(term) ||
      String(lote.referenciaLote || "").toLowerCase().includes(term) ||
      String(lote.referenciaPrenda || "").toLowerCase().includes(term) ||
      String(lote.tipoPrenda || "").toLowerCase().includes(term) ||
      String(lote.totalPrendas || "").includes(term)
    );
  });

  const forms: Record<string, { title: string; component: React.ReactNode }> = {
    lotes: {
      title: "Nuevo lote",
      component: <RegistroLotes servicio={servicioNuevo} onSuccess={handleCloseForm} />
    },
    prendas: {
      title: "Nueva prenda",
      component: <RegistroPrendas servicio={servicioNuevo} onSuccess={handleCloseForm} />
    },
    clientes: {
      title: "Nuevo cliente",
      component: <Clientes onSuccess={handleCloseForm} />
    },
  };

  return (
    <Layout title="Lotes" subtitle="Mary Terminación">
      <View style={styles.toolbar}>
        <View style={styles.actions}>
          <Button ref={objetivos.lote} mode="contained" icon="plus" style={styles.actionMain} onPress={() => setVisibleForm("lotes")}>
            Nuevo lote
          </Button>
          <Button ref={objetivos.prenda} mode="outlined" icon="tshirt-crew-outline" style={styles.actionSecondary} onPress={() => setVisibleForm("prendas")}>
            Prenda
          </Button>
          <Button ref={objetivos.cliente} mode="outlined" icon="account-plus-outline" style={styles.actionSecondary} onPress={() => setVisibleForm("clientes")}>
            Cliente
          </Button>
        </View>
        <SearchBar placeholder="Buscar cliente, referencia o tipo" value={search} onChangeText={setSearch} />
      </View>

      <ServicioFiltro value={servicio} onChange={setServicio} />

      <Stats
        items={[
          { value: lotes.length, label: "Activos" },
          { value: lotes.filter((l) => l.estado === "Recibido").length, label: "Recibidos" },
          { value: lotes.filter((l) => String(l.estado).startsWith("En ")).length, label: "En proceso" },
        ]}
      />

      <EntregasPendientes lotes={lotes} onVer={verLote} />

      <Text style={styles.sectionTitle}>Lotes activos</Text>
      {loading ? (
        <EmptyState loading text="Cargando lotes..." />
      ) : errorCarga ? (
        <EmptyState text={errorCarga} />
      ) : lotesFiltrados.length === 0 ? (
        <EmptyState text={search ? "No se encontraron lotes con ese criterio" : "No hay lotes activos"}>
          {!search && (
            <Button mode="contained" onPress={() => setVisibleForm("lotes")}>
              Crear lote
            </Button>
          )}
        </EmptyState>
      ) : (
        <LotesList
          lotes={lotesFiltrados}
          onVer={verLote}
          onEditar={setLoteEditando}
          onEliminar={confirmarEliminacion}
          onEstado={actualizarEstado}
        />
      )}

      <FormDialog visible={!!visibleForm} title={visibleForm ? forms[visibleForm].title : ""} onClose={handleCloseForm}>
        {visibleForm && forms[visibleForm].component}
      </FormDialog>

      <FormDialog visible={!!loteEditando} title="Editar lote" onClose={() => setLoteEditando(null)}>
        {loteEditando && <RegistroLotes lote={loteEditando} onSuccess={() => setLoteEditando(null)} />}
      </FormDialog>

      <ConfirmarEliminar
        visible={dialogoEliminar}
        texto={textoEliminarLote(loteAEliminar)}
        onCancel={() => setDialogoEliminar(false)}
        onConfirm={eliminarLote}
      />

      <Portal>
        <Dialog
          visible={!!aviso}
          onDismiss={() => setAviso(null)}
          style={{ width: "90%", maxWidth: 440, alignSelf: "center", backgroundColor: colors.card }}
        >
          <Dialog.Title>Lote completado</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.body}>
              {aviso?.enlace
                ? `¿Quieres avisarle a ${aviso.lote.cliente} por WhatsApp? Podrás revisar el mensaje antes de enviarlo.`
                : `${aviso?.lote.cliente || "El cliente"} no tiene un celular registrado para avisarle por WhatsApp.`}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setAviso(null)}>{aviso?.enlace ? "Ahora no" : "Entendido"}</Button>
            {aviso?.enlace ? <Button onPress={enviarAviso}>Abrir WhatsApp</Button> : null}
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Layout>
  );
}
