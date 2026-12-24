// Celular: la sesión se guarda en el equipo para no pedir la clave cada vez.
import AsyncStorage from "@react-native-async-storage/async-storage";
// @ts-expect-error Existe en la versión para celular, pero los tipos generales de Firebase no la incluyen.
import { getReactNativePersistence, initializeAuth } from "firebase/auth";
import { app } from "./firebaseConfig";

export const auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
