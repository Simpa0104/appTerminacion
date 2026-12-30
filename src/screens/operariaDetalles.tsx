// Cuenta de una operaria: lo que ha trabajado y lo que se le ha pagado.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, IconButton } from "react-native-paper";
import { useNavigation, useRoute } from "@react-navigation/native";
import useFetchCollection from "../hooks/useFetchCollection";
import Layout from "../components/layout";
import OperariaForm from "../components/operariaForm";
import { FORMAS } from "../components/pagosLote";
import { ListaTrabajos, tituloPorLotes, TrabajoForm } from "../components/trabajos";
import { ConfirmarEliminar, Dato, DateField, EmptyState, ERROR_CARGA, Field, FormDialog, pesos, SelectField } from "../components/ui";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { Lote } from "../types/lote";
import { Operaria, PagoOperaria, Trabajo } from "../types/operaria";
import { agregarPagoOperaria, eliminarOperaria, eliminarPagoOperaria } from "../services/operariasService";
import { hoy } from "../utils/fechas";
import { escribirPesos, leerPesos, limpiarPesos } from "../utils/lotes";
import { cuentaDe } from "../utils/operarias";

function PagoForm({ operariaId, saldo, onClose }: { operariaId: string; saldo: number; onClose: () => void }) {
  const styles = useStyles();
  const [form, setForm] = useState({ fecha: hoy(), valor: saldo > 0 ? escribirPesos(saldo) : "", forma: "Efectivo", nota: "" });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const cambiar = (cambios: Partial<typeof form>) => setForm((f) => ({ ...f, ...cambios }));
  const valor = leerPesos(form.valor);
  const adelanto = valor - Math.max(0, saldo);

  const guardar = async () => {
    if (guardando) return;
    if (!valor) return setError("Escribe cuánto se le pagó.");
    setGuardando(true);
    try {
      await agregarPagoOperaria({ operariaId, fecha: form.fecha, valor, forma: form.forma, nota: form.nota.trim() });
      onClose();
    } catch (err) {
      console.error("Error guardando el pago:", err);
      setError("No se pudo guardar el pago. Revisa tu conexión.");
      setGuardando(false);
    }
  };

  return (
    <FormDialog visible title="Registrar pago o adelanto" onClose={onClose} onSave={guardar} guardando={guardando}>
      <Text style={styles.muted}>
        {saldo > 0 ? `Se le deben ${pesos(saldo)}.` : saldo < 0 ? `Ya tiene ${pesos(-saldo)} adelantados.` : "Está al día."} Si pagas de más, queda como adelanto y se descuenta de sus próximos trabajos.
      </Text>
      <View style={styles.fields}>
        <DateField label="Fecha del pago" value={form.fecha} onChange={(fecha) => cambiar({ fecha })} />
        <Field half label="Valor (COP)" keyboardType="numeric" placeholder="0" value={form.valor} onChangeText={(t) => cambiar({ valor: limpiarPesos(t) })} />
        <SelectField half label="Forma de pago" data={FORMAS} value={form.forma} onSelect={(forma) => cambiar({ forma })} placeholder="Seleccione" />
        <Field label="Nota (opcional)" placeholder="Ej: quincena, adelanto para transporte..." value={form.nota} onChangeText={(nota) => cambiar({ nota })} />
      </View>
      {adelanto > 0 ? <Text style={styles.strong}>{pesos(adelanto)} quedan como adelanto.</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </FormDialog>
  );
}

const PASO = 20;

export default function OperariaDetalles() {
  const styles = useStyles();
  const navigation = useNavigation();
  const id: string = (useRoute().params as any)?.id;
  const [ventana, setVentana] = useState<null | "trabajo" | "pago" | "editar" | "eliminar">(null);
  const [pagoAQuitar, setPagoAQuitar] = useState<PagoOperaria | null>(null);
  const [cuantos, setCuantos] = useState(PASO);
  const operarias = useFetchCollection("operarias");
  const lotes = useFetchCollection("lotes");
  const trabajosDe = useFetchCollection("trabajos", { campo: "operariaId", tipo: "igual", valor: id });
  const pagosDe = useFetchCollection("pagosOperarias", { campo: "operariaId", tipo: "igual", valor: id });
  const fuentes = [operarias, lotes, trabajosDe, pagosDe];
  const operaria = (operarias.data as Operaria[]).find((o) => o.id === id);
  const volver = () => navigation.goBack();
  const cerrar = () => setVentana(null);

  if (fuentes.some((f) => f.error || f.loading) || !operaria) {
    const error = fuentes.some((f) => f.error);
    const loading = !error && fuentes.some((f) => f.loading);
    return (
      <Layout title="Operaria" onBack={volver}>
        <EmptyState loading={loading} text={error ? ERROR_CARGA : loading ? "Cargando cuenta..." : "Esta operaria ya no existe"} />
      </Layout>
    );
  }

  const trabajos = trabajosDe.data as unknown as Trabajo[];
  const pagos = (pagosDe.data as unknown as PagoOperaria[]).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const { ganado, pagado, saldo } = cuentaDe(id, trabajos, pagos);

  const eliminar = async () => {
    try {
      await eliminarOperaria(id);
      volver();
    } catch (err) {
      console.error("Error eliminando la operaria:", err);
      alert("No se pudo eliminar la operaria.");
    }
  };

  const quitarPago = async () => {
    if (!pagoAQuitar) return;
    try {
      await eliminarPagoOperaria(pagoAQuitar.id);
      setPagoAQuitar(null);
    } catch (err) {
      console.error("Error eliminando el pago:", err);
      alert("No se pudo eliminar el pago.");
    }
  };

  return (
    <Layout title={operaria.nombre} subtitle={operaria.retirada ? "Retirada" : operaria.celular || "Operaria"} onBack={volver}>
      <View style={styles.columns}>
        <View style={styles.columnMain}>
          <View style={[styles.card, { gap: 14 }]}>
            <Text style={styles.sectionTitle}>Cuenta</Text>
            <Dato label="Ha ganado">{pesos(ganado)}</Dato>
            <Dato label="Se le ha pagado">{pesos(pagado)}</Dato>
            <View style={styles.divider} />
            <View style={styles.rowBetween}>
              <Text style={styles.strong}>{saldo < 0 ? "Adelantado" : "Se le debe"}</Text>
              <Text style={[styles.moneyBig, saldo > 0 && { color: colors.error }]}>{pesos(Math.abs(saldo))}</Text>
            </View>
            <Button mode="contained" icon="cash-plus" style={{ borderRadius: 12 }} onPress={() => setVentana("pago")}>
              Registrar pago o adelanto
            </Button>
          </View>

          <View style={[styles.card, { gap: 14 }]}>
            <Text style={styles.sectionTitle}>Trabajos</Text>
            {trabajos.length ? null : <Text style={styles.muted}>Todavía no tiene trabajos anotados.</Text>}
            <ListaTrabajos trabajos={trabajos} titulo={tituloPorLotes(lotes.data as Lote[])} valor={(t) => t.valor} />
            {operaria.retirada ? null : (
              <Button mode="outlined" icon="plus" style={{ borderRadius: 12 }} onPress={() => setVentana("trabajo")}>
                Registrar trabajo
              </Button>
            )}
          </View>
        </View>

        <View style={styles.columnSide}>
          <View style={[styles.card, { gap: 14 }]}>
            <Text style={styles.sectionTitle}>Pagos y adelantos</Text>
            {pagos.length ? null : <Text style={styles.muted}>Todavía no tiene pagos.</Text>}
            {pagos.slice(0, cuantos).map((p) => (
              <View key={p.id} style={{ gap: 8 }}>
                <View style={styles.divider} />
                <View style={styles.rowBetween}>
                  <View style={styles.flex}>
                    <Text style={styles.strong}>{pesos(p.valor)}</Text>
                    <Text style={styles.muted}>{p.fecha} · {p.forma}</Text>
                    {p.nota ? <Text style={styles.body}>{p.nota}</Text> : null}
                  </View>
                  <IconButton icon="trash-can-outline" size={20} iconColor={colors.error} style={{ margin: 0 }} accessibilityLabel="Eliminar pago" onPress={() => setPagoAQuitar(p)} />
                </View>
              </View>
            ))}
            {pagos.length > cuantos ? <Button onPress={() => setCuantos(cuantos + PASO)}>Ver más ({pagos.length - cuantos})</Button> : null}
          </View>

          <View style={[styles.card, { gap: 14 }]}>
            <Text style={styles.sectionTitle}>Datos</Text>
            <Dato label="Celular">{operaria.celular || "Sin celular"}</Dato>
            <Dato label="Valor de la hora">{operaria.valorHora ? pesos(operaria.valorHora) : "Sin definir"}</Dato>
            {operaria.nota ? <Text style={styles.body}>{operaria.nota}</Text> : null}
            <Button mode="outlined" icon="pencil-outline" style={{ borderRadius: 12 }} onPress={() => setVentana("editar")}>
              Editar datos
            </Button>
            {/* Con cuentas anotadas se marca como retirada, para no perder a quién se le pagó. */}
            {trabajos.length || pagos.length ? null : (
              <Button textColor={colors.error} onPress={() => setVentana("eliminar")}>Eliminar operaria</Button>
            )}
          </View>
        </View>
      </View>

      {ventana === "trabajo" ? <TrabajoForm operariaId={id} onClose={cerrar} /> : null}
      {ventana === "pago" ? <PagoForm operariaId={id} saldo={saldo} onClose={cerrar} /> : null}
      {ventana === "editar" ? <OperariaForm operaria={operaria} onClose={cerrar} /> : null}
      <ConfirmarEliminar visible={ventana === "eliminar"} texto={`¿Eliminar a ${operaria.nombre}?`} onCancel={cerrar} onConfirm={eliminar} />
      <ConfirmarEliminar
        visible={!!pagoAQuitar}
        texto={`¿Eliminar el pago de ${pesos(pagoAQuitar?.valor)} del ${pagoAQuitar?.fecha}?`}
        onCancel={() => setPagoAQuitar(null)}
        onConfirm={quitarPago}
      />
    </Layout>
  );
}
