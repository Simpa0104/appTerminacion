// src/screens/
import React, { useState, useEffect } from "react";
import { Text, View } from "react-native";
import { Button, Portal, Snackbar } from "react-native-paper";
import { Formik } from "formik";
import * as Yup from "yup";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import useStyles from "../styles/useStyles";
import { DateField, EmptyState, Field, hoy, pesos, SelectField, TallasInput } from "../components/ui";
import useFetchCollection from "../hooks/useFetchCollection";

const validationSchema = Yup.object().shape({
  fechaEntrada: Yup.string().required("Requerido"),
  fechaSalida: Yup.string().required("Requerido"),
  cliente: Yup.string().required("Requerido"),
  colores: Yup.number().required("Requerido"),
  tipoPrenda: Yup.string().required("Requerido"),
  referenciaLote: Yup.string().required("Requerido"),
  referenciaPrenda: Yup.string().required("Requerido"),
});

interface RegistroLotesProps {
  onSuccess?: () => void;
}

export default function RegistroLotes({ onSuccess }: RegistroLotesProps) {
  const styles = useStyles();
  const [visible, setVisible] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [prendaSeleccionada, setPrendaSeleccionada] = useState<any>(null);

  const { data: prendas, loading: loadingPrendas } = useFetchCollection("prendas");
  const { data: clientes, loading: loadingClientes } = useFetchCollection("clientes");

  if (loadingPrendas || loadingClientes) {
    return <EmptyState loading text="Cargando datos..." />;
  }

  const opcionesClientes = [
    ...new Set(clientes.map((item) => item.nombreCliente || item.cliente)),
  ].filter(Boolean);

  const opcionesTiposPrenda = [...new Set(prendas.map((item) => item.tipoPrenda))].filter(Boolean);

  const obtenerReferenciasPorTipo = (tipoPrenda: string) => {
    if (!tipoPrenda) return prendas.map((p) => p.referencia).filter(Boolean);
    return prendas
      .filter((p) => p.tipoPrenda === tipoPrenda)
      .map((p) => p.referencia)
      .filter(Boolean);
  };

  return (
    <>
      <Formik
        initialValues={{
          fechaEntrada: hoy(),
          fechaSalida: hoy(),
          cliente: "",
          colores: "",
          tipoPrenda: "",
          referenciaLote: "",
          referenciaPrenda: "",
          insumos: "",
          xs: "",
          s: "",
          m: "",
          l: "",
          xl: "",
          cantidadesPorColor: [] as Array<{
            nombreColor: string;
            xs: string;
            s: string;
            m: string;
            l: string;
            xl: string;
          }>,
          totalPrendas: 0,
          totalLote: 0,
        }}
        validationSchema={validationSchema}
        onSubmit={async (values, { resetForm }) => {
          try {
            await addDoc(collection(db, "lotes"), {
              ...values,
              estado: "Recibido",
            });
            setMensaje("Lote guardado correctamente");
            setPrendaSeleccionada(null);
            resetForm();

            setTimeout(() => {
              if (onSuccess) {
                onSuccess();
              }
            }, 1500);
          } catch (error) {
            console.error("Error guardando el lote:", error);
            setMensaje("Error al guardar el lote");
          } finally {
            setVisible(true);
          }
        }}
      >
        {({ handleChange, handleBlur, handleSubmit, setFieldValue, values, errors, touched }) => {
          useEffect(() => {
            const numColores = Number(values.colores) || 0;
            const coloresActuales = values.cantidadesPorColor.length;

            if (numColores !== coloresActuales) {
              const nuevosColores = Array.from({ length: numColores }, (_, i) => {
                if (i < coloresActuales) {
                  return values.cantidadesPorColor[i];
                }
                return {
                  nombreColor: `Color ${i + 1}`,
                  xs: "",
                  s: "",
                  m: "",
                  l: "",
                  xl: "",
                };
              });
              setFieldValue("cantidadesPorColor", nuevosColores);
            }
          }, [values.colores]);

          useEffect(() => {
            const parseNum = (val: any) => (isNaN(val) || val === "" ? 0 : Number(val));

            let totalPrendas = 0;

            values.cantidadesPorColor.forEach((color) => {
              totalPrendas +=
                parseNum(color.xs) +
                parseNum(color.s) +
                parseNum(color.m) +
                parseNum(color.l) +
                parseNum(color.xl);
            });

            const precioUnitario = prendaSeleccionada ? parseNum(prendaSeleccionada.precioTotal) : 0;
            const totalLote = totalPrendas * precioUnitario;

            setFieldValue("totalPrendas", totalPrendas);
            setFieldValue("totalLote", totalLote);
          }, [values.cantidadesPorColor, prendaSeleccionada]);

          return (
            <View style={{ gap: 20 }}>
              <View style={styles.fields}>
                <DateField
                  half
                  label="Fecha de entrada"
                  value={values.fechaEntrada}
                  onChange={(fecha) => setFieldValue("fechaEntrada", fecha)}
                />
                <DateField
                  half
                  label="Fecha de salida"
                  value={values.fechaSalida}
                  onChange={(fecha) => setFieldValue("fechaSalida", fecha)}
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
                  data={opcionesTiposPrenda}
                  value={values.tipoPrenda}
                  onSelect={(item) => {
                    setFieldValue("tipoPrenda", item);
                    setFieldValue("referenciaPrenda", "");
                    setPrendaSeleccionada(null);
                  }}
                  placeholder="Seleccione tipo de prenda"
                  error={touched.tipoPrenda && errors.tipoPrenda}
                />
                <SelectField
                  half
                  label="Referencia de la prenda"
                  data={obtenerReferenciasPorTipo(values.tipoPrenda)}
                  value={values.referenciaPrenda}
                  onSelect={(item) => {
                    setFieldValue("referenciaPrenda", item);
                    const prenda = prendas.find((p) => p.referencia === item);
                    if (prenda) {
                      setPrendaSeleccionada(prenda);
                      if (!values.tipoPrenda) {
                        setFieldValue("tipoPrenda", prenda.tipoPrenda);
                      }
                    }
                  }}
                  placeholder="Seleccione referencia"
                  disabled={!values.tipoPrenda}
                  error={touched.referenciaPrenda && errors.referenciaPrenda}
                />
              </View>

              {prendaSeleccionada && (
                <View style={styles.summary}>
                  <Text style={styles.strong}>
                    {prendaSeleccionada.tipoPrenda} · {prendaSeleccionada.marca}
                  </Text>
                  <Text style={styles.muted}>Precio unitario: {pesos(prendaSeleccionada.precioTotal)}</Text>
                </View>
              )}

              <View style={styles.fields}>
                <Field
                  label="Cantidad de colores en el lote"
                  keyboardType="numeric"
                  placeholder="Ej: 3"
                  value={values.colores}
                  onChangeText={handleChange("colores")}
                  onBlur={handleBlur("colores")}
                  error={touched.colores && errors.colores}
                />
              </View>

              {values.cantidadesPorColor.map((color, colorIndex) => {
                const totalColor =
                  Number(color.xs || 0) +
                  Number(color.s || 0) +
                  Number(color.m || 0) +
                  Number(color.l || 0) +
                  Number(color.xl || 0);
                const cambiar = (campo: string, texto: string) =>
                  setFieldValue(
                    "cantidadesPorColor",
                    values.cantidadesPorColor.map((c, i) => (i === colorIndex ? { ...c, [campo]: texto } : c))
                  );

                return (
                  <View key={colorIndex} style={[styles.card, { gap: 14 }]}>
                    <Field
                      label={`Nombre del color ${colorIndex + 1}`}
                      placeholder="Ej: Azul, Rojo, Verde..."
                      value={color.nombreColor}
                      onChangeText={(texto) => cambiar("nombreColor", texto)}
                    />
                    <TallasInput valores={color} onChange={cambiar} />
                    <Text style={styles.muted}>
                      Total {color.nombreColor}: {totalColor} prendas
                    </Text>
                  </View>
                );
              })}

              <Field
                label="Insumos (opcional)"
                placeholder="Botones, hilos, etiquetas..."
                value={values.insumos}
                onChangeText={handleChange("insumos")}
                multiline
              />

              <View style={[styles.summary, styles.rowBetween]}>
                <View>
                  <Text style={styles.strong}>Total del lote</Text>
                  <Text style={styles.muted}>{values.totalPrendas} prendas</Text>
                </View>
                <Text style={styles.moneyBig}>{pesos(values.totalLote)}</Text>
              </View>

              <Button mode="contained" style={styles.submit} onPress={handleSubmit as any}>
                Guardar lote
              </Button>
            </View>
          );
        }}
      </Formik>

      <Portal>
        <Snackbar
          visible={visible}
          onDismiss={() => setVisible(false)}
          duration={3000}
          action={{ label: "Cerrar", onPress: () => setVisible(false) }}
        >
          {mensaje}
        </Snackbar>
      </Portal>
    </>
  );
}
