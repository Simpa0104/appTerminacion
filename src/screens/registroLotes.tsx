// Formulario para crear o editar un lote.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "react-native-paper";
import { useFormik } from "formik";
import * as Yup from "yup";
import { addDoc, updateDoc } from "firebase/firestore";
import { coleccion, documento } from "../firebase/colecciones";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { Dato, DateField, EmptyState, Field, pesos, SelectField, TallasInput } from "../components/ui";
import { ProcesosPorTipo, ServicioInput } from "../components/servicios";
import useFetchCollection from "../hooks/useFetchCollection";
import { CantidadColor, Lote } from "../types/lote";
import { hoy } from "../utils/fechas";
import { entregasDe, escribirPesos, leerPesos, limpiarPesos, num, precioUnitarioDe, sumarTallas } from "../utils/lotes";
import { estadoValido, nombreServicio, precioPara, preciosDe, procesosDe, Servicio, servicioDe, sirvePara } from "../utils/servicios";

const requerido = Yup.string().trim().required("Requerido");

const validationSchema = Yup.object().shape({
  fechaEntrada: requerido,
  fechaSalida: requerido,
  cliente: requerido,
  tipoPrenda: requerido,
  referenciaLote: requerido,
  referenciaPrenda: requerido,
});

const colorNuevo = (n: number): CantidadColor => ({ nombreColor: `Color ${n}`, xs: "", s: "", m: "", l: "", xl: "" });

const texto = (valor: unknown) => String(valor ?? "");

const valoresIniciales = (lote?: Lote, servicio?: Servicio) => ({
  servicio: lote ? servicioDe(lote) : servicio || ("Terminación" as Servicio),
  fechaEntrada: lote ? texto(lote.fechaEntrada) : hoy(),
  fechaSalida: lote ? texto(lote.fechaSalida) : hoy(),
  fechaPrometida: texto(lote?.fechaPrometida),
  cliente: texto(lote?.cliente),
  tipoPrenda: texto(lote?.tipoPrenda),
  referenciaLote: texto(lote?.referenciaLote),
  referenciaPrenda: texto(lote?.referenciaPrenda),
  insumos: texto(lote?.insumos),
  colores: texto(lote?.colores),
  xs: texto(lote?.xs),
  s: texto(lote?.s),
  m: texto(lote?.m),
  l: texto(lote?.l),
  xl: texto(lote?.xl),
  cantidadesPorColor: lote ? lote.cantidadesPorColor || [] : [colorNuevo(1)],
  precioUnitario: lote ? escribirPesos(precioUnitarioDe(lote)) : "",
  precioConfeccion: escribirPesos(num(lote?.precioConfeccion)),
  precioTerminacion: escribirPesos(num(lote?.precioTerminacion)),
  descuento: escribirPesos(num(lote?.descuento)),
});

type Valores = ReturnType<typeof valoresIniciales>;

export default function RegistroLotes({ lote, servicio, onSuccess }: { lote?: Lote; servicio?: Servicio; onSuccess?: () => void }) {
  const styles = useStyles();
  const [error, setError] = useState("");
  const { data: prendas, loading: loadingPrendas } = useFetchCollection("prendas");
  const { data: clientes, loading: loadingClientes } = useFetchCollection("clientes");

  // Algunos lotes antiguos solo tienen un total por talla, sin separar colores.
  const porColor = !lote || !!lote.cantidadesPorColor?.length;
  const entregadas = lote ? entregasDe(lote).entregadas : 0;

  const buscarPrenda = (v: Valores) =>
    prendas.find((p) => sirvePara(p, v.servicio) && p.tipoPrenda === v.tipoPrenda && p.referencia === v.referenciaPrenda);

  /** Los de la prenda registrada. Si ya se borró, los que quedaron en el lote. */
  const procesosDelLote = (v: Valores) => {
    const registrada = v.referenciaPrenda ? buscarPrenda(v) : undefined;
    if (registrada) return procesosDe(registrada, v.servicio);
    const esLaMisma =
      lote && servicioDe(lote) === v.servicio && lote.tipoPrenda === v.tipoPrenda && lote.referenciaPrenda === v.referenciaPrenda;
    return (esLaMisma && lote.procesosPrenda) || [];
  };

  const calcular = (v: Valores) => {
    const totalPrendas = porColor ? v.cantidadesPorColor.reduce((suma, c) => suma + sumarTallas(c), 0) : sumarTallas(v);
    const precioUnitario =
      v.servicio === "Ambos" ? leerPesos(v.precioConfeccion) + leerPesos(v.precioTerminacion) : leerPesos(v.precioUnitario);
    const bruto = totalPrendas * precioUnitario;
    return { totalPrendas, precioUnitario, bruto, totalLote: Math.round(bruto - leerPesos(v.descuento)) };
  };

  const form = useFormik<Valores>({
    initialValues: valoresIniciales(lote, servicio),
    validationSchema,
    validate: (v) => {
      const { totalPrendas, bruto } = calcular(v);
      const errores: Record<string, string> = {};
      if (!totalPrendas) errores.cantidadesPorColor = "Escribe cuántas prendas trae el lote";
      else if (totalPrendas < entregadas) errores.cantidadesPorColor = `Ya se entregaron ${entregadas} prendas de este lote`;
      if (v.fechaPrometida && v.fechaPrometida < v.fechaEntrada) errores.fechaPrometida = "La entrega no puede ser antes de la entrada";
      if (v.servicio === "Ambos") {
        if (!leerPesos(v.precioConfeccion)) errores.precioConfeccion = "Escribe el precio de la confección";
        if (!leerPesos(v.precioTerminacion)) errores.precioTerminacion = "Escribe el precio de la terminación";
      } else if (!leerPesos(v.precioUnitario)) errores.precioUnitario = "Escribe el precio por prenda";
      if (leerPesos(v.descuento) > bruto) errores.descuento = "El descuento es mayor que el valor del lote";
      return errores;
    },
    onSubmit: async (v) => {
      setError("");
      const { totalPrendas, precioUnitario, totalLote } = calcular(v);
      const ambos = v.servicio === "Ambos";
      const datos = {
        ...v,
        cliente: v.cliente.trim(),
        referenciaLote: v.referenciaLote.trim(),
        procesosPrenda: procesosDelLote(v),
        colores: porColor ? v.cantidadesPorColor.length : v.colores,
        precioUnitario,
        precioConfeccion: ambos ? leerPesos(v.precioConfeccion) : 0,
        precioTerminacion: ambos ? leerPesos(v.precioTerminacion) : 0,
        descuento: leerPesos(v.descuento),
        totalPrendas,
        totalLote,
      };
      try {
        if (lote) await updateDoc(documento("lotes", lote.id), { ...datos, estado: estadoValido(lote.estado, v.servicio) });
        else await addDoc(coleccion("lotes"), { ...datos, estado: "Recibido", entregas: [], pagos: [] });
        onSuccess?.();
      } catch (err) {
        console.error("Error guardando el lote:", err);
        setError("No se pudo guardar el lote. Revisa tu conexión.");
      }
    },
  });

  if (loadingPrendas || loadingClientes) {
    return <EmptyState loading text="Cargando datos..." />;
  }

  const { values, errors, touched, setFieldValue, setValues, handleChange, handleBlur } = form;
  const { totalPrendas, precioUnitario, bruto, totalLote } = calcular(values);
  const ambos = values.servicio === "Ambos";
  const sinPrecios = { precioUnitario: "", precioConfeccion: "", precioTerminacion: "" };
  const enviado = form.submitCount > 0;

  const opcionesClientes = [...new Set(clientes.map((c) => c.nombreCliente || c.cliente))].filter(Boolean);
  const prendasDelServicio = prendas.filter((p) => sirvePara(p, values.servicio));
  const opcionesTipos = [...new Set(prendasDelServicio.map((p) => p.tipoPrenda))].filter(Boolean);
  const prendasDelTipo = prendasDelServicio.filter((p) => p.tipoPrenda === values.tipoPrenda && p.referencia);
  const prenda = values.referenciaPrenda ? buscarPrenda(values) : undefined;
  const procesos = procesosDelLote(values);

  const cambiarColor = (index: number, campo: string, valor: string) =>
    setFieldValue(
      "cantidadesPorColor",
      values.cantidadesPorColor.map((c, i) => (i === index ? { ...c, [campo]: valor } : c))
    );

  return (
    <View style={{ gap: 20 }}>
      <ServicioInput
        value={values.servicio}
        onChange={(s) => {
          if (s !== values.servicio) setValues({ ...values, servicio: s, tipoPrenda: "", referenciaPrenda: "", ...sinPrecios });
        }}
      />
      {prendasDelServicio.length === 0 ? (
        <Text style={styles.muted}>Todavía no hay prendas de {nombreServicio(values).toLowerCase()}. Regístralas primero en Prendas.</Text>
      ) : null}
      <View style={styles.fields}>
        <DateField half label="Fecha de entrada" value={values.fechaEntrada} onChange={(f) => setFieldValue("fechaEntrada", f)} />
        <DateField half label="Fecha de salida" value={values.fechaSalida} onChange={(f) => setFieldValue("fechaSalida", f)} />
        <DateField
          opcional
          label="Entrega prometida al cliente (opcional)"
          value={values.fechaPrometida}
          onChange={(f) => setFieldValue("fechaPrometida", f)}
          error={errors.fechaPrometida}
        />
        <SelectField
          half
          label="Cliente"
          data={opcionesClientes}
          value={values.cliente}
          onSelect={(item) => setFieldValue("cliente", item)}
          placeholder="Seleccione un cliente"
          error={touched.cliente && errors.cliente}
        />
        <Field
          half
          label="Referencia del lote"
          placeholder="Ej: LOTE-001"
          value={values.referenciaLote}
          onChangeText={handleChange("referenciaLote")}
          onBlur={handleBlur("referenciaLote")}
          error={touched.referenciaLote && errors.referenciaLote}
        />
        <SelectField
          half
          label="Tipo de prenda"
          data={opcionesTipos}
          value={values.tipoPrenda}
          onSelect={(item) => {
            if (item !== values.tipoPrenda) setValues({ ...values, tipoPrenda: item, referenciaPrenda: "", ...sinPrecios });
          }}
          placeholder="Seleccione tipo de prenda"
          error={touched.tipoPrenda && errors.tipoPrenda}
        />
        <SelectField
          half
          label="Referencia de la prenda"
          data={prendasDelTipo.map((p) => p.referencia)}
          value={values.referenciaPrenda}
          onSelect={(item) => {
            const elegida = prendasDelTipo.find((p) => p.referencia === item);
            if (item !== values.referenciaPrenda)
              setValues({
                ...values,
                referenciaPrenda: item,
                precioUnitario: escribirPesos(precioPara(elegida, values.servicio)),
                precioConfeccion: escribirPesos(preciosDe(elegida).confeccion),
                precioTerminacion: escribirPesos(preciosDe(elegida).terminacion),
              });
          }}
          placeholder="Seleccione referencia"
          disabled={!values.tipoPrenda}
          error={touched.referenciaPrenda && errors.referenciaPrenda}
        />
      </View>

      {procesos.length ? (
        <View style={[styles.card, { gap: 12 }]}>
          <Text style={styles.strong}>Procesos de la prenda</Text>
          <ProcesosPorTipo procesos={procesos} />
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>{porColor ? "Cantidades por color" : "Cantidades por talla"}</Text>
      {porColor ? (
        <>
          {values.cantidadesPorColor.map((color, i) => (
            <View key={i} style={[styles.card, { gap: 14 }]}>
              <Field
                label={`Nombre del color ${i + 1}`}
                placeholder="Ej: Azul, Rojo, Verde..."
                value={color.nombreColor}
                onChangeText={(t) => cambiarColor(i, "nombreColor", t)}
              />
              <TallasInput valores={color} onChange={(talla, t) => cambiarColor(i, talla, t)} />
              <View style={styles.rowBetween}>
                <Text style={styles.muted}>{sumarTallas(color)} prendas</Text>
                {values.cantidadesPorColor.length > 1 ? (
                  <Button
                    compact
                    textColor={colors.error}
                    accessibilityLabel={`Quitar color ${i + 1}`}
                    onPress={() => setFieldValue("cantidadesPorColor", values.cantidadesPorColor.filter((_, j) => j !== i))}
                  >
                    Quitar
                  </Button>
                ) : null}
              </View>
            </View>
          ))}
          <Button
            mode="outlined"
            icon="plus"
            style={{ borderRadius: 12 }}
            onPress={() => setFieldValue("cantidadesPorColor", [...values.cantidadesPorColor, colorNuevo(values.cantidadesPorColor.length + 1)])}
          >
            Agregar color
          </Button>
        </>
      ) : (
        <>
          <TallasInput valores={values} onChange={(talla, t) => setFieldValue(talla, t)} />
          <Field label="Cantidad de colores" keyboardType="numeric" value={values.colores} onChangeText={(t) => setFieldValue("colores", t.replace(/\D/g, ""))} />
        </>
      )}
      {enviado && errors.cantidadesPorColor ? <Text style={styles.error}>{String(errors.cantidadesPorColor)}</Text> : null}

      <View style={styles.fields}>
        {ambos ? (
          <>
            <Field
              half
              label="Confección por prenda (COP)"
              keyboardType="numeric"
              placeholder="0"
              value={values.precioConfeccion}
              onChangeText={(t) => setFieldValue("precioConfeccion", limpiarPesos(t))}
              error={enviado && errors.precioConfeccion}
            />
            <Field
              half
              label="Terminación por prenda (COP)"
              keyboardType="numeric"
              placeholder="0"
              value={values.precioTerminacion}
              onChangeText={(t) => setFieldValue("precioTerminacion", limpiarPesos(t))}
              error={enviado && errors.precioTerminacion}
            />
          </>
        ) : (
          <Field
            half
            label="Precio por prenda (COP)"
            keyboardType="numeric"
            placeholder="0"
            value={values.precioUnitario}
            onChangeText={(t) => setFieldValue("precioUnitario", limpiarPesos(t))}
            error={enviado && errors.precioUnitario}
          />
        )}
        <Field
          half={!ambos}
          label="Descuento (opcional)"
          keyboardType="numeric"
          placeholder="Ej: por prendas de segunda"
          value={values.descuento}
          onChangeText={(t) => setFieldValue("descuento", limpiarPesos(t))}
          error={enviado && errors.descuento}
        />
        <Field
          label="Nota de insumos (opcional)"
          placeholder="Botones, hilos, etiquetas..."
          value={values.insumos}
          onChangeText={handleChange("insumos")}
          multiline
        />
      </View>
      {prenda && precioPara(prenda, values.servicio) !== precioUnitario ? (
        <Text style={styles.muted}>
          En Prendas, {prenda.referencia} vale {pesos(precioPara(prenda, values.servicio))}. Este lote usa el precio que ves aquí.
        </Text>
      ) : null}

      <View style={styles.summary}>
        {ambos ? (
          <>
            <Dato label="Confección">{pesos(totalPrendas * leerPesos(values.precioConfeccion))}</Dato>
            <Dato label="Terminación">{pesos(totalPrendas * leerPesos(values.precioTerminacion))}</Dato>
          </>
        ) : null}
        <View style={styles.rowBetween}>
        <View style={styles.flex}>
          <Text style={styles.strong}>Total del lote</Text>
          <Text style={styles.muted}>
            {totalPrendas} prendas{bruto !== totalLote && leerPesos(values.descuento) ? ` · ${pesos(bruto)} menos descuento` : ""}
          </Text>
        </View>
        <Text style={styles.moneyBig}>{pesos(totalLote)}</Text>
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
        {lote ? "Guardar cambios" : "Guardar lote"}
      </Button>
    </View>
  );
}
