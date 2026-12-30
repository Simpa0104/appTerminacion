// Guía corta que aparece la primera vez que una cuenta entra en este equipo.
import React, { createContext, createRef, RefObject, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Modal, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Button, Icon, Portal } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { auth } from "../firebase/auth";
import { colors } from "../styles/theme";
import useStyles from "../styles/useStyles";

/** Botones que la guía señala. Cada pantalla le pone su ref al suyo. */
export const objetivos = {
  cliente: createRef<View>(),
  prenda: createRef<View>(),
  lote: createRef<View>(),
  operarias: createRef<View>(),
  resumen: createRef<View>(),
  ayuda: createRef<View>(),
};

type Paso = { icono: string; titulo: string; texto: string; objetivo?: RefObject<View | null> };

// Sin nombre ni logo de la empresa: pueden cambiar.
const PASOS: Paso[] = [
  {
    icono: "hand-wave-outline",
    titulo: "Te damos la bienvenida",
    texto: "Aquí llevas la cuenta de tus lotes: qué recibes, qué entregas y cuánto te deben. Te mostramos lo básico en un minuto.",
  },
  {
    icono: "account-plus-outline",
    titulo: "Primero, el cliente",
    texto: "Anota aquí a la persona o empresa que te da el trabajo. Solo se hace una vez.",
    objetivo: objetivos.cliente,
  },
  {
    icono: "tshirt-crew-outline",
    titulo: "Después, la prenda",
    texto: "Escribe la referencia, sus procesos y cuánto cobras por cada prenda. El precio se pone solo cuando registres un lote.",
    objetivo: objetivos.prenda,
  },
  {
    icono: "plus",
    titulo: "Ahora sí, el lote",
    texto: "Elige el cliente y la prenda, y escribe cuántas llegaron de cada talla. La app calcula el total.",
    objetivo: objetivos.lote,
  },
  {
    icono: "clipboard-check-outline",
    titulo: "Sigue cada lote",
    texto: "Tus lotes aparecen en Inicio. Abre uno para anotar entregas y pagos, o para sacar la factura. Al terminarlo, cambia su estado a Completado y pasa a Historial.",
  },
  {
    icono: "content-cut",
    titulo: "Si trabajas con operarias",
    texto: "Anota aquí lo que hace cada una y lo que le pagas. Así sabes cuánto le debes.",
    objetivo: objetivos.operarias,
  },
  {
    icono: "chart-box-outline",
    titulo: "Mira cómo va el mes",
    texto: "En Resumen ves cuánto facturaste, cuánto te pagaron y cuánto te deben.",
    objetivo: objetivos.resumen,
  },
  {
    icono: "help-circle-outline",
    titulo: "¿Se te olvidó algo?",
    texto: "Toca este botón y te mostramos la guía otra vez.",
    objetivo: objetivos.ayuda,
  },
];

const GuiaContext = createContext({ activa: false, abrir: () => {} });

export const useGuia = () => useContext(GuiaContext);

export function GuiaProvider({ children }: { children: React.ReactNode }) {
  const [activa, setActiva] = useState(false);
  const clave = `guiaVista:${auth.currentUser?.uid}`;

  useEffect(() => {
    AsyncStorage.getItem(clave).then((vista) => !vista && setActiva(true)).catch(() => {});
  }, [clave]);

  const abrir = useCallback(() => setActiva(true), []);
  const cerrar = useCallback(() => {
    setActiva(false);
    AsyncStorage.setItem(clave, "si").catch(() => {});
  }, [clave]);
  const valor = useMemo(() => ({ activa, abrir }), [activa, abrir]);

  return (
    <GuiaContext.Provider value={valor}>
      {children}
      {activa ? <Guia onClose={cerrar} /> : null}
    </GuiaContext.Provider>
  );
}

type Caja = { x: number; y: number; ancho: number; alto: number };

const medir = (vista: View) =>
  new Promise<Caja>((listo) => vista.measureInWindow((x, y, ancho, alto) => listo({ x, y, ancho, alto })));

const AIRE = 6;
const MARGEN = 16;
const FLECHA = 16;

function Guia({ onClose }: { onClose: () => void }) {
  const styles = useStyles();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [indice, setIndice] = useState(0);
  const [fondo, setFondo] = useState({ ancho: 0, alto: 0 });
  // undefined: todavía se está midiendo. null: el mensaje va en el centro.
  const [hueco, setHueco] = useState<Caja | null | undefined>(null);
  const capa = useRef<View>(null);
  const paso = PASOS[indice];
  const ultimo = indice === PASOS.length - 1;

  const irA = (nuevo: number) => {
    setHueco(PASOS[nuevo].objetivo ? undefined : null);
    setIndice(nuevo);
  };

  useEffect(() => {
    let vigente = true;
    const ubicar = async () => {
      const vista = paso.objetivo?.current;
      if (!vista || !capa.current) return setHueco(null);
      const [o, c] = await Promise.all([medir(vista), medir(capa.current)]);
      if (!vigente) return;
      // Recortado a la pantalla: las secciones de la barra llegan hasta el borde.
      const x = Math.max(0, o.x - c.x - AIRE);
      const y = Math.max(0, o.y - c.y - AIRE);
      const caja = {
        x,
        y,
        ancho: Math.min(c.ancho, o.x - c.x + o.ancho + AIRE) - x,
        alto: Math.min(c.alto, o.y - c.y + o.alto + AIRE) - y,
      };
      setHueco(o.ancho > 0 && o.alto > 0 && caja.ancho > 0 && caja.alto > 0 ? caja : null);
    };
    // Espera a que la pantalla se acomode después de girar el equipo.
    const espera = setTimeout(ubicar, 50);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
  }, [paso, width, height, fondo]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (indice > 0) irA(indice - 1);
      else onClose();
      return true;
    });
    return () => sub.remove();
  }, [indice, onClose]);

  const ancho = Math.min(380, fondo.ancho - MARGEN * 2);
  const separacion = FLECHA / 2 + 4;
  const debajo = hueco ? hueco.y + hueco.alto / 2 < fondo.alto / 2 : true;
  const centro = hueco ? hueco.x + hueco.ancho / 2 : 0;
  const izquierda = Math.max(MARGEN, Math.min(centro - ancho / 2, fondo.ancho - ancho - MARGEN));
  const posicion = !hueco
    ? { maxHeight: fondo.alto - insets.top - insets.bottom - MARGEN * 2 }
    : debajo
      ? { position: "absolute" as const, left: izquierda, top: hueco.y + hueco.alto + separacion, maxHeight: fondo.alto - insets.bottom - hueco.y - hueco.alto - separacion - MARGEN }
      : { position: "absolute" as const, left: izquierda, bottom: fondo.alto - hueco.y + separacion, maxHeight: hueco.y - insets.top - separacion - MARGEN };

  const contenido = (
    <View
      ref={capa}
      style={StyleSheet.absoluteFill}
      accessibilityViewIsModal
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setFondo((f) => (f.ancho === w && f.alto === h ? f : { ancho: w, alto: h }));
      }}
    >
      {hueco ? (
        <>
          <View style={[propios.sombra, { top: 0, left: 0, right: 0, height: Math.max(0, hueco.y) }]} />
          <View style={[propios.sombra, { top: hueco.y + hueco.alto, left: 0, right: 0, bottom: 0 }]} />
          <View style={[propios.sombra, { top: hueco.y, height: hueco.alto, left: 0, width: Math.max(0, hueco.x) }]} />
          <View style={[propios.sombra, { top: hueco.y, height: hueco.alto, left: hueco.x + hueco.ancho, right: 0 }]} />
          {/* Tapa el botón señalado para que no se abra durante la guía. */}
          <View style={[propios.borde, { left: hueco.x, top: hueco.y, width: hueco.ancho, height: hueco.alto }]} onStartShouldSetResponder={() => true} />
        </>
      ) : (
        <View style={[propios.sombra, StyleSheet.absoluteFill]} />
      )}

      {fondo.ancho && hueco !== undefined ? (
        <View style={hueco ? StyleSheet.absoluteFill : propios.centrado}>
          {hueco ? (
            <View
              style={[
                propios.flecha,
                { left: Math.max(izquierda + 20, Math.min(centro - FLECHA / 2, izquierda + ancho - 20 - FLECHA)) },
                debajo ? { top: hueco.y + hueco.alto + 4 } : { bottom: fondo.alto - hueco.y + 4 },
              ]}
            />
          ) : null}
          <View style={[propios.tarjeta, { width: ancho }, posicion]}>
            <ScrollView style={propios.cuerpo} contentContainerStyle={{ gap: 8 }}>
              <View style={[styles.row, { gap: 12 }]}>
                <View style={propios.icono}><Icon source={paso.icono} size={24} color={colors.primary} /></View>
                <Text style={[styles.sectionTitle, styles.flex]} accessibilityRole="header">{paso.titulo}</Text>
              </View>
              <Text style={propios.texto} accessibilityLiveRegion="polite">{paso.texto}</Text>
            </ScrollView>
            <View style={[styles.rowBetween, { flexWrap: "wrap" }]}>
              <Text style={[styles.muted, { flexShrink: 0 }]} accessibilityLabel={`Mensaje ${indice + 1} de ${PASOS.length}`}>{indice + 1} de {PASOS.length}</Text>
              <View style={[styles.row, { marginLeft: "auto" }]}>
                {ultimo ? null : <Button compact textColor={colors.textMuted} onPress={onClose}>Saltar</Button>}
                {indice > 0 ? <Button compact onPress={() => irA(indice - 1)}>Atrás</Button> : null}
                <Button mode="contained" style={{ borderRadius: 12 }} onPress={() => (ultimo ? onClose() : irA(indice + 1))}>
                  {ultimo ? "Empezar" : "Siguiente"}
                </Button>
              </View>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );

  // En el navegador, Modal mantiene el teclado dentro de la guía y cierra con Escape.
  // En el celular, Portal comparte las coordenadas de la pantalla que se señala.
  return Platform.OS === "web" ? <Modal visible transparent onRequestClose={onClose}>{contenido}</Modal> : <Portal>{contenido}</Portal>;
}

const propios = StyleSheet.create({
  sombra: { position: "absolute", backgroundColor: colors.overlay },
  borde: { position: "absolute", borderWidth: 3, borderColor: colors.accent, borderRadius: 4 },
  centrado: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  flecha: { position: "absolute", width: FLECHA, height: FLECHA, backgroundColor: colors.card, transform: [{ rotate: "45deg" }] },
  tarjeta: { backgroundColor: colors.card, borderRadius: 16, padding: 16, gap: 16 },
  cuerpo: { flexGrow: 0, flexShrink: 1 },
  icono: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft },
  texto: { fontSize: 16, lineHeight: 23, color: colors.text },
});
