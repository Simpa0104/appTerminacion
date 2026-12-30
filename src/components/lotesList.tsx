import React from "react";
import { Text, View } from "react-native";
import { Button } from "react-native-paper";
import { Lote } from "../types/lote";
import useStyles from "../styles/useStyles";
import { colors } from "../styles/theme";
import { entregasDe, num, pagosDe, porCobrar } from "../utils/lotes";
import { estadosDe, nombreServicio, servicioDe } from "../utils/servicios";
import { PlazoEntrega } from "./plazoEntrega";
import { Acciones, DataList, EstadoMenu, pesos } from "./ui";

type Props = {
  lotes: Lote[];
  /** En el historial interesa cuándo salió, no el plazo. */
  enHistorial?: boolean;
  onVer: (lote: Lote) => void;
  onEditar?: (lote: Lote) => void;
  onEliminar: (lote: Lote) => void;
  onEstado: (lote: Lote, estado: string) => void;
};

export default function LotesList({ lotes, enHistorial, onVer, onEditar, onEliminar, onEstado }: Props) {
  const styles = useStyles();
  const estado = (l: Lote) => <EstadoMenu estado={l.estado} opciones={estadosDe(servicioDe(l))} onChange={(e) => onEstado(l, e)} />;
  const cobro = (l: Lote) => {
    if (porCobrar(l)) return <Text style={[styles.muted, { color: colors.error }]}>Debe {pesos(porCobrar(l))}</Text>;
    const { abonado, saldo } = pagosDe(l);
    if (!abonado) return null;
    const texto = saldo > 0 ? `Abonó ${pesos(abonado)}` : saldo < 0 ? `A favor ${pesos(-saldo)}` : "Pagado";
    return <Text style={styles.muted}>{texto}</Text>;
  };
  const entrega = (l: Lote) => {
    const { entregadas } = entregasDe(l);
    return entregadas ? `Entregadas ${entregadas} de ${num(l.totalPrendas)}` : "";
  };

  return (
    <DataList
      items={lotes}
      columns={[
        { title: "Ref. lote", flex: 1.2, render: (l) => <Text style={styles.strong}>{l.referenciaLote || "Sin ref."}</Text> },
        { title: "Cliente", flex: 1.7, render: (l) => l.cliente || "Sin cliente" },
        {
          title: enHistorial ? "Salida" : "Entrega",
          flex: 1.3,
          render: (l) => (enHistorial ? l.fechaSalida || "Sin fecha" : <View style={{ gap: 4 }}><Text style={styles.body}>{l.fechaPrometida || "Sin fecha"}</Text><PlazoEntrega lote={l} /></View>),
        },
        { title: "Prenda", flex: 1, render: (l) => <View><Text style={styles.body}>{l.tipoPrenda || "Sin tipo"}</Text><Text style={styles.muted}>{nombreServicio(l)}</Text></View> },
        {
          title: "Cantidad",
          flex: 1.1,
          render: (l) => (
            <View>
              <Text style={styles.body}>{l.totalPrendas || 0}</Text>
              {entrega(l) ? <Text style={styles.muted}>{entrega(l)}</Text> : null}
            </View>
          ),
        },
        { title: "Total", flex: 1.2, render: (l) => <View><Text style={styles.money}>{pesos(l.totalLote)}</Text>{cobro(l)}</View> },
        { title: "Estado", flex: 1.4, render: estado },
        {
          title: "Acciones",
          flex: onEditar ? 1.4 : 1,
          render: (l) => <Acciones onVer={() => onVer(l)} onEditar={onEditar && (() => onEditar(l))} onEliminar={() => onEliminar(l)} />,
        },
      ]}
      renderCard={(l) => (
        <>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, styles.flex]} numberOfLines={1}>{l.referenciaLote || "Sin ref."}</Text>
            {estado(l)}
          </View>
          <View style={{ gap: 2 }}>
            <Text style={styles.body} numberOfLines={1}>{l.cliente || "Sin cliente"}</Text>
            <Text style={styles.muted}>{nombreServicio(l)} · {l.tipoPrenda || "Sin tipo"} · {l.totalPrendas || 0} prendas</Text>
            <Text style={styles.muted}>
              {enHistorial ? `Salida: ${l.fechaSalida || "sin fecha"}` : `Entrega: ${l.fechaPrometida || "sin fecha"}`}
            </Text>
            {entrega(l) ? <Text style={styles.muted}>{entrega(l)}</Text> : null}
            <PlazoEntrega lote={l} />
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Text style={styles.money}>{pesos(l.totalLote)}</Text>
              {cobro(l)}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Button compact onPress={() => onVer(l)}>Ver</Button>
              <Acciones onEditar={onEditar && (() => onEditar(l))} onEliminar={() => onEliminar(l)} />
            </View>
          </View>
        </>
      )}
    />
  );
}
