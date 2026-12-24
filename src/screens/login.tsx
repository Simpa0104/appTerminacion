import React, { useState } from "react";
import { Image, KeyboardAvoidingView, ScrollView, Text, View } from "react-native";
import { Button } from "react-native-paper";
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase/auth";
import { Field } from "../components/ui";
import useStyles from "../styles/useStyles";

const MENSAJES: Record<string, string> = {
  "auth/invalid-credential": "El correo o la contraseña no son correctos.",
  "auth/wrong-password": "El correo o la contraseña no son correctos.",
  "auth/user-not-found": "El correo o la contraseña no son correctos.",
  "auth/invalid-email": "Escribe un correo válido.",
  "auth/user-disabled": "Esta cuenta está desactivada.",
  "auth/too-many-requests": "Demasiados intentos. Espera unos minutos y vuelve a probar.",
  "auth/network-request-failed": "No hay conexión a internet.",
};

export default function Login() {
  const styles = useStyles();
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [cargando, setCargando] = useState(false);

  const ejecutar = async (accion: () => Promise<unknown>) => {
    setError("");
    setAviso("");
    setCargando(true);
    try {
      await accion();
    } catch (e: any) {
      setError(MENSAJES[e?.code] ?? "No se pudo completar. Inténtalo de nuevo.");
    } finally {
      setCargando(false);
    }
  };

  const entrar = () => {
    if (cargando) return;
    if (!correo.trim() || !clave) {
      setAviso("");
      setError("Escribe tu correo y tu contraseña.");
      return;
    }
    ejecutar(() => signInWithEmailAndPassword(auth, correo.trim(), clave));
  };

  const recuperar = () => {
    if (!correo.trim()) {
      setAviso("");
      setError("Escribe tu correo para enviarte el enlace.");
      return;
    }
    ejecutar(async () => {
      await sendPasswordResetEmail(auth, correo.trim());
      setAviso("Si el correo tiene una cuenta, te llegará un enlace para cambiar la contraseña.");
    });
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.login} keyboardShouldPersistTaps="handled">
        <View style={[styles.card, styles.loginCard]}>
          <Image source={require("../../assets/Logo.png")} style={styles.loginLogo} accessibilityLabel="Mary Terminación" />
          <Text style={[styles.headerTitle, styles.centerText]}>Iniciar sesión</Text>
          <Field
            label="Correo"
            value={correo}
            onChangeText={setCorreo}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
          />
          <Field
            label="Contraseña"
            value={clave}
            onChangeText={setClave}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            onSubmitEditing={entrar}
          />
          {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
          {aviso ? <Text style={styles.muted}>{aviso}</Text> : null}
          <Button mode="contained" style={{ borderRadius: 12 }} loading={cargando} disabled={cargando} onPress={entrar}>
            Entrar
          </Button>
          <Button disabled={cargando} onPress={recuperar}>Olvidé mi contraseña</Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
