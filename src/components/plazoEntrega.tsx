// Avisos de la fecha prometida: lotes atrasados y próximos a entregar.
import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import useStyles from "../styles/useStyles";
import { plazoColors } from "../styles/theme";
import { Lote } from "../types/lote";
import { DIAS_PROXIMOS, diasParaEntrega, entregasPendientes, textoPlazo } from "../utils/lotes";

/** Etiqueta de color con el plazo. No muestra nada si el lote no tiene fecha o ya se entregó. */
export function PlazoEntrega({ lote }: { lote: Lote }) {
  const styles = useStyles();
  const dias = diasParaEntrega(lote);
  if (dias === null) return null;
  const color = dias < 0 ? plazoColors.atrasado : dias <= DIAS_PROXIMOS ? plazoColors.proximo : plazoColors.conTiempo;
  return <Text style={[styles.plazo, { color: color.text, backgroundColor: color.bg }]}>{textoPlazo(dias)}</Text>;
}

export default function EntregasPendientes({ lotes, onVer }: { lotes: Lote[]; onVer: (lote: Lote) => void }) {
  const styles = useStyles();
  const { atrasados, proximos } = entregasPendientes(lotes);
  if (!atrasados.length && !proximos.length) return null;

  const grupo = (titulo: string, lista: typeof atrasados, vacio: string) => (
    <View style={[styles.card, styles.pendientesGrupo, { gap: 8 }]}>
      <Text style={styles.cardTitle}>{titulo} ({lista.length})</Text>
      {lista.length ? null : <Text style={styles.muted}>{vacio}</Text>}
      {lista.map(({ lote }) => (
        <TouchableOpacity
          key={lote.id}
          style={styles.pendiente}
          onPress={() => onVer(lote)}
          accessibilityRole="button"
          accessibilityLabel={`Ver lote ${lote.referenciaLote || "sin referencia"}`}
        >
          <View style={styles.flex}>
            <Text style={styles.strong} numberOfLines={1}>{lote.referenciaLote || "Sin ref."}</Text>
            <Text style={styles.muted} numberOfLines={1}>{lote.fechaPrometida} · {lote.cliente || "Sin cliente"}</Text>
          </View>
          <View><PlazoEntrega lote={lote} /></View>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={styles.pendientes}>
      {grupo("Atrasados", atrasados, "Ningún lote está atrasado")}
      {grupo(`Próximos ${DIAS_PROXIMOS} días`, proximos, "No hay entregas en estos días")}
    </View>
  );
}
