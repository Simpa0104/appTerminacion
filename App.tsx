import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { onAuthStateChanged, User } from "firebase/auth";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { BottomTabBarButtonProps, createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { PlatformPressable } from "@react-navigation/elements";
import { Provider as PaperProvider, DefaultTheme } from "react-native-paper";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "./src/styles/theme";
import { useDevice } from "./src/styles/useStyles";
import { auth } from "./src/firebase/auth";
import Login from "./src/screens/login";
import DashBoard from "./src/screens/dashBoard";
import LoteDetalles from "./src/screens/LoteDetalles";
import HistorialPrendas from "./src/screens/historialPrendas";
import HistorialLotes from "./src/screens/historialLotes";
import ListaClientes from "./src/screens/listaClientes";
import Resumen from "./src/screens/resumen";
import Operarias from "./src/screens/operarias";
import OperariaDetalles from "./src/screens/operariaDetalles";
import { BarraProvider, useBarra } from "./src/components/barra";
import { GuiaProvider, objetivos, useGuia } from "./src/components/guia";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const paperTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    onPrimary: "#FFFFFF",
    background: colors.background,
    surface: colors.card,
    onSurface: colors.text,
    onSurfaceVariant: colors.textMuted,
    outline: colors.borderStrong,
    error: colors.error,
    elevation: { ...DefaultTheme.colors.elevation, level2: colors.card, level3: colors.card },
  },
};

const icono = (name: React.ComponentProps<typeof MaterialCommunityIcons>["name"]) =>
  ({ color, size }: { color: string; size: number }) => <MaterialCommunityIcons name={name} color={color} size={size} />;

/** Deja que la guía de bienvenida señale este botón de la barra. */
const botonGuia = (objetivo: React.RefObject<View | null>) =>
  (props: BottomTabBarButtonProps) => <PlatformPressable {...props} ref={objetivo as React.Ref<any>} />;
const botonOperarias = botonGuia(objetivos.operarias);
const botonResumen = botonGuia(objetivos.resumen);

function TabNavigator() {
  const desktop = useDevice() === "desktop";
  const { bottom } = useSafeAreaInsets();
  const { activa } = useGuia();
  // La guía señala secciones de la barra, así que la muestra mientras está abierta.
  const oculta = useBarra().oculta && !activa;
  return (
    <Tab.Navigator
      id={undefined}
      screenOptions={{
        headerShown: false,
        tabBarPosition: desktop ? "left" : "bottom",
        tabBarActiveTintColor: colors.primary,
        tabBarActiveBackgroundColor: desktop ? colors.primarySoft : "transparent",
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontWeight: "600", ...(desktop ? { fontSize: 15 } : { fontSize: 11, maxWidth: "120%" }) },
        // Seis secciones tienen que caber en un celular angosto.
        tabBarItemStyle: desktop ? undefined : { paddingHorizontal: 0 },
        tabBarStyle: { backgroundColor: colors.card, borderColor: colors.border, ...(desktop ? { paddingTop: 24, minWidth: 220, width: 220 } : { height: 60 + bottom }), ...(oculta && { display: "none" }) },
      }}
    >
      <Tab.Screen name="DashBoard" component={DashBoard} options={{ title: "Inicio", tabBarIcon: icono("home-outline") }} />
      <Tab.Screen name="Clientes" component={ListaClientes} options={{ title: "Clientes", tabBarIcon: icono("account-group-outline") }} />
      <Tab.Screen name="HistorialPrendas" component={HistorialPrendas} options={{ title: "Prendas", tabBarIcon: icono("tshirt-crew-outline") }} />
      <Tab.Screen name="HistorialLotes" component={HistorialLotes} options={{ title: "Historial", tabBarIcon: icono("clipboard-check-outline") }} />
      <Tab.Screen name="Operarias" component={Operarias} options={{ title: "Operarias", tabBarIcon: icono("content-cut"), tabBarButton: botonOperarias }} />
      <Tab.Screen name="Resumen" component={Resumen} options={{ title: "Resumen", tabBarIcon: icono("chart-box-outline"), tabBarButton: botonResumen }} />
    </Tab.Navigator>
  );
}

function Contenido() {
  // undefined: todavía se está comprobando si hay una sesión guardada.
  const [usuario, setUsuario] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, setUsuario), []);

  if (usuario === undefined) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (!usuario) return <Login />;
  return (
    <BarraProvider>
      <GuiaProvider>
        <NavigationContainer>
          <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs" component={TabNavigator} />
            <Stack.Screen name="LoteDetalles" component={LoteDetalles} />
            <Stack.Screen name="OperariaDetalles" component={OperariaDetalles} />
          </Stack.Navigator>
        </NavigationContainer>
      </GuiaProvider>
    </BarraProvider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <PaperProvider theme={paperTheme}>
          <Contenido />
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
