// src/screens/listaClientes.tsx
import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "react-native-paper";
import { deleteDoc } from "firebase/firestore";
import { documento } from "../firebase/colecciones";
import useFetchCollection from "../hooks/useFetchCollection";
import Clientes from "./clientes";
import Layout from "../components/layout";
import { Acciones, ConfirmarEliminar, DataList, EmptyState, ERROR_CARGA, FormDialog, pesos, SearchBar, Stats } from "../components/ui";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { Lote } from "../types/lote";
import { porCobrar } from "../utils/lotes";

export default function ListaClientes() {
  const styles = useStyles();
  const [search, setSearch] = useState("");
  // null: cerrado. {}: cliente nuevo.
  const [enFormulario, setEnFormulario] = useState<any>(null);
  const [aEliminar, setAEliminar] = useState<any>(null);
  const { data: clientes, loading, error } = useFetchCollection("clientes");
  const { data: lotes, loading: loadingLotes, error: errorLotes } = useFetchCollection("lotes");

  const filas = clientes
    .map((c) => {
      const suyos = (lotes as Lote[]).filter((l) => l.cliente === c.nombreCliente);
      return {
        ...c,
        activos: suyos.filter((l) => l.estado !== "Completado").length,
        lotes: suyos.length,
        debe: suyos.reduce((suma, l) => suma + porCobrar(l), 0),
      } as any;
    })
    .sort((a, b) => String(a.nombreCliente || "").localeCompare(String(b.nombreCliente || ""), "es"));

  const term = search.trim().toLowerCase();
  const visibles = filas.filter((c) =>
    [c.nombreCliente, c.empresa, c.celular, c.nit, c.ciudadEmpresa].some((dato) => String(dato || "").toLowerCase().includes(term))
  );

  const eliminar = async () => {
    try {
      await deleteDoc(documento("clientes", aEliminar.id));
      setAEliminar(null);
    } catch (err) {
      console.error("Error eliminando cliente:", err);
      alert("No se pudo eliminar el cliente.");
    }
  };

  const saldo = (c: any) =>
    c.debe ? <Text style={[styles.strong, { color: colors.error }]}>Debe {pesos(c.debe)}</Text> : <Text style={styles.muted}>Sin saldo</Text>;
  const acciones = (c: any) => (
    <Acciones onEditar={() => setEnFormulario(clientes.find((x) => x.id === c.id))} onEliminar={() => setAEliminar(c)} />
  );

  return (
    <Layout title="Clientes" subtitle="Datos de contacto y saldos">
      <View style={styles.toolbar}>
        <Button mode="contained" icon="plus" style={{ borderRadius: 12 }} onPress={() => setEnFormulario({})}>
          Nuevo cliente
        </Button>
        <SearchBar placeholder="Buscar nombre, empresa o celular" value={search} onChangeText={setSearch} />
      </View>

      <Stats
        items={[
          { value: clientes.length, label: "Clientes" },
          { value: filas.filter((c) => c.debe).length, label: "Con saldo" },
          { value: pesos(filas.reduce((suma, c) => suma + c.debe, 0)), label: "Por cobrar" },
        ]}
      />

      <Text style={styles.sectionTitle}>Clientes registrados</Text>
      {error || errorLotes ? (
        <EmptyState text={ERROR_CARGA} />
      ) : loading || loadingLotes ? (
        <EmptyState loading text="Cargando clientes..." />
      ) : visibles.length === 0 ? (
        <EmptyState text={search ? "No se encontraron clientes" : "No hay clientes registrados"} />
      ) : (
        <DataList<any>
          items={visibles}
          columns={[
            { title: "Cliente", flex: 1.6, render: (c) => <Text style={styles.strong}>{c.nombreCliente}</Text> },
            { title: "Empresa", flex: 1.4, render: (c) => c.empresa },
            { title: "Celular", flex: 1.1, render: (c) => c.celular },
            { title: "Ciudad", flex: 1, render: (c) => c.ciudadEmpresa },
            { title: "Lotes activos", flex: 0.9, render: (c) => c.activos },
            { title: "Saldo", flex: 1.3, render: saldo },
            { title: "Acciones", flex: 1, render: acciones },
          ]}
          renderCard={(c) => (
            <>
              <View style={{ gap: 2 }}>
                <Text style={styles.cardTitle} numberOfLines={1}>{c.nombreCliente}</Text>
                <Text style={styles.muted}>{[c.empresa, c.ciudadEmpresa].filter(Boolean).join(" · ")}</Text>
                <Text style={styles.muted}>{c.celular} · {c.activos} {c.activos === 1 ? "lote activo" : "lotes activos"}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.rowBetween}>
                <View style={styles.flex}>{saldo(c)}</View>
                {acciones(c)}
              </View>
            </>
          )}
        />
      )}

      <FormDialog visible={!!enFormulario} title={enFormulario?.id ? "Editar cliente" : "Nuevo cliente"} onClose={() => setEnFormulario(null)}>
        {enFormulario && <Clientes cliente={enFormulario.id ? enFormulario : undefined} onSuccess={() => setEnFormulario(null)} />}
      </FormDialog>

      <ConfirmarEliminar
        visible={!!aEliminar}
        texto={
          `¿Seguro que quieres eliminar a ${aEliminar?.nombreCliente || "este cliente"}?` +
          (aEliminar?.lotes ? ` Sus ${aEliminar.lotes} lotes se conservan, pero ya no podrás avisarle por WhatsApp.` : "")
        }
        onCancel={() => setAEliminar(null)}
        onConfirm={eliminar}
      />
    </Layout>
  );
}
