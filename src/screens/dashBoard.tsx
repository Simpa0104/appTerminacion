// src/screens/dashBoard.tsx
import React, { useState, useEffect } from "react";
import { Linking, Text, View } from "react-native";
import { Button, Dialog, Portal } from "react-native-paper";
import { collection, onSnapshot, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import RegistroLotes from "./registroLotes";
import RegistroPrendas from "./registroPrendas";
import Clientes from "./clientes";
import { colors } from "../styles/theme";
import useStyles from "../styles/useStyles";
import { ConfirmarEliminar, EmptyState, ERROR_CARGA, Field, FormDialog, SearchBar, Stats, TallasInput } from "../components/ui";
import LotesList from "../components/lotesList";
import Layout from "../components/layout";
import { useNavigation } from "@react-navigation/native";
import { Lote } from "../types/lote";
import { crearAvisoCompletado } from "../services/whatsappService";

export default function Dashboard() {
  const styles = useStyles();
  const [visibleForm, setVisibleForm] = useState<null | "lotes" | "prendas" | "clientes">(null);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [search, setSearch] = useState("");
  const [loteEditando, setLoteEditando] = useState<Lote | null>(null);
  const [dialogoEliminar, setDialogoEliminar] = useState(false);
  const [loteAEliminar, setLoteAEliminar] = useState<Lote | null>(null);
  const [aviso, setAviso] = useState<{ lote: Lote; enlace: string | null } | null>(null);
  const navigation = useNavigation();

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "lotes"), (snapshot) => {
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

  const actualizarEstado = async (id: string, nuevoEstado: string) => {
    const loteActual = lotes.find((l) => l.id === id);
    try {
      await updateDoc(doc(db, "lotes", id), { estado: nuevoEstado });
    } catch (err) {
      console.error("Error actualizando estado:", err);
      alert("No se pudo cambiar el estado del lote.");
      return;
    }

    if (nuevoEstado === "Completado" && loteActual) {
      try {
        setAviso({ lote: loteActual, enlace: await crearAvisoCompletado(loteActual) });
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

  const handleCloseForm = () => {
    setVisibleForm(null);
  };

  const iniciarEdicion = (lote: Lote) => {
    setLoteEditando(lote);
  };

  const guardarEdicion = async () => {
    if (!loteEditando) return;

    try {
      const { id, ...datos } = loteEditando;
      await updateDoc(doc(db, "lotes", id), datos);
      setLotes((prev) => prev.map((l) => (l.id === id ? loteEditando : l)));
      setLoteEditando(null);
    } catch (error) {
      console.error("Error actualizando lote:", error);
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
    } catch (error) {
      console.error("Error eliminando lote:", error);
    }
  };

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
      component: <RegistroLotes onSuccess={handleCloseForm} />
    },
    prendas: {
      title: "Nueva prenda",
      component: <RegistroPrendas onSuccess={handleCloseForm} />
    },
    clientes: {
      title: "Nuevo cliente",
      component: <Clientes onSuccess={handleCloseForm} />
    },
  };

  const editar = (campo: string, valor: string) =>
    setLoteEditando((actual) => (actual ? { ...actual, [campo]: valor } : actual));

  return (
    <Layout title="Lotes" subtitle="Mary Terminación">
      <View style={styles.toolbar}>
        <View style={styles.actions}>
          <Button mode="contained" icon="plus" style={styles.actionMain} onPress={() => setVisibleForm("lotes")}>
            Nuevo lote
          </Button>
          <Button mode="outlined" icon="tshirt-crew-outline" style={styles.actionSecondary} onPress={() => setVisibleForm("prendas")}>
            Prenda
          </Button>
          <Button mode="outlined" icon="account-plus-outline" style={styles.actionSecondary} onPress={() => setVisibleForm("clientes")}>
            Cliente
          </Button>
        </View>
        <SearchBar placeholder="Buscar cliente, referencia o tipo" value={search} onChangeText={setSearch} />
      </View>

      <Stats
        items={[
          { value: lotes.length, label: "Activos" },
          { value: lotes.filter((l) => l.estado === "Recibido").length, label: "Recibidos" },
          { value: lotes.filter((l) => l.estado === "En proceso").length, label: "En proceso" },
        ]}
      />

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
          onVer={(lote) => (navigation as any).navigate("LoteDetalles", { lote })}
          onEditar={iniciarEdicion}
          onEliminar={confirmarEliminacion}
          onEstado={actualizarEstado}
        />
      )}

      <FormDialog visible={!!visibleForm} title={visibleForm ? forms[visibleForm].title : ""} onClose={handleCloseForm}>
        {visibleForm && forms[visibleForm].component}
      </FormDialog>

      <FormDialog visible={!!loteEditando} title="Editar lote" onClose={() => setLoteEditando(null)} onSave={guardarEdicion}>
        {loteEditando && (
          <>
            <View style={styles.fields}>
              <Field half label="Fecha de entrada" placeholder="AAAA-MM-DD" value={loteEditando.fechaEntrada} onChangeText={(t) => editar("fechaEntrada", t)} />
              <Field half label="Fecha de salida" placeholder="AAAA-MM-DD" value={loteEditando.fechaSalida} onChangeText={(t) => editar("fechaSalida", t)} />
              <Field half label="Referencia del lote" value={loteEditando.referenciaLote} onChangeText={(t) => editar("referenciaLote", t)} />
              <Field half label="Cliente" value={loteEditando.cliente} onChangeText={(t) => editar("cliente", t)} />
              <Field half label="Tipo de prenda" value={loteEditando.tipoPrenda} onChangeText={(t) => editar("tipoPrenda", t)} />
              <Field half label="Referencia de prenda" value={loteEditando.referenciaPrenda} onChangeText={(t) => editar("referenciaPrenda", t)} />
              <Field label="Colores" keyboardType="numeric" value={String(loteEditando.colores || "")} onChangeText={(t) => editar("colores", t)} />
            </View>

            <Text style={styles.sectionTitle}>Cantidades por talla</Text>
            <TallasInput valores={loteEditando} onChange={editar} />

            <Text style={styles.sectionTitle}>Totales</Text>
            <View style={styles.fields}>
              <Field half label="Total de prendas" keyboardType="numeric" value={String(loteEditando.totalPrendas || "")} onChangeText={(t) => editar("totalPrendas", t)} />
              <Field half label="Total del lote (COP)" keyboardType="numeric" value={String(loteEditando.totalLote || "")} onChangeText={(t) => editar("totalLote", t)} />
              <Field label="Insumos (opcional)" multiline placeholder="Botones, hilos, etiquetas..." value={loteEditando.insumos} onChangeText={(t) => editar("insumos", t)} />
            </View>
          </>
        )}
      </FormDialog>

      <ConfirmarEliminar
        visible={dialogoEliminar}
        texto={`¿Seguro que quieres eliminar el lote ${loteAEliminar?.referenciaLote || ""}?`}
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
