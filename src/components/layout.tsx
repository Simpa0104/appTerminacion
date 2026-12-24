import React from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { IconButton } from "react-native-paper";
import { signOut } from "firebase/auth";
import { auth } from "../firebase/auth";
import { colors } from "../styles/theme";
import useStyles from "../styles/useStyles";

type Props = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
  children: React.ReactNode;
};

export default function Layout({ title, subtitle, onBack, right, children }: Props) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.screen} edges={onBack ? ["top", "left", "right", "bottom"] : ["top", "left", "right"]}>
      <View style={styles.header}>
        {onBack ? (
          <IconButton icon="arrow-left" accessibilityLabel="Volver" onPress={onBack} style={{ margin: 0 }} />
        ) : (
          <Image source={require("../../assets/Logo.png")} style={styles.headerLogo} />
        )}
        <View style={styles.flex}>
          <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={styles.headerSubtitle} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {right}
        {onBack ? null : (
          <IconButton icon="logout" accessibilityLabel="Cerrar sesión" iconColor={colors.textMuted} onPress={() => signOut(auth)} style={{ margin: 0 }} />
        )}
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
