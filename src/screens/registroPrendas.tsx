// src/screens/registroPrendas.tsx
import React, { useState, useEffect } from "react";
import { Text, View } from "react-native";
import { Formik } from "formik";
import * as Yup from "yup";
import { Button, Portal, Snackbar } from "react-native-paper";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import useStyles from "../styles/useStyles";
import { Field, pesos, ProcesoCustom, PROCESOS, ProcesosInput } from "../components/ui";

const validationSchema = Yup.object().shape({
  tipoPrenda: Yup.string().required("Campo requerido"),
  marca: Yup.string().required("Campo requerido"),
  referencia: Yup.string().required("Campo requerido"),
});

interface RegistroPrendasProps {
  onSuccess?: () => void;
}

interface ProcesoPersonalizado {
  id: string;
  nombre: string;
  precio: string;
}

export default function RegistroPrendas({ onSuccess }: RegistroPrendasProps) {
  const styles = useStyles();
  const [visible, setVisible] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [precioTotal, setPrecioTotal] = useState(0);
  const [procesosPersonalizados, setProcesosPersonalizados] = useState<ProcesoPersonalizado[]>([]);

  const agregarProcesoPersonalizado = () => {
    const nuevoId = `custom_${Date.now()}`;
    setProcesosPersonalizados([
      ...procesosPersonalizados,
      { id: nuevoId, nombre: "", precio: "" },
    ]);
  };

  const eliminarProcesoPersonalizado = (id: string) => {
    setProcesosPersonalizados(
      procesosPersonalizados.filter((proceso) => proceso.id !== id)
    );
  };

  const actualizarProcesoPersonalizado = (
    id: string,
    campo: "nombre" | "precio",
    valor: string
  ) => {
    setProcesosPersonalizados(
      procesosPersonalizados.map((proceso) =>
        proceso.id === id ? { ...proceso, [campo]: valor } : proceso
      )
    );
  };

  return (
    <>
      <Formik
        initialValues={{
          tipoPrenda: "",
          marca: "",
          referencia: "",
          precioAbotonar: "",
          cantidadBotones: "",
          pulir: false,
          precioPulir: "",
          planchar: false,
          precioPlanchar: "",
          etiquetar: false,
          precioEtiquetar: "",
          placa: false,
          precioPlaca: "",
          doblar: false,
          precioDoblar: "",
          empacar: false,
          precioEmpacar: "",
        }}
        validationSchema={validationSchema}
        onSubmit={async (values, { resetForm }) => {
          try {
            // Preparar procesos personalizados para guardar
            const procesosPersonalizadosValidos = procesosPersonalizados
              .filter((p) => p.nombre.trim() !== "" && p.precio.trim() !== "")
              .map((p) => ({
                nombre: p.nombre,
                precio: parseFloat(p.precio) || 0,
              }));

            const parsedValues = {
              ...values,
              precioAbotonar: parseFloat(values.precioAbotonar) || 0,
              precioPulir: parseFloat(values.precioPulir) || 0,
              precioPlanchar: parseFloat(values.precioPlanchar) || 0,
              precioEtiquetar: parseFloat(values.precioEtiquetar) || 0,
              precioPlaca: parseFloat(values.precioPlaca) || 0,
              precioDoblar: parseFloat(values.precioDoblar) || 0,
              precioEmpacar: parseFloat(values.precioEmpacar) || 0,
              cantidadBotones: parseInt(values.cantidadBotones) || 0,
              procesosPersonalizados: procesosPersonalizadosValidos,
              precioTotal,
            };

            await addDoc(collection(db, "prendas"), parsedValues);
            setMensaje("Prenda guardada correctamente");
            resetForm();
            setPrecioTotal(0);
            setProcesosPersonalizados([]);
          } catch (error) {
            console.error("Error guardando la prenda:", error);
            setMensaje("Error al guardar la prenda");
          } finally {
            setVisible(true);
            setTimeout(() => {
              onSuccess?.();
            }, 1500);
          }
        }}
      >
        {({
          handleChange,
          handleBlur,
          handleSubmit,
          values,
          errors,
          touched,
          setFieldValue,
        }) => {
          // Recalcular total
          useEffect(() => {
            let total = 0;

            // Abotonar
            if (values.precioAbotonar && values.cantidadBotones) {
              total +=
                parseFloat(values.precioAbotonar) *
                parseInt(values.cantidadBotones);
            }

            // Procesos predeterminados
            PROCESOS.forEach((item) => {
              if (values[item.key as keyof typeof values]) {
                total +=
                  parseFloat(
                    values[item.precio as keyof typeof values] as string
                  ) || 0;
              }
            });

            // Procesos personalizados
            procesosPersonalizados.forEach((proceso) => {
              if (proceso.precio) {
                total += parseFloat(proceso.precio) || 0;
              }
            });

            setPrecioTotal(total);
          }, [values, procesosPersonalizados]);

          return (
            <View style={{ gap: 20 }}>
              <View style={styles.fields}>
                <Field
                  half
                  label="Tipo de prenda"
                  placeholder="Ej: Camisa, Pantalón..."
                  value={values.tipoPrenda}
                  onChangeText={handleChange("tipoPrenda")}
                  onBlur={handleBlur("tipoPrenda")}
                  error={touched.tipoPrenda && errors.tipoPrenda}
                />
                <Field
                  half
                  label="Marca"
                  placeholder="Ej: Nike, Polo..."
                  value={values.marca}
                  onChangeText={handleChange("marca")}
                  onBlur={handleBlur("marca")}
                  error={touched.marca && errors.marca}
                />
                <Field
                  label="Referencia"
                  placeholder="Referencia única"
                  value={values.referencia}
                  onChangeText={handleChange("referencia")}
                  onBlur={handleBlur("referencia")}
                  error={touched.referencia && errors.referencia}
                />
              </View>

              <Text style={styles.sectionTitle}>Procesos</Text>
              <View style={styles.fields}>
                <Field
                  half
                  label="Abotonar: precio por botón"
                  placeholder="0"
                  keyboardType="numeric"
                  value={values.precioAbotonar}
                  onChangeText={handleChange("precioAbotonar")}
                />
                <Field
                  half
                  label="Cantidad de botones"
                  placeholder="0"
                  keyboardType="numeric"
                  value={values.cantidadBotones}
                  onChangeText={handleChange("cantidadBotones")}
                />
              </View>
              <ProcesosInput valores={values} onChange={setFieldValue} />

              <Text style={styles.sectionTitle}>Procesos personalizados</Text>
              {procesosPersonalizados.map((proceso, index) => (
                <ProcesoCustom
                  key={proceso.id}
                  index={index}
                  nombre={proceso.nombre}
                  precio={proceso.precio}
                  onNombre={(texto) => actualizarProcesoPersonalizado(proceso.id, "nombre", texto)}
                  onPrecio={(texto) => actualizarProcesoPersonalizado(proceso.id, "precio", texto)}
                  onEliminar={() => eliminarProcesoPersonalizado(proceso.id)}
                />
              ))}
              <Button mode="outlined" icon="plus" style={{ borderRadius: 12 }} onPress={agregarProcesoPersonalizado}>
                Agregar proceso
              </Button>

              <View style={[styles.summary, styles.rowBetween]}>
                <Text style={styles.strong}>Costo por prenda</Text>
                <Text style={styles.moneyBig}>{pesos(precioTotal)}</Text>
              </View>

              <Button mode="contained" style={styles.submit} onPress={handleSubmit as any}>
                Guardar prenda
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
