// Ventana para crear o editar una operaria.
import React, { useState } from "react";
import { Text, View } from "react-native";
import useStyles from "../styles/useStyles";
import { Operaria } from "../types/operaria";
import { NombreRepetido } from "../services/clientesService";
import { guardarOperaria } from "../services/operariasService";
import { escribirPesos, leerPesos, limpiarPesos, num } from "../utils/lotes";
import { Field, FormDialog } from "./ui";
import { Selector } from "./servicios";

const ESTADOS = ["Activa", "Retirada"] as const;

export default function OperariaForm({ operaria, onClose }: { operaria?: Operaria; onClose: () => void }) {
  const styles = useStyles();
  const [form, setForm] = useState({
    nombre: operaria?.nombre ?? "",
    celular: operaria?.celular ?? "",
    valorHora: escribirPesos(num(operaria?.valorHora)),
    nota: operaria?.nota ?? "",
    retirada: !!operaria?.retirada,
  });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const cambiar = (cambios: Partial<typeof form>) => setForm((f) => ({ ...f, ...cambios }));

  const guardar = async () => {
    if (guardando) return;
    if (!form.nombre.trim()) return setError("Escribe el nombre.");
    setGuardando(true);
    try {
      await guardarOperaria(
        {
          nombre: form.nombre.trim(),
          celular: form.celular.trim(),
          valorHora: leerPesos(form.valorHora),
          nota: form.nota.trim(),
          retirada: form.retirada,
        },
        operaria?.id
      );
      onClose();
    } catch (err) {
      if (!(err instanceof NombreRepetido)) console.error("Error guardando la operaria:", err);
      setError(err instanceof NombreRepetido ? err.message : "No se pudo guardar. Revisa tu conexión y que tu cuenta tenga permiso.");
      setGuardando(false);
    }
  };

  return (
    <FormDialog visible title={operaria ? "Editar operaria" : "Nueva operaria"} onClose={onClose} onSave={guardar} guardando={guardando}>
      <View style={styles.fields}>
        <Field label="Nombre" value={form.nombre} onChangeText={(nombre) => cambiar({ nombre })} />
        <Field half label="Celular (opcional)" keyboardType="phone-pad" value={form.celular} onChangeText={(celular) => cambiar({ celular })} />
        <Field half label="Valor de la hora (opcional)" keyboardType="numeric" placeholder="0" value={form.valorHora} onChangeText={(t) => cambiar({ valorHora: limpiarPesos(t) })} />
        <Field label="Nota (opcional)" value={form.nota} onChangeText={(nota) => cambiar({ nota })} />
      </View>
      {operaria ? (
        <>
          <Selector opciones={ESTADOS} value={form.retirada ? "Retirada" : "Activa"} onChange={(e) => cambiar({ retirada: e === "Retirada" })} />
          <Text style={styles.muted}>Una operaria retirada conserva sus cuentas, pero no aparece al registrar trabajos.</Text>
        </>
      ) : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </FormDialog>
  );
}
