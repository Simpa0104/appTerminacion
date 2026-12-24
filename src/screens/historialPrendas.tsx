// src/screens/historialPrendas.tsx
import React, { useState, useEffect } from "react";
import { Text, View } from "react-native";
import { Button } from "react-native-paper";
import { collection, doc, updateDoc, deleteDoc } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import useFetchCollection from "../hooks/useFetchCollection";
import RegistroPrendas from "./registroPrendas";
import useStyles from "../styles/useStyles";
import {
  Acciones,
  ConfirmarEliminar,
  DataList,
  EmptyState,
  ERROR_CARGA,
  Field,
  FormDialog,
  pesos,
  ProcesoCustom,
  PROCESOS,
  ProcesosInput,
  SearchBar,
  Stats,
} from "../components/ui";
import Layout from "../components/layout";

export default function HistorialPrendas() {
  const styles = useStyles();
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [search, setSearch] = useState("");
  const [prendaEditando, setPrendaEditando] = useState<any>(null);
  const [mostrarDialogoEliminar, setMostrarDialogoEliminar] = useState(false);
  const [prendaAEliminar, setPrendaAEliminar] = useState<any>(null);
  const [precioTotalEdicion, setPrecioTotalEdicion] = useState(0);

  const { data: prendas, loading, error } = useFetchCollection("prendas");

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

  // Recalcular precio total al editar
  useEffect(() => {
    if (!prendaEditando) return;

    let total = 0;

    // Abotonar
    if (prendaEditando.precioAbotonar && prendaEditando.cantidadBotones) {
      total += parseFloat(prendaEditando.precioAbotonar) * parseInt(prendaEditando.cantidadBotones);
    }

    // Procesos predeterminados
    PROCESOS.forEach((item) => {
      if (prendaEditando[item.key]) {
        total += parseFloat(prendaEditando[item.precio]) || 0;
      }
    });

    // Procesos personalizados
    if (prendaEditando.procesosPersonalizados && Array.isArray(prendaEditando.procesosPersonalizados)) {
      prendaEditando.procesosPersonalizados.forEach((proceso: any) => {
        total += parseFloat(proceso.precio) || 0;
      });
    }

    setPrecioTotalEdicion(total);
  }, [prendaEditando]);

  const iniciarEdicion = (prenda: any) => {
    setPrendaEditando({
      ...prenda,
      precioAbotonar: String(prenda.precioAbotonar || ""),
      cantidadBotones: String(prenda.cantidadBotones || ""),
      precioPulir: String(prenda.precioPulir || ""),
      precioPlanchar: String(prenda.precioPlanchar || ""),
      precioEtiquetar: String(prenda.precioEtiquetar || ""),
      precioPlaca: String(prenda.precioPlaca || ""),
      precioDoblar: String(prenda.precioDoblar || ""),
      precioEmpacar: String(prenda.precioEmpacar || ""),
      procesosPersonalizados: prenda.procesosPersonalizados || [],
    });
  };

  const guardarEdicion = async () => {
    if (!prendaEditando) return;

    try {
      const { id, ...datos } = prendaEditando;

      // Filtrar procesos personalizados válidos
      const procesosValidos = prendaEditando.procesosPersonalizados.filter(
        (p: any) => p.nombre.trim() !== "" && p.precio !== ""
      );

      const datosActualizados = {
        ...datos,
        precioAbotonar: parseFloat(prendaEditando.precioAbotonar) || 0,
        precioPulir: parseFloat(prendaEditando.precioPulir) || 0,
        precioPlanchar: parseFloat(prendaEditando.precioPlanchar) || 0,
        precioEtiquetar: parseFloat(prendaEditando.precioEtiquetar) || 0,
        precioPlaca: parseFloat(prendaEditando.precioPlaca) || 0,
        precioDoblar: parseFloat(prendaEditando.precioDoblar) || 0,
        precioEmpacar: parseFloat(prendaEditando.precioEmpacar) || 0,
        cantidadBotones: parseInt(prendaEditando.cantidadBotones) || 0,
        procesosPersonalizados: procesosValidos,
        precioTotal: precioTotalEdicion,
      };

      await updateDoc(doc(db, "prendas", id), datosActualizados);
      setPrendaEditando(null);
    } catch (error) {
      console.error("Error actualizando prenda:", error);
    }
  };

  const confirmarEliminacion = (prenda: any) => {
    setPrendaAEliminar(prenda);
    setMostrarDialogoEliminar(true);
  };

  const eliminarPrenda = async () => {
    if (!prendaAEliminar) return;

    try {
      await deleteDoc(doc(db, "prendas", prendaAEliminar.id));
      setMostrarDialogoEliminar(false);
      setPrendaAEliminar(null);
    } catch (error) {
      console.error("Error eliminando prenda:", error);
    }
  };

  // Funciones para manejar procesos personalizados en edición
  const agregarProcesoEnEdicion = () => {
    if (!prendaEditando) return;

    const nuevosProcesos = [
      ...prendaEditando.procesosPersonalizados,
      { nombre: "", precio: "" }
    ];

    setPrendaEditando({
      ...prendaEditando,
      procesosPersonalizados: nuevosProcesos
    });
  };

  const eliminarProcesoEnEdicion = (index: number) => {
    if (!prendaEditando) return;

    const nuevosProcesos = prendaEditando.procesosPersonalizados.filter(
      (_: any, i: number) => i !== index
    );

    setPrendaEditando({
      ...prendaEditando,
      procesosPersonalizados: nuevosProcesos
    });
  };

  const actualizarProcesoEnEdicion = (index: number, campo: "nombre" | "precio", valor: string) => {
    if (!prendaEditando) return;

    const nuevosProcesos = [...prendaEditando.procesosPersonalizados];
    nuevosProcesos[index] = {
      ...nuevosProcesos[index],
      [campo]: campo === "precio" ? (parseFloat(valor) || 0) : valor
    };

    setPrendaEditando({
      ...prendaEditando,
      procesosPersonalizados: nuevosProcesos
    });
  };

  const editar = (campo: string, valor: any) =>
    setPrendaEditando((actual: any) => (actual ? { ...actual, [campo]: valor } : actual));

  const chips = (prenda: any) => (
    <View style={styles.chips}>
      {PROCESOS.filter((p) => prenda[p.key]).map((p) => (
        <Text key={p.key} style={styles.chip}>{p.label}</Text>
      ))}
      {(prenda.procesosPersonalizados || []).map((proceso: any, idx: number) => (
        <Text key={idx} style={styles.chip}>{proceso.nombre}</Text>
      ))}
    </View>
  );
  const acciones = (prenda: any) => (
    <Acciones onEditar={() => iniciarEdicion(prenda)} onEliminar={() => confirmarEliminacion(prenda)} />
  );

  return (
    <Layout title="Prendas" subtitle="Precios y procesos por referencia">
      <View style={styles.toolbar}>
        <Button mode="contained" icon="plus" style={{ borderRadius: 12 }} onPress={() => setMostrarFormulario(true)}>
          Nueva prenda
        </Button>
        <SearchBar placeholder="Buscar tipo, marca o referencia" value={search} onChangeText={setSearch} />
      </View>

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
            { title: "Botones", flex: 0.7, render: (p) => p.cantidadBotones || 0 },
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
                    {p.tipoPrenda} · {p.marca} · {p.cantidadBotones || 0} botones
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
        <RegistroPrendas onSuccess={() => setMostrarFormulario(false)} />
      </FormDialog>

      <FormDialog visible={!!prendaEditando} title="Editar prenda" onClose={() => setPrendaEditando(null)} onSave={guardarEdicion}>
        {prendaEditando && (
          <>
            <View style={styles.fields}>
              <Field half label="Tipo de prenda" value={prendaEditando.tipoPrenda} onChangeText={(t) => editar("tipoPrenda", t)} />
              <Field half label="Marca" value={prendaEditando.marca} onChangeText={(t) => editar("marca", t)} />
              <Field label="Referencia" value={prendaEditando.referencia} onChangeText={(t) => editar("referencia", t)} />
            </View>

            <Text style={styles.sectionTitle}>Procesos</Text>
            <View style={styles.fields}>
              <Field
                half
                label="Abotonar: precio por botón"
                keyboardType="numeric"
                value={prendaEditando.precioAbotonar}
                onChangeText={(t) => editar("precioAbotonar", t)}
              />
              <Field
                half
                label="Cantidad de botones"
                keyboardType="numeric"
                value={prendaEditando.cantidadBotones}
                onChangeText={(t) => editar("cantidadBotones", t)}
              />
            </View>
            <ProcesosInput valores={prendaEditando} onChange={editar} />

            <Text style={styles.sectionTitle}>Procesos personalizados</Text>
            {prendaEditando.procesosPersonalizados.map((proceso: any, index: number) => (
              <ProcesoCustom
                key={index}
                index={index}
                nombre={proceso.nombre}
                precio={String(proceso.precio)}
                onNombre={(t) => actualizarProcesoEnEdicion(index, "nombre", t)}
                onPrecio={(t) => actualizarProcesoEnEdicion(index, "precio", t)}
                onEliminar={() => eliminarProcesoEnEdicion(index)}
              />
            ))}
            <Button mode="outlined" icon="plus" style={{ borderRadius: 12 }} onPress={agregarProcesoEnEdicion}>
              Agregar proceso
            </Button>

            <View style={[styles.summary, styles.rowBetween]}>
              <Text style={styles.strong}>Costo por prenda</Text>
              <Text style={styles.moneyBig}>{pesos(precioTotalEdicion)}</Text>
            </View>
          </>
        )}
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
