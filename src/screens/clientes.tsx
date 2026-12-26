// Formulario para crear o editar un cliente.
import React, { useState } from "react";
import { Text, View } from "react-native";
import { Button } from "react-native-paper";
import { useFormik } from "formik";
import * as Yup from "yup";
import useStyles from "../styles/useStyles";
import { Field } from "../components/ui";
import { DatosCliente, guardarCliente, NombreRepetido } from "../services/clientesService";

const requerido = Yup.string().trim().required("Requerido");

const validationSchema = Yup.object().shape({
  nombreCliente: requerido,
  empresa: requerido,
  celular: requerido,
  nit: requerido,
  direccionEmpresa: requerido,
  ciudadEmpresa: requerido,
});

const CAMPOS: { key: keyof DatosCliente; label: string; placeholder: string; keyboardType?: "phone-pad" | "numeric" }[] = [
  { key: "nombreCliente", label: "Nombre del cliente", placeholder: "Nombre del cliente" },
  { key: "empresa", label: "Empresa", placeholder: "Nombre de la empresa" },
  { key: "celular", label: "Celular", placeholder: "3001234567", keyboardType: "phone-pad" },
  { key: "nit", label: "NIT", placeholder: "900123456-7", keyboardType: "numeric" },
  { key: "direccionEmpresa", label: "Dirección de la empresa", placeholder: "Calle 123 #45-67" },
  { key: "ciudadEmpresa", label: "Ciudad", placeholder: "Medellín" },
];

export default function Clientes({ cliente, onSuccess }: { cliente?: any; onSuccess?: () => void }) {
  const styles = useStyles();
  const [error, setError] = useState("");

  const form = useFormik<DatosCliente>({
    initialValues: Object.fromEntries(CAMPOS.map((c) => [c.key, String(cliente?.[c.key] ?? "")])) as unknown as DatosCliente,
    validationSchema,
    onSubmit: async (values) => {
      setError("");
      try {
        await guardarCliente(values, cliente);
        onSuccess?.();
      } catch (err) {
        if (err instanceof NombreRepetido) return setError(err.message);
        console.error("Error guardando cliente:", err);
        setError("No se pudo guardar el cliente. Revisa tu conexión.");
      }
    },
  });

  return (
    <View style={{ gap: 20 }}>
      <View style={styles.fields}>
        {CAMPOS.map((c) => (
          <Field
            key={c.key}
            half
            label={c.label}
            placeholder={c.placeholder}
            keyboardType={c.keyboardType}
            value={form.values[c.key]}
            onChangeText={form.handleChange(c.key)}
            onBlur={form.handleBlur(c.key)}
            error={form.touched[c.key] && form.errors[c.key]}
          />
        ))}
      </View>
      {cliente ? <Text style={styles.muted}>Si cambias el nombre, también cambia en todos sus lotes.</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button
        mode="contained"
        style={styles.submit}
        loading={form.isSubmitting}
        disabled={form.isSubmitting}
        onPress={() => form.handleSubmit()}
      >
        {cliente ? "Guardar cambios" : "Guardar cliente"}
      </Button>
    </View>
  );
}
