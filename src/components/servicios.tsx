// Piezas para elegir el servicio y los procesos de una prenda.
import React from "react";
import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Button } from "react-native-paper";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { FiltroServicio, mismoProceso, ProcesoPrenda, Servicio, SERVICIOS, TipoProceso } from "../utils/servicios";

export function Selector<T extends string>({ opciones, value, onChange }: { opciones: readonly T[]; value: T; onChange: (v: T) => void }) {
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

const TIPOS: TipoProceso[] = ["Confección", "Terminación"];

/** Los mismos procesos, separados por tipo. */
export function ProcesosPorTipo({ procesos }: { procesos: ProcesoPrenda[] }) {
  const styles = useStyles();
  return (
    <>
      {TIPOS.map((tipo) => {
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

/** Escribe los procesos de un tipo. `usados` son los de otras prendas y `otro` el que se está escribiendo. */
export function ProcesosSelector({ tipo, usados, procesos, onChange, otro, onOtro }: {
  tipo: TipoProceso;
  usados: string[];
  procesos: ProcesoPrenda[];
  onChange: (procesos: ProcesoPrenda[]) => void;
  otro: string;
  onOtro: (texto: string) => void;
}) {
  const styles = useStyles();
  const elegidos = procesos.filter((p) => p.tipo === tipo).map((p) => p.nombre);
  const opciones = [...usados, ...elegidos.filter((n) => !usados.some((u) => mismoProceso(u, n)))];
  const agregar = () => {
    onChange(agregarProceso(procesos, otro, tipo));
    onOtro("");
  };

  const alternar = (nombre: string, activo: boolean) =>
    onChange(
      activo
        ? procesos.filter((p) => !(p.tipo === tipo && mismoProceso(p.nombre, nombre)))
        : [...procesos, { nombre, tipo }]
    );

  return (
    <View style={[styles.card, { gap: 12 }]}>
      <Text style={styles.strong}>Procesos de {tipo.toLowerCase()}</Text>
      {opciones.length ? <View style={styles.chips}>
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
      </View> : null}
      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.flex]}
          placeholder="Escribe un proceso"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={`Proceso de ${tipo.toLowerCase()}`}
          value={otro}
          onChangeText={onOtro}
          onSubmitEditing={agregar}
          submitBehavior="submit"
        />
        <Button
          compact
          icon="plus"
          disabled={!otro.trim()}
          accessibilityLabel={`Agregar proceso de ${tipo.toLowerCase()}`}
          onPress={agregar}
        >
          Agregar
        </Button>
      </View>
    </View>
  );
}

/** Agrega un proceso escrito a mano, sin repetirlo. */
export function agregarProceso(procesos: ProcesoPrenda[], texto: string, tipo: TipoProceso): ProcesoPrenda[] {
  const nombre = texto.trim();
  if (!nombre || procesos.some((p) => p.tipo === tipo && mismoProceso(p.nombre, nombre))) return procesos;
  return [...procesos, { nombre, tipo }];
}
