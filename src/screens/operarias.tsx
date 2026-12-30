// Operarias y lo que se le debe a cada una.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import useFetchCollection from "../hooks/useFetchCollection";
import Layout from "../components/layout";
import OperariaForm from "../components/operariaForm";
import { TrabajoForm } from "../components/trabajos";
import { DataList, EmptyState, ERROR_CARGA, pesos, SearchBar, Stats } from "../components/ui";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { Operaria, PagoOperaria, Trabajo } from "../types/operaria";
import { cuentaDe } from "../utils/operarias";

type Fila = Operaria & ReturnType<typeof cuentaDe>;

export default function Operarias() {
  const styles = useStyles();
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState("");
  const [ventana, setVentana] = useState<null | "operaria" | "trabajo">(null);
  const operarias = useFetchCollection("operarias");
  const trabajos = useFetchCollection("trabajos");
  const pagos = useFetchCollection("pagosOperarias");
  const fuentes = [operarias, trabajos, pagos];
  const error = fuentes.some((f) => f.error);
  const loading = fuentes.some((f) => f.loading);

  const filas: Fila[] = (operarias.data as Operaria[])
    .map((o) => ({ ...o, ...cuentaDe(o.id, trabajos.data as unknown as Trabajo[], pagos.data as unknown as PagoOperaria[]) }))
    .sort((a, b) => Number(!!a.retirada) - Number(!!b.retirada) || a.nombre.localeCompare(b.nombre, "es"));
  const term = search.trim().toLowerCase();
  const visibles = filas.filter((o) => [o.nombre, o.celular].some((dato) => String(dato || "").toLowerCase().includes(term)));

  const saldo = (o: Fila) =>
    o.saldo > 0 ? (
      <Text style={[styles.strong, { color: colors.error }]}>Se le debe {pesos(o.saldo)}</Text>
    ) : (
      <Text style={styles.muted}>{o.saldo < 0 ? `Adelantado ${pesos(-o.saldo)}` : "Al día"}</Text>
    );
  const ver = (o: Fila) => (
    <Button compact style={{ alignSelf: "flex-start" }} accessibilityLabel={`Ver cuenta de ${o.nombre}`} onPress={() => navigation.navigate("OperariaDetalles", { id: o.id })}>
      Ver cuenta
    </Button>
  );
  const nombre = (o: Fila) => (o.retirada ? `${o.nombre} (retirada)` : o.nombre);

  return (
    <Layout title="Operarias" subtitle="Trabajos y pagos">
      <View style={styles.toolbar}>
        <View style={styles.actions}>
          <Button mode="contained" icon="plus" style={styles.actionMain} onPress={() => setVentana("trabajo")}>
            Registrar trabajo
          </Button>
          <Button mode="outlined" icon="account-plus-outline" style={styles.actionSecondary} onPress={() => setVentana("operaria")}>
            Operaria
          </Button>
        </View>
        <SearchBar placeholder="Buscar operaria" value={search} onChangeText={setSearch} />
      </View>

      {error ? (
        <EmptyState text={ERROR_CARGA} />
      ) : loading ? (
        <EmptyState loading text="Cargando operarias..." />
      ) : (
        <>
          <Stats
            items={[
              { value: filas.filter((o) => !o.retirada).length, label: "Operarias" },
              { value: pesos(filas.reduce((suma, o) => suma + Math.max(0, o.saldo), 0)), label: "Por pagar" },
            ]}
          />
          <Text style={styles.sectionTitle}>Cuentas</Text>
          {visibles.length === 0 ? (
            <EmptyState text={search ? "No se encontraron operarias" : "No hay operarias registradas"} />
          ) : (
            <DataList<Fila>
              items={visibles}
              columns={[
                { title: "Operaria", flex: 1.6, render: (o) => <Text style={styles.strong}>{nombre(o)}</Text> },
                { title: "Celular", flex: 1, render: (o) => o.celular || "" },
                { title: "Ha ganado", flex: 1, render: (o) => pesos(o.ganado) },
                { title: "Se le ha pagado", flex: 1, render: (o) => pesos(o.pagado) },
                { title: "Saldo", flex: 1.4, render: saldo },
                { title: "Acciones", flex: 0.9, render: ver },
              ]}
              renderCard={(o) => (
                <>
                  <View style={{ gap: 2 }}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{nombre(o)}</Text>
                    {o.celular ? <Text style={styles.muted}>{o.celular}</Text> : null}
                    <Text style={styles.muted}>Ganado {pesos(o.ganado)} · Pagado {pesos(o.pagado)}</Text>
                  </View>
                  <View style={styles.divider} />
                  <View style={styles.rowBetween}>
                    <View style={styles.flex}>{saldo(o)}</View>
                    {ver(o)}
                  </View>
                </>
              )}
            />
          )}
        </>
      )}

      {ventana === "operaria" ? <OperariaForm onClose={() => setVentana(null)} /> : null}
      {ventana === "trabajo" ? <TrabajoForm onClose={() => setVentana(null)} /> : null}
    </Layout>
  );
}
