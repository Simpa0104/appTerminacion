// Pagos del lote: abonos y saldo.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, IconButton } from "react-native-paper";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { Lote, Pago } from "../types/lote";
import { agregarPago, empezarPagos, quitarPago } from "../services/lotesService";
import { hoy } from "../utils/fechas";
import { escribirPesos, leerPesos, limpiarPesos, num, pagosDe, sinRegistroDePagos } from "../utils/lotes";
import { ConfirmarEliminar, Dato, DateField, Field, FormDialog, pesos, SelectField } from "./ui";

export const FORMAS = ["Efectivo", "Transferencia", "Nequi", "Daviplata", "Otro"];

export default function PagosLote({ lote }: { lote: Lote }) {
  const styles = useStyles();
  const [form, setForm] = useState<{ fecha: string; valor: string; forma: string; nota: string } | null>(null);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [aQuitar, setAQuitar] = useState<Pago | null>(null);
  const { lista, abonado, saldo } = pagosDe(lote);
  const antiguo = sinRegistroDePagos(lote);

  const abrir = () => {
    setError("");
    setForm({ fecha: hoy(), valor: escribirPesos(saldo), forma: "Efectivo", nota: "" });
  };
  const cambiar = (campo: string, valor: string) => setForm((f) => f && { ...f, [campo]: valor });

  const guardar = async () => {
    if (!form || guardando) return;
    const pago = { fecha: form.fecha, valor: leerPesos(form.valor), forma: form.forma, nota: form.nota.trim() };
    if (!pago.valor) return setError("Escribe cuánto pagó el cliente.");
    if (pago.valor > saldo) return setError(`El pago es mayor que el saldo de ${pesos(saldo)}.`);
    setGuardando(true);
    try {
      await agregarPago(lote.id, pago);
      setForm(null);
    } catch (err) {
      console.error("Error guardando el pago:", err);
      setError("No se pudo guardar el pago. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  };

  const quitar = async () => {
    if (!aQuitar) return;
    try {
      await quitarPago(lote.id, aQuitar);
      setAQuitar(null);
    } catch (err) {
      console.error("Error eliminando el pago:", err);
      alert("No se pudo eliminar el pago.");
    }
  };

  const quedoDebiendo = async () => {
    try {
      await empezarPagos(lote.id);
    } catch (err) {
      console.error("Error iniciando los pagos:", err);
      alert("No se pudo guardar. Revisa tu conexión.");
    }
  };

  return (
    <View style={[styles.card, { gap: 14 }]}>
      <Text style={styles.sectionTitle}>Pagos</Text>
      {antiguo ? (
        <Text style={styles.muted}>Este lote se terminó antes de llevar los pagos en la app. Indica si ya lo pagaron o si quedó debiendo.</Text>
      ) : (
        <>
          <Dato label="Total del lote">{pesos(lote.totalLote)}</Dato>
          <Dato label="Abonado">{pesos(abonado)}</Dato>
          <Dato label={saldo < 0 ? "Saldo a favor del cliente" : "Saldo"} fuerte>
            <Text style={[styles.money, saldo > 0 && { color: colors.error }]}>{num(lote.totalLote) && !saldo ? "Pagado" : pesos(Math.abs(saldo))}</Text>
          </Dato>
        </>
      )}
      {[...lista].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((p) => (
        <View key={p.id} style={{ gap: 8 }}>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Text style={styles.strong}>{pesos(p.valor)}</Text>
              <Text style={styles.muted}>{p.fecha} · {p.forma}</Text>
              {p.nota ? <Text style={styles.body}>{p.nota}</Text> : null}
            </View>
            <IconButton icon="trash-can-outline" size={20} iconColor={colors.error} style={{ margin: 0 }} accessibilityLabel="Eliminar pago" onPress={() => setAQuitar(p)} />
          </View>
        </View>
      ))}
      {saldo > 0 ? (
        <Button mode="outlined" icon="cash-plus" style={{ borderRadius: 12 }} onPress={abrir}>
          Registrar pago
        </Button>
      ) : null}
      {antiguo ? <Button onPress={quedoDebiendo}>Quedó debiendo</Button> : null}

      <FormDialog visible={!!form} title="Registrar pago" onClose={() => setForm(null)} onSave={guardar} guardando={guardando}>
        {form && (
          <>
            <Text style={styles.muted}>Saldo del lote: {pesos(saldo)}. Si es un abono, escribe solo lo que pagó.</Text>
            <View style={styles.fields}>
              <DateField label="Fecha del pago" value={form.fecha} onChange={(f) => cambiar("fecha", f)} />
              <Field half label="Valor (COP)" keyboardType="numeric" placeholder="0" value={form.valor} onChangeText={(t) => cambiar("valor", limpiarPesos(t))} />
              <SelectField half label="Forma de pago" data={FORMAS} value={form.forma} onSelect={(f) => cambiar("forma", f)} placeholder="Seleccione" />
              <Field label="Nota (opcional)" placeholder="Ej: abono de la primera entrega" value={form.nota} onChangeText={(t) => cambiar("nota", t)} />
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </>
        )}
      </FormDialog>

      <ConfirmarEliminar
        visible={!!aQuitar}
        texto={`¿Eliminar el pago de ${pesos(aQuitar?.valor)} del ${aQuitar?.fecha}?`}
        onCancel={() => setAQuitar(null)}
        onConfirm={quitar}
      />
    </View>
  );
}
