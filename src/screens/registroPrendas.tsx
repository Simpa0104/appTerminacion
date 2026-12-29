// Formulario para crear o editar una prenda con los precios de sus procesos.
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Button } from "react-native-paper";
import { addDoc, updateDoc } from "firebase/firestore";
import { coleccion, documento } from "../firebase/colecciones";
import useStyles from "../styles/useStyles";
import useFetchCollection from "../hooks/useFetchCollection";
import { Dato, Field, pesos, ProcesoCustom } from "../components/ui";
import { agregarProceso, ProcesosSelector, ServicioInput } from "../components/servicios";
import { escribirPesos, leerPesos, limpiarPesos, num } from "../utils/lotes";
import {
  mismoProceso,
  preciosDe,
  ProcesoPrenda,
  procesosCobrados,
  procesosUsados,
  Servicio,
  servicioDe,
  SIN_CASILLAS_ANTIGUAS,
} from "../utils/servicios";

const requerido = Yup.string().trim().required("Requerido");

const validationSchema = Yup.object().shape({
  tipoPrenda: requerido,
  marca: requerido,
  referencia: requerido,
});

const texto = (valor: unknown) => String(valor ?? "");

/** Los precios se escriben como texto y se guardan como número. */
const valoresIniciales = (prenda?: any, servicio?: Servicio): Record<string, any> => ({
  servicio: prenda ? servicioDe(prenda) : servicio || "Terminación",
  tipoPrenda: texto(prenda?.tipoPrenda),
  marca: texto(prenda?.marca),
  referencia: texto(prenda?.referencia),
  precioConfeccion: escribirPesos(preciosDe(prenda).confeccion),
  procesosPrenda: prenda?.procesosPrenda || [],
  // Lo que está escrito sin tocar Agregar.
  otroConfeccion: "",
  otroTerminacion: "",
  cobrados: procesosCobrados(prenda).map((p) => ({
    nombre: p.nombre,
    precio: escribirPesos(p.precio) || "0",
    cantidad: p.cantidad > 1 ? String(p.cantidad) : "",
  })),
});

type Cobrado = { nombre: string; precio: string; cantidad: string };

const COBRADO_NUEVO: Cobrado = { nombre: "", precio: "", cantidad: "" };

const vacio = (p: Cobrado) => !p.nombre.trim() && !leerPesos(p.precio);

/** Precio por prenda de cada servicio, según lo escrito. */
const precios = (v: Record<string, any>) => {
  const confeccion = v.servicio === "Terminación" ? 0 : leerPesos(v.precioConfeccion);
  const terminacion =
    v.servicio === "Confección"
      ? 0
      : v.cobrados.reduce((suma: number, p: Cobrado) => suma + leerPesos(p.precio) * (num(p.cantidad) || 1), 0);
  return { confeccion, terminacion, total: confeccion + terminacion };
};

/** Con los dos servicios, los de terminación van con precio y no en esta lista. */
const procesosAnotados = (v: Record<string, any>): ProcesoPrenda[] => {
  if (v.servicio === "Terminación") return [];
  const conConfeccion = agregarProceso(v.procesosPrenda, v.otroConfeccion, "Confección");
  return v.servicio === "Ambos"
    ? conConfeccion.filter((p) => p.tipo === "Confección")
    : agregarProceso(conConfeccion, v.otroTerminacion, "Terminación");
};

export default function RegistroPrendas({ prenda, servicio, onSuccess }: { prenda?: any; servicio?: Servicio; onSuccess?: () => void }) {
  const styles = useStyles();
  const [error, setError] = useState("");
  const { data: prendas } = useFetchCollection("prendas");

  const form = useFormik<Record<string, any>>({
    initialValues: valoresIniciales(prenda, servicio),
    validationSchema,
    validate: (v): Record<string, string> => {
      const errores: Record<string, string> = {};
      if (v.servicio !== "Terminación" && !leerPesos(v.precioConfeccion)) errores.precioConfeccion = "Escribe el precio de la prenda";
      if (v.servicio !== "Confección") {
        const incompleto = v.cobrados.findIndex((p: Cobrado) => !vacio(p) && (!p.nombre.trim() || !p.precio.trim()));
        if (incompleto >= 0) errores.cobrados = `Escribe el nombre y el precio del proceso ${incompleto + 1}, o elimínalo`;
        else if (v.servicio === "Ambos" && v.cobrados.every(vacio)) errores.cobrados = "Agrega al menos un proceso de terminación";
      }
      return errores;
    },
    onSubmit: async (v) => {
      setError("");
      const datos = {
        servicio: v.servicio,
        tipoPrenda: v.tipoPrenda.trim(),
        marca: v.marca.trim(),
        referencia: v.referencia.trim(),
        ...SIN_CASILLAS_ANTIGUAS,
        procesosPrenda: procesosAnotados(v),
        procesosPersonalizados:
          v.servicio === "Confección"
            ? []
            : v.cobrados
                .filter((p: Cobrado) => p.nombre.trim())
                .map((p: Cobrado) => ({ nombre: p.nombre.trim(), precio: leerPesos(p.precio), cantidad: num(p.cantidad) || 1 })),
        precioConfeccion: precios(v).confeccion,
        precioTerminacion: precios(v).terminacion,
        precioTotal: precios(v).total,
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
  const cobrados: Cobrado[] = values.cobrados;
  const enviado = form.submitCount > 0;
  const conConfeccion = values.servicio !== "Terminación";
  const conTerminacion = values.servicio !== "Confección";
  const { confeccion, terminacion, total } = precios(values);
  const usadosTerminacion = procesosUsados(prendas, "Terminación");
  const sinPoner = usadosTerminacion.filter((u) => !cobrados.some((p) => mismoProceso(p.nombre, u)));

  const cambiarProceso = (index: number, campo: keyof Cobrado, valor: string) =>
    setFieldValue("cobrados", cobrados.map((p, i) => (i === index ? { ...p, [campo]: valor } : p)));

  /** Al empezar a cobrar la terminación, los procesos ya anotados pasan a la lista con precio. */
  const cambiarServicio = (s: Servicio) => {
    const anotados = s === "Confección" ? [] : procesosAnotados({ ...values, servicio: "Confección" }).filter((p) => p.tipo === "Terminación");
    const nuevos = anotados.filter((a) => !cobrados.some((p) => mismoProceso(p.nombre, a.nombre)));
    form.setValues({
      ...values,
      servicio: s,
      ...(anotados.length && {
        otroTerminacion: "",
        procesosPrenda: values.procesosPrenda.filter((p: ProcesoPrenda) => p.tipo === "Confección"),
        cobrados: [...cobrados.filter((p) => !vacio(p)), ...nuevos.map((p) => ({ ...COBRADO_NUEVO, nombre: p.nombre }))],
      }),
    });
  };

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
      <ServicioInput value={values.servicio} onChange={cambiarServicio} />
      <View style={styles.fields}>
        {campoTexto("tipoPrenda", "Tipo de prenda", "Ej: Camisa, Pantalón...")}
        {campoTexto("marca", "Marca", "Ej: Nike, Polo...")}
        {campoTexto("referencia", "Referencia", "Referencia única", false)}
      </View>

      {conConfeccion ? (
        <>
          <Text style={styles.sectionTitle}>Confección</Text>
          <Field
            label={conTerminacion ? "Precio de la confección por prenda (COP)" : "Precio por prenda completa (COP)"}
            placeholder="0"
            keyboardType="numeric"
            value={values.precioConfeccion}
            onChangeText={(t) => setFieldValue("precioConfeccion", limpiarPesos(t))}
            error={enviado && (errors.precioConfeccion as string)}
          />
          <Text style={styles.muted}>Escribe los procesos que lleva la prenda. No cambian el precio.</Text>
          <ProcesosSelector
            tipo="Confección"
            usados={procesosUsados(prendas, "Confección")}
            procesos={values.procesosPrenda}
            onChange={(p) => setFieldValue("procesosPrenda", p)}
            otro={values.otroConfeccion}
            onOtro={(t) => setFieldValue("otroConfeccion", t)}
          />
          {conTerminacion ? null : (
            <ProcesosSelector
              tipo="Terminación"
              usados={usadosTerminacion}
              procesos={values.procesosPrenda}
              onChange={(p) => setFieldValue("procesosPrenda", p)}
              otro={values.otroTerminacion}
              onOtro={(t) => setFieldValue("otroTerminacion", t)}
            />
          )}
        </>
      ) : null}

      {conTerminacion ? (
        <>
          <View style={{ gap: 4 }}>
            <Text style={styles.sectionTitle}>Terminación</Text>
            <Text style={styles.muted}>Agrega cada proceso con su precio. Juntos suman el precio de la terminación.</Text>
          </View>
          {cobrados.map((proceso, index) => (
            <ProcesoCustom
              key={index}
              index={index}
              {...proceso}
              onCambio={(campo, valor) => cambiarProceso(index, campo, valor)}
              onEliminar={() => setFieldValue("cobrados", cobrados.filter((_, i) => i !== index))}
            />
          ))}
          {sinPoner.length ? (
            <View style={{ gap: 8 }}>
              <Text style={styles.muted}>Ya los usaste en otras prendas:</Text>
              <View style={styles.chips}>
                {sinPoner.map((nombre) => (
                  <TouchableOpacity
                    key={nombre}
                    style={styles.opcion}
                    accessibilityRole="button"
                    accessibilityLabel={`Agregar ${nombre}`}
                    onPress={() => setFieldValue("cobrados", [...cobrados.filter((p) => !vacio(p)), { ...COBRADO_NUEVO, nombre }])}
                  >
                    <Text style={styles.body}>+ {nombre}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : null}
          {enviado && errors.cobrados ? <Text style={styles.error}>{String(errors.cobrados)}</Text> : null}
          <Button mode="outlined" icon="plus" style={{ borderRadius: 12 }} onPress={() => setFieldValue("cobrados", [...cobrados, COBRADO_NUEVO])}>
            Agregar proceso
          </Button>
        </>
      ) : null}

      <View style={styles.summary}>
        {conConfeccion && conTerminacion ? (
          <>
            <Dato label="Confección">{pesos(confeccion)}</Dato>
            <Dato label="Terminación">{pesos(terminacion)}</Dato>
          </>
        ) : null}
        <View style={styles.rowBetween}>
          <Text style={styles.strong}>Precio por prenda</Text>
          <Text style={styles.moneyBig}>{pesos(total)}</Text>
        </View>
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
