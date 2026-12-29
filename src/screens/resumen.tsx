// Cuentas del negocio por mes y por cliente.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { IconButton } from "react-native-paper";
import useFetchCollection from "../hooks/useFetchCollection";
import Layout from "../components/layout";
import { DataList, Dato, EmptyState, ERROR_CARGA, pesos, Stats } from "../components/ui";
import { ServicioFiltro } from "../components/servicios";
import { esDelServicio, FiltroServicio } from "../utils/servicios";
import useStyles from "../styles/useStyles";
import { Lote } from "../types/lote";
import { hoy, moverMes, nombreMes } from "../utils/fechas";
import { entregasDe, fechaDeCierre, num, pagosDe, porCobrar, sinRegistroDePagos } from "../utils/lotes";

function cuentas(lotes: Lote[], mes: string) {
  const cerrados = lotes.filter((l) => l.estado === "Completado" && fechaDeCierre(l).startsWith(mes));
  const sumar = (valor: (l: Lote) => number, lista = cerrados) => lista.reduce((suma, l) => suma + valor(l), 0);
  return {
    lotes: cerrados.length,
    prendas: sumar((l) => num(l.totalPrendas)),
    segundas: sumar((l) => entregasDe(l).segundas),
    facturado: sumar((l) => num(l.totalLote)),
    recibido: sumar(
      (l) => pagosDe(l).lista.filter((p) => p.fecha.startsWith(mes)).reduce((suma, p) => suma + num(p.valor), 0),
      lotes
    ),
    debe: sumar(porCobrar, lotes),
  };
}

export default function Resumen() {
  const styles = useStyles();
  const esteMes = hoy().slice(0, 7);
  const [mes, setMes] = useState(esteMes);
  const { data, loading, error } = useFetchCollection("lotes");
  const [servicio, setServicio] = useState<FiltroServicio>("Todos");
  const lotes = (data as Lote[]).filter((l) => esDelServicio(l, servicio));

  if (loading || error) {
    return (
      <Layout title="Resumen" subtitle="Por mes y por cliente">
        {error ? <EmptyState text={ERROR_CARGA} /> : <EmptyState loading text="Cargando resumen..." />}
      </Layout>
    );
  }

  const total = cuentas(lotes, mes);
  const clientes = [...new Set(lotes.map((l) => l.cliente || "Sin cliente"))]
    .map((nombre) => ({ id: nombre, ...cuentas(lotes.filter((l) => (l.cliente || "Sin cliente") === nombre), mes) }))
    .filter((c) => c.lotes || c.recibido || c.debe)
    .sort((a, b) => b.facturado - a.facturado || b.debe - a.debe);
  const meses = [0, 1, 2, 3, 4, 5].map((n) => {
    const id = moverMes(mes, -n);
    return { id, ...cuentas(lotes, id) };
  });
  const antiguos = lotes.filter(sinRegistroDePagos).length;
  const plata = (valor: number) => <Text style={styles.money}>{pesos(valor)}</Text>;

  const cifrasLotes = [
    { value: total.lotes, label: "Lotes" },
    { value: total.prendas, label: "Prendas" },
    { value: total.segundas, label: "Segundas" },
  ];
  const cifrasPlata = [
    { value: pesos(total.facturado), label: "Facturado" },
    { value: pesos(total.recibido), label: "Recibido" },
  ];

  return (
    <Layout title="Resumen" subtitle="Por mes y por cliente">
      <View style={[styles.card, styles.rowBetween, { paddingVertical: 6 }]}>
        <IconButton icon="chevron-left" accessibilityLabel="Mes anterior" onPress={() => setMes(moverMes(mes, -1))} />
        <Text style={styles.cardTitle}>{nombreMes(mes)}</Text>
        <IconButton icon="chevron-right" accessibilityLabel="Mes siguiente" disabled={mes >= esteMes} onPress={() => setMes(moverMes(mes, 1))} />
      </View>

      <ServicioFiltro value={servicio} onChange={setServicio} />

      <Stats items={cifrasPlata} />
      <Stats items={cifrasLotes} />

      <View style={[styles.summary, styles.rowBetween]}>
        <View style={styles.flex}>
          <Text style={styles.strong}>Por cobrar hoy</Text>
          <Text style={styles.muted}>Saldo de todos los lotes terminados, de cualquier mes</Text>
        </View>
        <Text style={styles.moneyBig}>{pesos(total.debe)}</Text>
      </View>
      {antiguos ? (
        <Text style={styles.muted}>
          {antiguos === 1 ? "Hay 1 lote terminado" : `Hay ${antiguos} lotes terminados`} sin pagos registrados, sin contar como deuda. En Historial,
          abre cada lote para indicar si ya se pagó.
        </Text>
      ) : null}

      <Text style={styles.sectionTitle}>Por cliente</Text>
      {clientes.length === 0 ? (
        <EmptyState text={`No hay movimientos en ${nombreMes(mes).toLowerCase()}`} />
      ) : (
        <DataList
          items={clientes}
          columns={[
            { title: "Cliente", flex: 2, render: (c) => <Text style={styles.strong}>{c.id}</Text> },
            { title: "Lotes", flex: 0.7, render: (c) => c.lotes },
            { title: "Prendas", flex: 0.8, render: (c) => c.prendas },
            { title: "Segundas", flex: 0.8, render: (c) => c.segundas },
            { title: "Facturado", flex: 1.1, render: (c) => plata(c.facturado) },
            { title: "Recibido", flex: 1.1, render: (c) => plata(c.recibido) },
            { title: "Debe hoy", flex: 1.1, render: (c) => pesos(c.debe) },
          ]}
          renderCard={(c) => (
            <>
              <Text style={styles.cardTitle} numberOfLines={1}>{c.id}</Text>
              <View style={{ gap: 6 }}>
                <Dato label={`${c.lotes} ${c.lotes === 1 ? "lote" : "lotes"} · ${c.prendas} prendas · ${c.segundas} segundas`}>{""}</Dato>
                <Dato label="Facturado">{plata(c.facturado)}</Dato>
                <Dato label="Recibido">{plata(c.recibido)}</Dato>
                <Dato label="Debe hoy">{pesos(c.debe)}</Dato>
              </View>
            </>
          )}
        />
      )}

      <Text style={styles.sectionTitle}>Últimos seis meses</Text>
      <View style={[styles.card, { gap: 10 }]}>
        <View style={styles.row}>
          <Text style={[styles.muted, { flex: 1.3 }]}>Mes</Text>
          <Text style={[styles.muted, styles.flex, { textAlign: "right" }]}>Facturado</Text>
          <Text style={[styles.muted, styles.flex, { textAlign: "right" }]}>Recibido</Text>
        </View>
        {meses.map((m) => (
          <View key={m.id} style={styles.row}>
            <Text style={[styles.body, { flex: 1.3 }]}>{nombreMes(m.id)}</Text>
            <Text style={[styles.strong, styles.flex, { textAlign: "right" }]}>{pesos(m.facturado)}</Text>
            <Text style={[styles.strong, styles.flex, { textAlign: "right" }]}>{pesos(m.recibido)}</Text>
          </View>
        ))}
      </View>
    </Layout>
  );
}
