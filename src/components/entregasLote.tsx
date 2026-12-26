// Entregas del lote: cuántas prendas salieron buenas y cuántas de segunda.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, IconButton } from "react-native-paper";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { Entrega, Lote } from "../types/lote";
import { agregarEntrega, quitarEntrega } from "../services/lotesService";
import { hoy } from "../utils/fechas";
import { entregasDe, num } from "../utils/lotes";
import { ConfirmarEliminar, Dato, DateField, Field, FormDialog } from "./ui";

export default function EntregasLote({ lote }: { lote: Lote }) {
  const styles = useStyles();
  const [form, setForm] = useState<{ fecha: string; buenas: string; segundas: string; nota: string } | null>(null);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [aQuitar, setAQuitar] = useState<Entrega | null>(null);
  const { lista, segundas, entregadas, faltan } = entregasDe(lote);

  const abrir = () => {
    setError("");
    setForm({ fecha: hoy(), buenas: String(faltan || ""), segundas: "", nota: "" });
  };
  const cambiar = (campo: string, valor: string) => setForm((f) => f && { ...f, [campo]: valor });

  const guardar = async () => {
    if (!form || guardando) return;
    const entrega = { fecha: form.fecha, buenas: num(form.buenas), segundas: num(form.segundas), nota: form.nota.trim() };
    const cantidad = entrega.buenas + entrega.segundas;
    if (!cantidad) return setError("Escribe cuántas prendas se entregan.");
    if (cantidad > faltan) return setError(`Son ${cantidad} prendas y al lote le faltan ${faltan} por entregar.`);
    setGuardando(true);
    try {
      await agregarEntrega(lote.id, entrega);
      setForm(null);
    } catch (err) {
      console.error("Error guardando la entrega:", err);
      setError("No se pudo guardar la entrega. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  };

  const quitar = async () => {
    if (!aQuitar) return;
    try {
      await quitarEntrega(lote.id, aQuitar);
      setAQuitar(null);
    } catch (err) {
      console.error("Error eliminando la entrega:", err);
      alert("No se pudo eliminar la entrega.");
    }
  };

  return (
    <View style={[styles.card, { gap: 14 }]}>
      <Text style={styles.sectionTitle}>Entregas</Text>
      <Dato label="Entregadas">{`${entregadas} de ${num(lote.totalPrendas)}`}</Dato>
      <Dato label="Segundas (con problemas)">{segundas}</Dato>
      <Dato label="Faltan por entregar">{faltan}</Dato>
      {[...lista].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((e) => (
        <View key={e.id} style={{ gap: 8 }}>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Text style={styles.strong}>
                {e.buenas} buenas{e.segundas ? ` · ${e.segundas} segundas` : ""}
              </Text>
              <Text style={styles.muted}>{e.fecha}</Text>
              {e.nota ? <Text style={styles.body}>{e.nota}</Text> : null}
            </View>
            <IconButton icon="trash-can-outline" size={20} iconColor={colors.error} style={{ margin: 0 }} accessibilityLabel="Eliminar entrega" onPress={() => setAQuitar(e)} />
          </View>
        </View>
      ))}
      {faltan ? (
        <Button mode="outlined" icon="truck-delivery-outline" style={{ borderRadius: 12 }} onPress={abrir}>
          Registrar entrega
        </Button>
      ) : null}

      <FormDialog visible={!!form} title="Registrar entrega" onClose={() => setForm(null)} onSave={guardar} guardando={guardando}>
        {form && (
          <>
            <Text style={styles.muted}>Faltan {faltan} prendas por entregar.</Text>
            <View style={styles.fields}>
              <DateField label="Fecha de la entrega" value={form.fecha} onChange={(f) => cambiar("fecha", f)} />
              <Field half label="Prendas buenas" keyboardType="numeric" placeholder="0" value={form.buenas} onChangeText={(t) => cambiar("buenas", t.replace(/\D/g, ""))} />
              <Field half label="Segundas (con problemas)" keyboardType="numeric" placeholder="0" value={form.segundas} onChangeText={(t) => cambiar("segundas", t.replace(/\D/g, ""))} />
              <Field label="Nota (opcional)" multiline placeholder="Ej: 3 con mancha, 2 con la costura abierta" value={form.nota} onChangeText={(t) => cambiar("nota", t)} />
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </>
        )}
      </FormDialog>

      <ConfirmarEliminar
        visible={!!aQuitar}
        texto={`¿Eliminar la entrega del ${aQuitar?.fecha}?`}
        onCancel={() => setAQuitar(null)}
        onConfirm={quitar}
      />
    </View>
  );
}
