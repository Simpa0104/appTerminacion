// src/screens/clientes.tsx
import React, { useState } from "react";
import { View } from "react-native";
import { Button, Portal, Snackbar } from "react-native-paper";
import { Formik } from "formik";
import * as Yup from "yup";
import { collection, addDoc } from "firebase/firestore";
import { db } from "../firebase/firebaseConfig";
import useStyles from "../styles/useStyles";
import { Field } from "../components/ui";

const validationSchema = Yup.object().shape({
  nombreCliente: Yup.string().required("Requerido"),
  empresa: Yup.string().required("Requerido"),
  celular: Yup.string().required("Requerido"),
  nit: Yup.string().required("Requerido"),
  direccionEmpresa: Yup.string().required("Requerido"),
  ciudadEmpresa: Yup.string().required("Requerido"),
});

interface ClientesProps {
  onSuccess?: () => void;
}

export default function Clientes({ onSuccess }: ClientesProps) {
  const styles = useStyles();
  const [visible, setVisible] = useState(false);
  const [mensaje, setMensaje] = useState("");

  return (
    <>
      <Formik
        initialValues={{
          nombreCliente: "",
          empresa: "",
          celular: "",
          nit: "",
          direccionEmpresa: "",
          ciudadEmpresa: "",
        }}
        validationSchema={validationSchema}
        onSubmit={async (values, { resetForm }) => {
          try {
            await addDoc(collection(db, "clientes"), values);
            setMensaje("Cliente guardado correctamente");
            resetForm();
          } catch (error) {
            console.error("Error guardando cliente:", error);
            setMensaje("Error al guardar cliente");
          } finally {
            setVisible(true);

            // Cerrar el modal después de 1.5 segundos
            setTimeout(() => {
              if (onSuccess) {
                onSuccess();
              }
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
        }) => (
          <View style={{ gap: 20 }}>
            <View style={styles.fields}>
              <Field
                half
                label="Nombre del cliente"
                placeholder="Nombre del cliente"
                value={values.nombreCliente}
                onChangeText={handleChange("nombreCliente")}
                onBlur={handleBlur("nombreCliente")}
                error={touched.nombreCliente && errors.nombreCliente}
              />
              <Field
                half
                label="Empresa"
                placeholder="Nombre de la empresa"
                value={values.empresa}
                onChangeText={handleChange("empresa")}
                onBlur={handleBlur("empresa")}
                error={touched.empresa && errors.empresa}
              />
              <Field
                half
                label="Celular"
                placeholder="3001234567"
                keyboardType="phone-pad"
                value={values.celular}
                onChangeText={handleChange("celular")}
                onBlur={handleBlur("celular")}
                error={touched.celular && errors.celular}
              />
              <Field
                half
                label="NIT"
                placeholder="900123456-7"
                keyboardType="numeric"
                value={values.nit}
                onChangeText={handleChange("nit")}
                onBlur={handleBlur("nit")}
                error={touched.nit && errors.nit}
              />
              <Field
                half
                label="Dirección de la empresa"
                placeholder="Calle 123 #45-67"
                value={values.direccionEmpresa}
                onChangeText={handleChange("direccionEmpresa")}
                onBlur={handleBlur("direccionEmpresa")}
                error={touched.direccionEmpresa && errors.direccionEmpresa}
              />
              <Field
                half
                label="Ciudad"
                placeholder="Medellín"
                value={values.ciudadEmpresa}
                onChangeText={handleChange("ciudadEmpresa")}
                onBlur={handleBlur("ciudadEmpresa")}
                error={touched.ciudadEmpresa && errors.ciudadEmpresa}
              />
            </View>
            <Button mode="contained" style={styles.submit} onPress={handleSubmit as any}>
              Guardar cliente
            </Button>
          </View>
        )}
      </Formik>

      <Portal>
        <Snackbar
          visible={visible}
          onDismiss={() => setVisible(false)}
          duration={3000}
          action={{
            label: "Cerrar",
            onPress: () => setVisible(false)
          }}
        >
          {mensaje}
        </Snackbar>
      </Portal>
    </>
  );
}
