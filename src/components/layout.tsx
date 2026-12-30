import React, { useEffect, useRef } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { IconButton } from "react-native-paper";
import { useNavigation, useRoute } from "@react-navigation/native";
import { signOut } from "firebase/auth";
import { auth } from "../firebase/auth";
import { esCuentaDePrueba } from "../firebase/colecciones";
import { colors } from "../styles/theme";
import useStyles from "../styles/useStyles";
import { useBarra } from "./barra";
import { objetivos, useGuia } from "./guia";

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  children: React.ReactNode;
};

export default function Layout({ title, subtitle, onBack, right, children }: Props) {
  const styles = useStyles();
  const { oculta, alternar } = useBarra();
  const { activa, abrir } = useGuia();
  const navigation = useNavigation<any>();
  const enInicio = useRoute().name === "DashBoard";
  const scroll = useRef<ScrollView>(null);

  // La guía señala botones que están arriba en Inicio.
  useEffect(() => {
    if (activa && enInicio) scroll.current?.scrollTo({ y: 0, animated: false });
  }, [activa, enInicio]);

  const verGuia = () => {
    navigation.navigate("DashBoard");
    abrir();
  };

  return (
    <SafeAreaView style={styles.screen} edges={onBack ? ["top", "left", "right", "bottom"] : ["top", "left", "right"]}>
      <View style={styles.header}>
        {onBack ? (
          <IconButton icon="arrow-left" accessibilityLabel="Volver" onPress={onBack} style={{ margin: 0 }} />
        ) : (
          <>
            <IconButton
              icon={oculta ? "menu" : "menu-open"}
              accessibilityLabel={oculta ? "Mostrar barra" : "Ocultar barra"}
              onPress={alternar}
              style={{ margin: 0, marginRight: -8 }}
            />
            <Image source={require("../../assets/Logo.png")} style={styles.headerLogo} />
          </>
        )}
        <View style={styles.flex}>
          <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
          {esCuentaDePrueba() ? <Text style={[styles.headerSubtitle, { color: colors.error }]}>Cuenta de prueba</Text> : null}
          {subtitle ? <Text style={styles.headerSubtitle} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {right}
        {onBack ? null : (
          <>
            <IconButton
              ref={enInicio ? objetivos.ayuda : undefined}
              icon="help-circle-outline"
              accessibilityLabel="Ver la guía"
              iconColor={colors.textMuted}
              onPress={verGuia}
              style={{ margin: 0, marginRight: -8 }}
            />
            <IconButton icon="logout" accessibilityLabel="Cerrar sesión" iconColor={colors.textMuted} onPress={() => signOut(auth)} style={{ margin: 0 }} />
          </>
        )}
      </View>
      <ScrollView ref={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
