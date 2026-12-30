// Lo que le cuesta el lote al negocio: insumos, operarias y ganancia real. No sale en la factura.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button, IconButton } from "react-native-paper";
import useFetchCollection from "../hooks/useFetchCollection";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { Insumo, Lote } from "../types/lote";
import { Operaria, Trabajo } from "../types/operaria";
import { agregarInsumo, quitarInsumo } from "../services/lotesService";
import { hoy } from "../utils/fechas";
import { leerCantidad, leerPesos, limpiarCantidad, limpiarPesos, num } from "../utils/lotes";
import { costosDe, valorEnLote } from "../utils/operarias";
import { ListaTrabajos, TrabajoForm } from "./trabajos";
import { ConfirmarEliminar, Dato, DateField, Field, FormDialog, pesos } from "./ui";

const insumoNuevo = () => ({ fecha: hoy(), nombre: "", cantidad: "1", valorUnitario: "" });

function InsumosLote({ lote, total }: { lote: Lote; total: number }) {
  const styles = useStyles();
  const [form, setForm] = useState<ReturnType<typeof insumoNuevo> | null>(null);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [aQuitar, setAQuitar] = useState<Insumo | null>(null);
  const cambiar = (campo: string, valor: string) => setForm((f) => f && { ...f, [campo]: valor });
  const valorDe = (f: { cantidad: string; valorUnitario: string }) => Math.round(leerCantidad(f.cantidad) * leerPesos(f.valorUnitario));

  const guardar = async () => {
    if (!form || guardando) return;
    if (!form.nombre.trim()) return setError("Escribe qué insumo es.");
    if (!leerCantidad(form.cantidad)) return setError("Escribe la cantidad.");
    if (!valorDe(form)) return setError("Escribe cuánto costó.");
    setGuardando(true);
    try {
      await agregarInsumo(lote.id, {
        fecha: form.fecha,
        nombre: form.nombre.trim(),
        cantidad: leerCantidad(form.cantidad),
        valorUnitario: leerPesos(form.valorUnitario),
        valor: valorDe(form),
      });
      setForm(null);
    } catch (err) {
      console.error("Error guardando el insumo:", err);
      setError("No se pudo guardar el insumo. Revisa tu conexión.");
    } finally {
      setGuardando(false);
    }
  };

  const quitar = async () => {
    if (!aQuitar) return;
    try {
      await quitarInsumo(lote.id, aQuitar);
      setAQuitar(null);
    } catch (err) {
      console.error("Error eliminando el insumo:", err);
      alert("No se pudo eliminar el insumo.");
    }
  };

  return (
    <View style={[styles.card, { gap: 14 }]}>
      <Text style={styles.sectionTitle}>Insumos</Text>
      {lote.insumos ? <Text style={styles.body}>{lote.insumos}</Text> : null}
      <Dato label="Total en insumos">{pesos(total)}</Dato>
      {[...(lote.insumosComprados || [])].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((i) => (
        <View key={i.id} style={{ gap: 8 }}>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Text style={styles.strong}>{i.nombre}</Text>
              <Text style={styles.muted}>
                {i.fecha}
                {i.cantidad !== 1 ? ` · ${String(i.cantidad).replace(".", ",")} a ${pesos(i.valorUnitario)}` : ""}
              </Text>
            </View>
            <Text style={styles.strong}>{pesos(i.valor)}</Text>
            <IconButton icon="trash-can-outline" size={20} iconColor={colors.error} style={{ margin: 0 }} accessibilityLabel={`Eliminar insumo ${i.nombre}`} onPress={() => setAQuitar(i)} />
          </View>
        </View>
      ))}
      <Button
        mode="outlined"
        icon="plus"
        style={{ borderRadius: 12 }}
        onPress={() => {
          setError("");
          setForm(insumoNuevo());
        }}
      >
        Registrar insumo
      </Button>

      <FormDialog visible={!!form} title="Registrar insumo" onClose={() => setForm(null)} onSave={guardar} guardando={guardando}>
        {form && (
          <>
            <Text style={styles.muted}>Anota solo lo que pagó el negocio. Lo que trae el cliente no es un costo.</Text>
            <View style={styles.fields}>
              <Field label="Insumo" placeholder="Ej: hilo, botones, marquillas..." value={form.nombre} onChangeText={(t) => cambiar("nombre", t)} />
              <Field half label="Cantidad" keyboardType="numeric" placeholder="1" value={form.cantidad} onChangeText={(t) => cambiar("cantidad", limpiarCantidad(t))} />
              <Field half label="Valor de cada uno (COP)" keyboardType="numeric" placeholder="0" value={form.valorUnitario} onChangeText={(t) => cambiar("valorUnitario", limpiarPesos(t))} />
              <DateField label="Fecha" value={form.fecha} onChange={(f) => cambiar("fecha", f)} />
            </View>
            <View style={[styles.summary, styles.rowBetween]}>
              <Text style={styles.strong}>Total</Text>
              <Text style={styles.moneyBig}>{pesos(valorDe(form))}</Text>
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </>
        )}
      </FormDialog>

      <ConfirmarEliminar
        visible={!!aQuitar}
        texto={`¿Eliminar ${aQuitar?.nombre} por ${pesos(aQuitar?.valor)}?`}
        onCancel={() => setAQuitar(null)}
        onConfirm={quitar}
      />
    </View>
  );
}

export default function CostosLote({ lote }: { lote: Lote }) {
  const styles = useStyles();
  const [registrando, setRegistrando] = useState(false);
  const { data, loading, error } = useFetchCollection("trabajos", { campo: "loteIds", tipo: "contiene", valor: lote.id });
  const operarias = useFetchCollection("operarias");
  const trabajos = data as unknown as Trabajo[];
  const costos = costosDe(lote, trabajos);
  const fallo = error || operarias.error;
  const cargando = loading || operarias.loading;
  const nombre = (t: Trabajo) => (operarias.data as Operaria[]).find((o) => o.id === t.operariaId)?.nombre ?? "Operaria eliminada";
  const porcentaje = num(lote.totalLote) ? Math.round((costos.ganancia / num(lote.totalLote)) * 100) : 0;

  return (
    <>
      <InsumosLote lote={lote} total={costos.insumos} />

      <View style={[styles.card, { gap: 14 }]}>
        <Text style={styles.sectionTitle}>Trabajo de operarias</Text>
        {fallo ? (
          <Text style={styles.muted}>No se pudo cargar el trabajo de las operarias. Revisa tu conexión y que tu cuenta tenga permiso.</Text>
        ) : cargando ? (
          <Text style={styles.muted}>Cargando...</Text>
        ) : (
          <>
            <Dato label="Total en operarias">{pesos(costos.operarias)}</Dato>
            <ListaTrabajos trabajos={trabajos} titulo={nombre} valor={(t) => valorEnLote(t, lote.id)} />
            <Button mode="outlined" icon="plus" style={{ borderRadius: 12 }} onPress={() => setRegistrando(true)}>
              Registrar trabajo
            </Button>
          </>
        )}
      </View>

      {fallo || cargando ? null : (
        <View style={[styles.card, { gap: 14 }]}>
          <Text style={styles.sectionTitle}>Ganancia real</Text>
          <Dato label="Total del lote">{pesos(lote.totalLote)}</Dato>
          <Dato label="Insumos">{`-${pesos(costos.insumos)}`}</Dato>
          <Dato label="Operarias">{`-${pesos(costos.operarias)}`}</Dato>
          <View style={styles.divider} />
          {costos.total ? (
            <View style={styles.rowBetween}>
              <View style={styles.flex}>
                <Text style={styles.strong}>{costos.ganancia < 0 ? "Pérdida" : "Queda para el negocio"}</Text>
                <Text style={styles.muted}>{Math.abs(porcentaje)}% del total</Text>
              </View>
              <Text style={[styles.moneyBig, costos.ganancia < 0 && { color: colors.error }]}>{pesos(Math.abs(costos.ganancia))}</Text>
            </View>
          ) : (
            <Text style={styles.muted}>Anota los insumos y el trabajo de las operarias para saber cuánto queda.</Text>
          )}
          <Text style={styles.muted}>Esto no sale en la factura del cliente.</Text>
        </View>
      )}
      {registrando ? <TrabajoForm loteId={lote.id} onClose={() => setRegistrando(false)} /> : null}
    </>
  );
}
