// Formulario para crear o editar una prenda con los precios de sus procesos.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Button } from "react-native-paper";
import { addDoc, updateDoc } from "firebase/firestore";
import { coleccion, documento } from "../firebase/colecciones";
import useStyles from "../styles/useStyles";
import { Field, pesos, ProcesoCustom, PROCESOS, ProcesosInput } from "../components/ui";
import { escribirPesos, leerPesos, limpiarPesos, num } from "../utils/lotes";

const requerido = Yup.string().trim().required("Requerido");

const validationSchema = Yup.object().shape({
  tipoPrenda: requerido,
  marca: requerido,
  referencia: requerido,
});

const texto = (valor: unknown) => String(valor ?? "");

/** Los precios se escriben como texto y se guardan como número. */
const valoresIniciales = (prenda?: any): Record<string, any> => ({
  tipoPrenda: texto(prenda?.tipoPrenda),
  marca: texto(prenda?.marca),
  referencia: texto(prenda?.referencia),
  precioAbotonar: escribirPesos(num(prenda?.precioAbotonar)),
  cantidadBotones: texto(prenda?.cantidadBotones || ""),
  ...Object.fromEntries(
    PROCESOS.flatMap((p) => [
      [p.key, !!prenda?.[p.key]],
      [p.precio, escribirPesos(num(prenda?.[p.precio]))],
    ])
  ),
  procesosPersonalizados: (prenda?.procesosPersonalizados || []).map((p: any) => ({
    nombre: texto(p.nombre),
    precio: escribirPesos(num(p.precio)),
  })),
});

const sumarProcesos = (v: Record<string, any>) =>
  leerPesos(v.precioAbotonar) * num(v.cantidadBotones) +
  PROCESOS.reduce((suma, p) => suma + (v[p.key] ? leerPesos(v[p.precio]) : 0), 0) +
  v.procesosPersonalizados.reduce((suma: number, p: any) => suma + leerPesos(p.precio), 0);

export default function RegistroPrendas({ prenda, onSuccess }: { prenda?: any; onSuccess?: () => void }) {
  const styles = useStyles();
  const [error, setError] = useState("");

  const form = useFormik<Record<string, any>>({
    initialValues: valoresIniciales(prenda),
    validationSchema,
    validate: (v): Record<string, string> => {
      const incompleto = v.procesosPersonalizados.findIndex((p: any) => !p.nombre.trim() !== !leerPesos(p.precio));
      return incompleto < 0 ? {} : { procesosPersonalizados: `Escribe el nombre y el precio del proceso ${incompleto + 1}, o elimínalo` };
    },
    onSubmit: async (v) => {
      setError("");
      const datos = {
        ...v,
        tipoPrenda: v.tipoPrenda.trim(),
        marca: v.marca.trim(),
        referencia: v.referencia.trim(),
        precioAbotonar: leerPesos(v.precioAbotonar),
        cantidadBotones: num(v.cantidadBotones),
        ...Object.fromEntries(PROCESOS.map((p) => [p.precio, leerPesos(v[p.precio])])),
        procesosPersonalizados: v.procesosPersonalizados
          .filter((p: any) => p.nombre.trim())
          .map((p: any) => ({ nombre: p.nombre.trim(), precio: leerPesos(p.precio) })),
        precioTotal: sumarProcesos(v),
      };
      try {
        if (prenda) await updateDoc(documento("prendas", prenda.id), datos);
        else await addDoc(coleccion("prendas"), datos);
        onSuccess?.();
      } catch (err) {
        console.error("Error guardando la prenda:", err);
        setError("No se pudo guardar la prenda. Revisa tu conexión.");
      }
    },
  });

  const { values, errors, touched, setFieldValue, handleChange, handleBlur } = form;
  const procesos: { nombre: string; precio: string }[] = values.procesosPersonalizados;
  const enviado = form.submitCount > 0;

  const cambiarProceso = (index: number, campo: "nombre" | "precio", valor: string) =>
    setFieldValue("procesosPersonalizados", procesos.map((p, i) => (i === index ? { ...p, [campo]: valor } : p)));

  const campoTexto = (campo: string, label: string, placeholder: string, half = true) => (
    <Field
      half={half}
      label={label}
      placeholder={placeholder}
      value={values[campo]}
      onChangeText={handleChange(campo)}
      onBlur={handleBlur(campo)}
      error={touched[campo] ? (errors[campo] as string) : undefined}
    />
  );

  return (
    <View style={{ gap: 20 }}>
      <View style={styles.fields}>
        {campoTexto("tipoPrenda", "Tipo de prenda", "Ej: Camisa, Pantalón...")}
        {campoTexto("marca", "Marca", "Ej: Nike, Polo...")}
        {campoTexto("referencia", "Referencia", "Referencia única", false)}
      </View>

      <Text style={styles.sectionTitle}>Procesos</Text>
      <View style={styles.fields}>
        <Field
          half
          label="Abotonar: precio por botón"
          placeholder="0"
          keyboardType="numeric"
          value={values.precioAbotonar}
          onChangeText={(t) => setFieldValue("precioAbotonar", limpiarPesos(t))}
        />
        <Field
          half
          label="Cantidad de botones"
          placeholder="0"
          keyboardType="numeric"
          value={values.cantidadBotones}
          onChangeText={(t) => setFieldValue("cantidadBotones", t.replace(/\D/g, ""))}
        />
      </View>
      <ProcesosInput valores={values} onChange={setFieldValue} />

      <Text style={styles.sectionTitle}>Procesos personalizados</Text>
      {procesos.map((proceso, index) => (
        <ProcesoCustom
          key={index}
          index={index}
          nombre={proceso.nombre}
          precio={proceso.precio}
          onNombre={(t) => cambiarProceso(index, "nombre", t)}
          onPrecio={(t) => cambiarProceso(index, "precio", t)}
          onEliminar={() => setFieldValue("procesosPersonalizados", procesos.filter((_, i) => i !== index))}
        />
      ))}
      {enviado && errors.procesosPersonalizados ? <Text style={styles.error}>{String(errors.procesosPersonalizados)}</Text> : null}
      <Button
        mode="outlined"
        icon="plus"
        style={{ borderRadius: 12 }}
        onPress={() => setFieldValue("procesosPersonalizados", [...procesos, { nombre: "", precio: "" }])}
      >
        Agregar proceso
      </Button>

      <View style={[styles.summary, styles.rowBetween]}>
        <Text style={styles.strong}>Costo por prenda</Text>
        <Text style={styles.moneyBig}>{pesos(sumarProcesos(values))}</Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {enviado && !form.isValid ? <Text style={styles.error}>Revisa los campos marcados.</Text> : null}
      <Button
        mode="contained"
        style={styles.submit}
        loading={form.isSubmitting}
        disabled={form.isSubmitting}
        onPress={() => form.handleSubmit()}
      >
        {prenda ? "Guardar cambios" : "Guardar prenda"}
      </Button>
    </View>
  );
}
