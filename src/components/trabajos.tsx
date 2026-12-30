// Trabajo de las operarias: formulario y lista.
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Button } from "react-native-paper";
import useFetchCollection from "../hooks/useFetchCollection";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { Lote } from "../types/lote";
import { Operaria, TipoTrabajo, Trabajo } from "../types/operaria";
import { eliminarTrabajo, guardarTrabajo } from "../services/operariasService";
import { hoy } from "../utils/fechas";
import { escribirPesos, leerCantidad, leerPesos, limpiarCantidad, limpiarPesos, num } from "../utils/lotes";
import { nombreLote, opcionesDeLotes } from "../utils/operarias";
import { mismoProceso } from "../utils/servicios";
import { Acciones, ConfirmarEliminar, DateField, EmptyState, ERROR_CARGA, Field, FormDialog, pesos, SelectField } from "./ui";
import { Selector } from "./servicios";

const TIPOS: readonly TipoTrabajo[] = ["Por operación", "Por horas", "Otro"];

type FormProps = {
  onClose: () => void;
  /** Para editar uno ya anotado. */
  trabajo?: Trabajo;
  operariaId?: string;
  loteId?: string;
};

export function TrabajoForm({ onClose, trabajo, operariaId, loteId }: FormProps) {
  const styles = useStyles();
  const [form, setForm] = useState({
    tipo: trabajo?.tipo ?? ("Por operación" as TipoTrabajo),
    operariaId: trabajo?.operariaId ?? operariaId ?? "",
    fecha: trabajo?.fecha ?? hoy(),
    loteIds: trabajo?.loteIds ?? (loteId ? [loteId] : []),
    proceso: trabajo?.proceso ?? "",
    cantidad: trabajo ? escribirPesos(trabajo.cantidad) : "",
    valorUnitario: trabajo ? escribirPesos(trabajo.valorUnitario) : "",
    nota: trabajo?.nota ?? "",
  });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const operarias = useFetchCollection("operarias");
  const lotes = useFetchCollection("lotes");
  const porOperacion = form.tipo === "Por operación";
  const porHoras = form.tipo === "Por horas";
  const { data: delLote } = useFetchCollection("trabajos", { campo: "loteIds", tipo: "contiene", valor: porOperacion ? form.loteIds[0] : undefined });
  const { data: deOperaria } = useFetchCollection("trabajos", { campo: "operariaId", tipo: "igual", valor: form.operariaId || undefined });

  const cambiar = (cambios: Partial<typeof form>) => {
    setError("");
    setForm((f) => ({ ...f, ...cambios }));
  };

  const titulo = trabajo ? "Editar trabajo" : "Registrar trabajo";
  if (operarias.error || lotes.error || operarias.loading || lotes.loading) {
    const fallo = operarias.error || lotes.error;
    return (
      <FormDialog visible title={titulo} onClose={onClose}>
        <EmptyState loading={!fallo} text={fallo ? ERROR_CARGA : "Cargando datos..."} />
      </FormDialog>
    );
  }

  const elegibles = (operarias.data as Operaria[])
    .filter((o) => !o.retirada || o.id === form.operariaId)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const operaria = elegibles.find((o) => o.id === form.operariaId);
  const opciones = opcionesDeLotes(lotes.data as Lote[]);
  const lote = porOperacion ? (lotes.data as Lote[]).find((l) => l.id === form.loteIds[0]) : undefined;
  const procesos = [...new Set((lote?.procesosPrenda || []).map((p) => p.nombre))];

  const cantidad = form.tipo === "Otro" ? 1 : leerCantidad(form.cantidad);
  const valorUnitario = leerPesos(form.valorUnitario);
  const valor = Math.round(cantidad * valorUnitario);

  /** Lo último que se le pagó por esa operación a ella o, si no, a otra en este lote. */
  const ultimoValor = (proceso: string) => {
    const buscar = (lista: any[]) =>
      (lista as Trabajo[])
        .filter((t) => t.tipo === "Por operación" && mismoProceso(t.proceso, proceso))
        .sort((a, b) => b.fecha.localeCompare(a.fecha))[0]?.valorUnitario;
    return buscar(deOperaria) ?? buscar(delLote);
  };
  const elegirProceso = (proceso: string) =>
    cambiar({ proceso, valorUnitario: form.valorUnitario || escribirPesos(num(ultimoValor(proceso))) });

  const hechas =
    lote && form.proceso.trim()
      ? (delLote as unknown as Trabajo[])
          .filter((t) => t.id !== trabajo?.id && t.tipo === "Por operación" && mismoProceso(t.proceso, form.proceso))
          .reduce((suma, t) => suma + num(t.cantidad), 0)
      : 0;
  const sePasa = lote && num(lote.totalPrendas) > 0 && cantidad > 0 && hechas + cantidad > num(lote.totalPrendas);

  const cambiarTipo = (tipo: TipoTrabajo) => {
    if (tipo === form.tipo) return;
    cambiar({
      tipo,
      cantidad: "",
      proceso: "",
      valorUnitario: tipo === "Por horas" ? escribirPesos(num(operaria?.valorHora)) : "",
      // Una operación se cuenta en prendas de un solo lote.
      loteIds: tipo === "Por operación" ? form.loteIds.slice(0, 1) : form.loteIds,
    });
  };

  const guardar = async () => {
    if (guardando) return;
    if (!form.operariaId) return setError("Elige la operaria.");
    if (porOperacion && !form.proceso.trim()) return setError("Escribe qué operación hizo.");
    if (form.tipo === "Otro" && !form.proceso.trim()) return setError("Escribe qué se acordó, por ejemplo: día completo.");
    if (!cantidad) return setError(porHoras ? "Escribe cuántas horas trabajó." : "Escribe cuántas prendas hizo.");
    if (!valor) return setError("Escribe el valor a pagar.");
    setGuardando(true);
    try {
      await guardarTrabajo(
        {
          operariaId: form.operariaId,
          tipo: form.tipo,
          fecha: form.fecha,
          loteIds: form.loteIds,
          proceso: porHoras ? "" : form.proceso.trim(),
          cantidad,
          valorUnitario,
          valor,
          nota: form.nota.trim(),
        },
        trabajo?.id
      );
      onClose();
    } catch (err) {
      console.error("Error guardando el trabajo:", err);
      setError("No se pudo guardar el trabajo. Revisa tu conexión.");
      setGuardando(false);
    }
  };

  const textoLote = (id: string) => opciones.find((o) => o.id === id)?.texto ?? "Lote eliminado";
  const varios = !porOperacion;

  return (
    <FormDialog visible title={titulo} onClose={onClose} onSave={guardar} guardando={guardando}>
      <Selector opciones={TIPOS} value={form.tipo} onChange={cambiarTipo} />
      {elegibles.length === 0 ? <Text style={styles.muted}>Todavía no hay operarias. Regístralas primero en Operarias.</Text> : null}
      <View style={styles.fields}>
        <SelectField
          half
          label="Operaria"
          data={elegibles.map((o) => o.nombre)}
          value={operaria?.nombre ?? ""}
          onSelect={(nombre) => {
            const elegida = elegibles.find((o) => o.nombre === nombre);
            if (!elegida || elegida.id === form.operariaId) return;
            cambiar({ operariaId: elegida.id, ...(porHoras && { valorUnitario: escribirPesos(num(elegida.valorHora)) }) });
          }}
          placeholder="Seleccione"
        />
        <DateField half label="Fecha" value={form.fecha} onChange={(fecha) => cambiar({ fecha })} />
        <SelectField
          label={varios ? "Lotes (opcional)" : "Lote (opcional)"}
          data={opciones.filter((o) => !form.loteIds.includes(o.id)).map((o) => o.texto)}
          value={varios || !form.loteIds.length ? "" : textoLote(form.loteIds[0])}
          onSelect={(texto) => {
            const id = opciones.find((o) => o.texto === texto)!.id;
            cambiar({ loteIds: varios ? [...form.loteIds, id] : [id] });
          }}
          placeholder={varios && form.loteIds.length ? "Agregar otro lote" : "Seleccione un lote"}
        />
      </View>
      {porOperacion && form.loteIds.length ? (
        <Button compact style={{ alignSelf: "flex-start" }} onPress={() => cambiar({ loteIds: [] })}>Quitar lote</Button>
      ) : null}
      {varios && form.loteIds.length ? (
        <View style={styles.chips}>
          {form.loteIds.map((id) => (
            <TouchableOpacity
              key={id}
              style={styles.opcion}
              accessibilityRole="button"
              accessibilityLabel={`Quitar lote ${textoLote(id)}`}
              onPress={() => cambiar({ loteIds: form.loteIds.filter((x) => x !== id) })}
            >
              <Text style={styles.body}>{textoLote(id)}  ✕</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
      <Text style={styles.muted}>
        {form.loteIds.length > 1
          ? `El valor se reparte por igual entre los ${form.loteIds.length} lotes. Si sabes cuánto fue en cada uno, anótalos por separado.`
          : form.loteIds.length
            ? "Este valor se descuenta de la ganancia del lote."
            : "Sin lote, se le debe a la operaria pero no se descuenta de la ganancia de ningún lote."}
      </Text>

      {porOperacion && procesos.length ? (
        <View style={styles.chips}>
          {procesos.map((p) => {
            const activo = mismoProceso(p, form.proceso);
            return (
              <TouchableOpacity
                key={p}
                style={[styles.opcion, activo && styles.opcionActiva]}
                onPress={() => elegirProceso(p)}
                accessibilityRole="radio"
                accessibilityState={{ checked: activo }}
                aria-checked={activo}
                accessibilityLabel={`Operación ${p}`}
              >
                <Text style={[styles.body, activo && styles.opcionActivaTexto]}>{p}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
      <View style={styles.fields}>
        {porHoras ? null : (
          <Field
            label={porOperacion ? "Operación" : "Qué se acordó"}
            placeholder={porOperacion ? "Ej: Planchar, pegar botones..." : "Ej: día completo, arreglo de 20 pantalones..."}
            value={form.proceso}
            onChangeText={(proceso) => cambiar({ proceso })}
            onBlur={() => porOperacion && form.proceso.trim() && elegirProceso(form.proceso)}
          />
        )}
        {form.tipo === "Otro" ? null : (
          <Field
            half
            label={porHoras ? "Horas trabajadas" : "Cantidad de prendas"}
            keyboardType="numeric"
            placeholder={porHoras ? "Ej: 7,5" : "0"}
            value={form.cantidad}
            onChangeText={(t) => cambiar({ cantidad: porHoras ? limpiarCantidad(t) : t.replace(/\D/g, "") })}
          />
        )}
        <Field
          half
          label={porHoras ? "Valor de la hora (COP)" : porOperacion ? "Valor por prenda (COP)" : "Valor acordado (COP)"}
          keyboardType="numeric"
          placeholder="0"
          value={form.valorUnitario}
          onChangeText={(t) => cambiar({ valorUnitario: limpiarPesos(t) })}
        />
        <Field label="Nota (opcional)" value={form.nota} onChangeText={(nota) => cambiar({ nota })} />
      </View>
      {sePasa ? (
        <Text style={{ color: colors.error }}>
          Con estas van {hechas + cantidad} prendas en {form.proceso.trim()}, y el lote tiene {num(lote!.totalPrendas)}. Revisa la cantidad. Si está bien, puedes guardar.
        </Text>
      ) : null}
      <View style={[styles.summary, styles.rowBetween]}>
        <Text style={styles.strong}>Total a pagarle</Text>
        <Text style={styles.moneyBig}>{pesos(valor)}</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </FormDialog>
  );
}

const detalle = (t: Trabajo) => {
  if (t.tipo === "Por operación") return `${t.proceso} · ${t.cantidad} prendas a ${pesos(t.valorUnitario)}`;
  if (t.tipo === "Por horas") return `${String(t.cantidad).replace(".", ",")} horas a ${pesos(t.valorUnitario)}`;
  return t.proceso;
};

const PASO = 20;

/** `titulo` es lo que más interesa en cada pantalla: el lote o la operaria. */
export function ListaTrabajos({ trabajos, titulo, valor }: { trabajos: Trabajo[]; titulo: (t: Trabajo) => string; valor: (t: Trabajo) => number }) {
  const styles = useStyles();
  const [cuantos, setCuantos] = useState(PASO);
  const [editando, setEditando] = useState<Trabajo | null>(null);
  const [aEliminar, setAEliminar] = useState<Trabajo | null>(null);
  const orden = [...trabajos].sort((a, b) => b.fecha.localeCompare(a.fecha));

  const eliminar = async () => {
    if (!aEliminar) return;
    try {
      await eliminarTrabajo(aEliminar.id);
      setAEliminar(null);
    } catch (err) {
      console.error("Error eliminando el trabajo:", err);
      alert("No se pudo eliminar el trabajo.");
    }
  };

  return (
    <>
      {orden.slice(0, cuantos).map((t) => (
        <View key={t.id} style={{ gap: 8 }}>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Text style={styles.strong}>{titulo(t)}</Text>
              <Text style={styles.body}>{detalle(t)}</Text>
              <Text style={styles.muted}>
                {t.fecha}
                {valor(t) !== t.valor ? ` · su parte de ${pesos(t.valor)}` : ""}
              </Text>
              {t.nota ? <Text style={styles.muted}>{t.nota}</Text> : null}
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.strong}>{pesos(valor(t))}</Text>
              <Acciones onEditar={() => setEditando(t)} onEliminar={() => setAEliminar(t)} />
            </View>
          </View>
        </View>
      ))}
      {orden.length > cuantos ? <Button onPress={() => setCuantos(cuantos + PASO)}>Ver más ({orden.length - cuantos})</Button> : null}
      {editando ? <TrabajoForm trabajo={editando} onClose={() => setEditando(null)} /> : null}
      <ConfirmarEliminar
        visible={!!aEliminar}
        texto={`¿Eliminar este trabajo de ${pesos(aEliminar?.valor)} del ${aEliminar?.fecha}?`}
        onCancel={() => setAEliminar(null)}
        onConfirm={eliminar}
      />
    </>
  );
}

export const tituloPorLotes = (lotes: Lote[]) => (t: Trabajo) =>
  t.loteIds.length ? t.loteIds.map((id) => nombreLote(lotes, id)).join(", ") : "Sin lote";
