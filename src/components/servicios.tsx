// Piezas para elegir el servicio y los procesos de una prenda.
import React from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Button } from "react-native-paper";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { FiltroServicio, mismoProceso, PROCESOS_SUGERIDOS, ProcesoPrenda, Servicio, SERVICIOS } from "../utils/servicios";

function Selector<T extends string>({ opciones, value, onChange }: { opciones: readonly T[]; value: T; onChange: (v: T) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.selector} accessibilityRole="radiogroup">
      {opciones.map((o) => (
        <TouchableOpacity
          key={o}
          style={[styles.selectorItem, o === value && styles.selectorActivo]}
          onPress={() => onChange(o)}
          accessibilityRole="radio"
          accessibilityState={{ checked: o === value }}
          aria-checked={o === value}
          accessibilityLabel={o}
        >
          <Text style={[styles.selectorTexto, o === value && { color: colors.primary }]} numberOfLines={1}>{o}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export const ServicioInput = (props: { value: Servicio; onChange: (s: Servicio) => void }) => <Selector opciones={SERVICIOS} {...props} />;

const FILTROS: readonly FiltroServicio[] = ["Todos", ...SERVICIOS];

export const ServicioFiltro = (props: { value: FiltroServicio; onChange: (s: FiltroServicio) => void }) => <Selector opciones={FILTROS} {...props} />;

/** Procesos de una prenda en etiquetas: verde para terminación, dorado para confección. */
export function ProcesosChips({ procesos }: { procesos: ProcesoPrenda[] }) {
  const styles = useStyles();
  return (
    <View style={styles.chips}>
      {procesos.map((p, i) => (
        <Text key={i} style={[styles.chip, p.tipo === "Confección" && styles.chipConfeccion]}>{p.nombre}</Text>
      ))}
    </View>
  );
}

/** Los mismos procesos, separados por tipo. */
export function ProcesosPorTipo({ procesos }: { procesos: ProcesoPrenda[] }) {
  const styles = useStyles();
  return (
    <>
      {[...SERVICIOS].reverse().map((tipo) => {
        const suyos = procesos.filter((p) => p.tipo === tipo);
        return suyos.length ? (
          <View key={tipo} style={{ gap: 6 }}>
            <Text style={styles.muted}>{tipo}</Text>
            <ProcesosChips procesos={suyos} />
          </View>
        ) : null;
      })}
    </>
  );
}

/** Marca los procesos de un tipo. `otro` es el que se está escribiendo. */
export function ProcesosSelector({ tipo, procesos, onChange, otro, onOtro }: {
  tipo: Servicio;
  procesos: ProcesoPrenda[];
  onChange: (procesos: ProcesoPrenda[]) => void;
  otro: string;
  onOtro: (texto: string) => void;
}) {
  const styles = useStyles();
  const elegidos = procesos.filter((p) => p.tipo === tipo).map((p) => p.nombre);
  const opciones = [
    ...PROCESOS_SUGERIDOS[tipo],
    ...elegidos.filter((n) => !PROCESOS_SUGERIDOS[tipo].some((s) => mismoProceso(s, n))),
  ];

  const alternar = (nombre: string, activo: boolean) =>
    onChange(
      activo
        ? procesos.filter((p) => !(p.tipo === tipo && mismoProceso(p.nombre, nombre)))
        : [...procesos, { nombre, tipo }]
    );

  return (
    <View style={[styles.card, { gap: 12 }]}>
      <Text style={styles.strong}>Procesos de {tipo.toLowerCase()}</Text>
      <View style={styles.chips}>
        {opciones.map((nombre) => {
          const activo = elegidos.some((n) => mismoProceso(n, nombre));
          return (
            <TouchableOpacity
              key={nombre}
              style={[styles.opcion, activo && styles.opcionActiva]}
              onPress={() => alternar(nombre, activo)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: activo }}
              aria-checked={activo}
              accessibilityLabel={`${nombre}, ${tipo.toLowerCase()}`}
            >
              <Text style={[styles.body, activo && styles.opcionActivaTexto]}>{nombre}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.flex]}
          placeholder="Otro proceso"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={`Otro proceso de ${tipo.toLowerCase()}`}
          value={otro}
          onChangeText={onOtro}
        />
        <Button
          compact
          icon="plus"
          disabled={!otro.trim()}
          accessibilityLabel={`Agregar proceso de ${tipo.toLowerCase()}`}
          onPress={() => {
            onChange(agregarProceso(procesos, otro, tipo));
            onOtro("");
          }}
        >
          Agregar
        </Button>
      </View>
    </View>
  );
}

/** Agrega un proceso escrito a mano, sin repetirlo. */
export function agregarProceso(procesos: ProcesoPrenda[], texto: string, tipo: Servicio): ProcesoPrenda[] {
  const escrito = texto.trim();
  if (!escrito || procesos.some((p) => p.tipo === tipo && mismoProceso(p.nombre, escrito))) return procesos;
  const nombre = PROCESOS_SUGERIDOS[tipo].find((s) => mismoProceso(s, escrito)) || escrito;
  return [...procesos, { nombre, tipo }];
}
