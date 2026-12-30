// src/screens/LoteDetalles.tsx
import React, { useEffect, useState } from "react";
import { Platform, Text, View } from "react-native";
import { Button, Menu } from "react-native-paper";
import { useNavigation, useRoute } from "@react-navigation/native";
import useStyles from "../styles/useStyles";
import Layout from "../components/layout";
import { Dato, EmptyState, EstadoPill, FormDialog, pesos } from "../components/ui";
import EntregasLote from "../components/entregasLote";
import { PlazoEntrega } from "../components/plazoEntrega";
import PagosLote from "../components/pagosLote";
import RegistroLotes from "./registroLotes";
import { onSnapshot } from "firebase/firestore";
import { documento } from "../firebase/colecciones";
import { Lote } from "../types/lote";
import { precioUnitarioDe, sumarTallas, TALLAS } from "../utils/lotes";
import { nombreServicio, servicioDe } from "../utils/servicios";
import { ProcesosPorTipo } from "../components/servicios";
import { compartirFactura, imprimirFactura } from "../services/pdfShiftService";

export default function LoteDetalles() {
  const styles = useStyles();
  const navigation = useNavigation();
  const route = useRoute();
  const [lote, setLote] = useState<(Lote & { procesos?: any[] }) | null>((route.params as any)?.lote ?? null);
  const [editando, setEditando] = useState(false);
  const id = lote?.id;

  // Se mantiene al día con lo que se guarda aquí o en otro equipo.
  useEffect(() => {
    if (!id) return;
    return onSnapshot(
      documento("lotes", id),
      (d) => setLote(d.exists() ? ({ id: d.id, ...d.data() } as Lote) : null),
      (err) => console.error("Error cargando el lote:", err)
    );
  }, [id]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  if (!lote) {
    return (
      <Layout title="Lote" onBack={() => navigation.goBack()}>
        <EmptyState text="No hay datos del lote" />
      </Layout>
    );
  }

  const handleGeneratePDF = async () => {
    setIsGenerating(true);
    setMenuVisible(false);
    try {
      await compartirFactura(lote);
    } catch (error) {
      console.error("Error generando PDF:", error);
      alert("Error al generar el PDF");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateOnly = async () => {
    setIsGenerating(true);
    setMenuVisible(false);
    try {
      await imprimirFactura(lote);
    } catch (error) {
      console.error("Error generando PDF:", error);
      alert("Error al generar el PDF");
    } finally {
      setIsGenerating(false);
    }
  };

  const info = (label: string, value: React.ReactNode) => (
    <View style={styles.info}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.strong}>{value}</Text>
    </View>
  );

  const tallas = (valores: any) => (
    <View style={styles.sizes}>
      {TALLAS.map((talla) => (
        <View key={talla} style={styles.sizeBox}>
          <Text style={styles.sizeLabel}>{talla.toUpperCase()}</Text>
          <Text style={styles.strong}>{Number(valores[talla]) || 0}</Text>
        </View>
      ))}
    </View>
  );

  const colores: any[] = lote.cantidadesPorColor || [];
  const procesos: any[] = lote.procesos || [];

  return (
    <Layout
      title={lote.referenciaLote || "Sin referencia"}
      subtitle={lote.cliente || "Sin cliente"}
      onBack={() => navigation.goBack()}
      right={<EstadoPill estado={lote.estado || "Recibido"} />}
    >
      <View style={styles.columns}>
        <View style={styles.columnMain}>
          <View style={[styles.card, styles.grid]}>
            {info("Servicio", nombreServicio(lote))}
            {info("Tipo de prenda", lote.tipoPrenda || "Sin tipo")}
            {info("Ref. prenda", lote.referenciaPrenda || "Sin ref.")}
            {info("Entrada", lote.fechaEntrada || "Sin fecha")}
            {info("Salida", lote.fechaSalida || "Sin fecha")}
            <View style={styles.info}>
              <Text style={styles.muted}>Entrega prometida</Text>
              <Text style={styles.strong}>{lote.fechaPrometida || "Sin fecha"}</Text>
              <PlazoEntrega lote={lote} />
            </View>
          </View>

          {lote.procesosPrenda?.length ? (
            <View style={[styles.card, { gap: 12 }]}>
              <Text style={styles.sectionTitle}>Procesos de la prenda</Text>
              <ProcesosPorTipo procesos={lote.procesosPrenda} />
            </View>
          ) : null}

          {colores.length > 0 ? (
            <View style={[styles.card, { gap: 16 }]}>
              <Text style={styles.sectionTitle}>Cantidades por color</Text>
              {colores.map((color, index) => (
                <View key={index} style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.strong}>{color.nombreColor}</Text>
                    <Text style={styles.muted}>
                      {sumarTallas(color)} prendas
                    </Text>
                  </View>
                  {tallas(color)}
                </View>
              ))}
            </View>
          ) : (
            <View style={[styles.card, { gap: 16 }]}>
              <Text style={styles.sectionTitle}>Cantidades por talla</Text>
              {tallas(lote)}
            </View>
          )}
          <EntregasLote lote={lote} />
        </View>

        <View style={styles.columnSide}>
          <View style={[styles.card, { gap: 14 }]}>
            <Text style={styles.sectionTitle}>Resumen</Text>
            <Dato label="Colores">{lote.colores || 0}</Dato>
            <Dato label="Total de prendas">{lote.totalPrendas || 0}</Dato>
            {servicioDe(lote) === "Ambos" ? (
              <>
                <Dato label="Confección por prenda">{pesos(lote.precioConfeccion)}</Dato>
                <Dato label="Terminación por prenda">{pesos(lote.precioTerminacion)}</Dato>
              </>
            ) : null}
            <Dato label="Precio por prenda">{pesos(precioUnitarioDe(lote))}</Dato>
            {lote.descuento ? <Dato label="Descuento">{`-${pesos(lote.descuento)}`}</Dato> : null}
            {procesos.map((proceso, index) => (
              <View key={index} style={styles.rowBetween}>
                <Text style={[styles.muted, styles.flex]}>
                  {proceso.nombre}
                  {proceso.proveedor ? ` · ${proceso.proveedor}` : ""}
                </Text>
                <Text style={styles.strong}>{pesos(proceso.costo)}</Text>
              </View>
            ))}
            {procesos.length > 0 && (
              <View style={styles.rowBetween}>
                <Text style={styles.strong}>Subtotal procesos</Text>
                <Text style={styles.strong}>
                  {pesos(procesos.reduce((suma, p) => suma + (Number(p.costo) || 0), 0))}
                </Text>
              </View>
            )}
            <View style={styles.divider} />
            <View style={styles.rowBetween}>
              <Text style={styles.strong}>Total del lote</Text>
              <Text style={styles.moneyBig}>{pesos(lote.totalLote)}</Text>
            </View>
            <Menu
              visible={menuVisible}
              onDismiss={() => setMenuVisible(false)}
              anchor={
                <Button
                  mode="contained"
                  icon="file-pdf-box"
                  style={{ borderRadius: 12 }}
                  loading={isGenerating}
                  disabled={isGenerating}
                  onPress={() => (Platform.OS === "web" ? handleGenerateOnly() : setMenuVisible(true))}
                >
                  Generar factura
                </Button>
              }
            >
              <Menu.Item onPress={handleGeneratePDF} title="Compartir PDF" leadingIcon="share-variant" />
              <Menu.Item onPress={handleGenerateOnly} title="Imprimir o guardar" leadingIcon="printer" />
            </Menu>
            <Button mode="outlined" icon="pencil-outline" style={{ borderRadius: 12 }} onPress={() => setEditando(true)}>
              Editar lote
            </Button>
          </View>

          <PagosLote lote={lote} />

          {lote.insumos ? (
            <View style={[styles.card, { gap: 8 }]}>
              <Text style={styles.sectionTitle}>Insumos</Text>
              <Text style={styles.body}>{lote.insumos}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <FormDialog visible={editando} title="Editar lote" onClose={() => setEditando(false)}>
        {editando && <RegistroLotes lote={lote} onSuccess={() => setEditando(false)} />}
      </FormDialog>
    </Layout>
  );
}
