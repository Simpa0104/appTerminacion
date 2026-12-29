// src/screens/historialPrendas.tsx
import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "react-native-paper";
import { deleteDoc } from "firebase/firestore";
import { documento } from "../firebase/colecciones";
import useFetchCollection from "../hooks/useFetchCollection";
import RegistroPrendas from "./registroPrendas";
import useStyles from "../styles/useStyles";
import {
  Acciones,
  ConfirmarEliminar,
  DataList,
  EmptyState,
  ERROR_CARGA,
  FormDialog,
  pesos,
  SearchBar,
  Stats,
} from "../components/ui";
import Layout from "../components/layout";
import { ProcesosChips, ServicioFiltro } from "../components/servicios";
import { esDelServicio, FiltroServicio, procesosDe, nombreServicio } from "../utils/servicios";

export default function HistorialPrendas() {
  const styles = useStyles();
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [search, setSearch] = useState("");
  const [prendaEditando, setPrendaEditando] = useState<any>(null);
  const [mostrarDialogoEliminar, setMostrarDialogoEliminar] = useState(false);
  const [prendaAEliminar, setPrendaAEliminar] = useState<any>(null);

  const [servicio, setServicio] = useState<FiltroServicio>("Todos");

  const { data, loading, error } = useFetchCollection("prendas");
  const prendas = data.filter((p) => esDelServicio(p, servicio));

  // Filtrar prendas
  const term = search.trim().toLowerCase();
  const prendasFiltradas = prendas.filter((prenda) => {
    if (!term) return true;
    return (
      String(prenda.tipoPrenda || "").toLowerCase().includes(term) ||
      String(prenda.marca || "").toLowerCase().includes(term) ||
      String(prenda.referencia || "").toLowerCase().includes(term)
    );
  });

  const confirmarEliminacion = (prenda: any) => {
    setPrendaAEliminar(prenda);
    setMostrarDialogoEliminar(true);
  };

  const eliminarPrenda = async () => {
    if (!prendaAEliminar) return;

    try {
      await deleteDoc(documento("prendas", prendaAEliminar.id));
      setMostrarDialogoEliminar(false);
      setPrendaAEliminar(null);
    } catch (error) {
      console.error("Error eliminando prenda:", error);
      alert("No se pudo eliminar la prenda.");
    }
  };

  const chips = (prenda: any) => (
    <ProcesosChips procesos={procesosDe(prenda)} />
  );
  const acciones = (prenda: any) => (
    <Acciones onEditar={() => setPrendaEditando(prenda)} onEliminar={() => confirmarEliminacion(prenda)} />
  );

  return (
    <Layout title="Prendas" subtitle="Precios y procesos por referencia">
      <View style={styles.toolbar}>
        <Button mode="contained" icon="plus" style={{ borderRadius: 12 }} onPress={() => setMostrarFormulario(true)}>
          Nueva prenda
        </Button>
        <SearchBar placeholder="Buscar tipo, marca o referencia" value={search} onChangeText={setSearch} />
      </View>

      <ServicioFiltro value={servicio} onChange={setServicio} />

      <Stats
        items={[
          { value: prendas.length, label: "Prendas" },
          { value: new Set(prendas.map((p) => p.tipoPrenda)).size, label: "Tipos" },
          { value: new Set(prendas.map((p) => p.marca)).size, label: "Marcas" },
        ]}
      />

      <Text style={styles.sectionTitle}>Prendas registradas</Text>
      {loading ? (
        <EmptyState loading text="Cargando prendas..." />
      ) : error ? (
        <EmptyState text={ERROR_CARGA} />
      ) : prendasFiltradas.length === 0 ? (
        <EmptyState text={search ? "No se encontraron prendas" : "No hay prendas registradas"}>
          {!search && (
            <Button mode="contained" onPress={() => setMostrarFormulario(true)}>
              Crear primera prenda
            </Button>
          )}
        </EmptyState>
      ) : (
        <DataList<any>
          items={prendasFiltradas}
          columns={[
            { title: "Referencia", flex: 1.1, render: (p) => <Text style={styles.strong}>{p.referencia}</Text> },
            { title: "Tipo", flex: 1, render: (p) => p.tipoPrenda },
            { title: "Marca", flex: 1, render: (p) => p.marca },
            { title: "Servicio", flex: 1, render: nombreServicio },
            { title: "Procesos", flex: 2.6, render: chips },
            { title: "Precio", flex: 1, render: (p) => <Text style={styles.money}>{pesos(p.precioTotal)}</Text> },
            { title: "Acciones", flex: 1, render: acciones },
          ]}
          renderCard={(p) => (
            <>
              <View style={styles.rowBetween}>
                <View style={styles.flex}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{p.referencia}</Text>
                  <Text style={styles.muted}>
                    {p.tipoPrenda} · {p.marca} · {nombreServicio(p)}
                  </Text>
                </View>
                <Text style={styles.money}>{pesos(p.precioTotal)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <View style={styles.flex}>{chips(p)}</View>
                {acciones(p)}
              </View>
            </>
          )}
        />
      )}

      <FormDialog visible={mostrarFormulario} title="Nueva prenda" onClose={() => setMostrarFormulario(false)}>
        <RegistroPrendas servicio={servicio === "Todos" ? undefined : servicio} onSuccess={() => setMostrarFormulario(false)} />
      </FormDialog>

      <FormDialog visible={!!prendaEditando} title="Editar prenda" onClose={() => setPrendaEditando(null)}>
        {prendaEditando && <RegistroPrendas prenda={prendaEditando} onSuccess={() => setPrendaEditando(null)} />}
      </FormDialog>

      <ConfirmarEliminar
        visible={mostrarDialogoEliminar}
        texto={`¿Seguro que quieres eliminar la prenda ${prendaAEliminar?.referencia || ""}?`}
        onCancel={() => setMostrarDialogoEliminar(false)}
        onConfirm={eliminarPrenda}
      />
    </Layout>
  );
}
