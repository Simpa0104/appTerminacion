import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Provider as PaperProvider, DefaultTheme } from "react-native-paper";
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "./src/styles/theme";
import { useDevice } from "./src/styles/useStyles";
import DashBoard from "./src/screens/dashBoard";
import LoteDetalles from "./src/screens/LoteDetalles";
import HistorialPrendas from "./src/screens/historialPrendas";
import HistorialLotes from "./src/screens/historialLotes";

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

function TabNavigator() {
  const desktop = useDevice() === "desktop";
  const { bottom } = useSafeAreaInsets();
  return (
    <Tab.Navigator
      id={undefined}
      screenOptions={{
        headerShown: false,
        tabBarPosition: desktop ? "left" : "bottom",
        tabBarActiveTintColor: colors.primary,
        tabBarActiveBackgroundColor: desktop ? colors.primarySoft : "transparent",
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: desktop ? 15 : 12, fontWeight: "600" },
        tabBarStyle: { backgroundColor: colors.card, borderColor: colors.border, ...(desktop ? { paddingTop: 24 } : { height: 60 + bottom }) },
      }}
    >
      <Tab.Screen name="DashBoard" component={DashBoard} options={{ title: "Inicio", tabBarIcon: icono("home-outline") }} />
      <Tab.Screen name="HistorialPrendas" component={HistorialPrendas} options={{ title: "Prendas", tabBarIcon: icono("tshirt-crew-outline") }} />
      <Tab.Screen name="HistorialLotes" component={HistorialLotes} options={{ title: "Historial", tabBarIcon: icono("clipboard-check-outline") }} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <PaperProvider theme={paperTheme}>
          <NavigationContainer>
            <Stack.Navigator id={undefined} screenOptions={{ headerShown: false }}>
              <Stack.Screen name="MainTabs" component={TabNavigator} />
              <Stack.Screen name="LoteDetalles" component={LoteDetalles} />
            </Stack.Navigator>
          </NavigationContainer>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
