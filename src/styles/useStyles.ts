import { StyleSheet, useWindowDimensions } from "react-native";
import { breakpoints, colors } from "./theme";

export type Device = "mobile" | "tablet" | "desktop";

/** Tipo de pantalla actual. Cambia al girar el equipo o ajustar la ventana. */
export function useDevice(): Device {
  const { width } = useWindowDimensions();
  if (width >= breakpoints.desktop) return "desktop";
  return width >= breakpoints.tablet ? "tablet" : "mobile";
}

const crearEstilos = (device: Device) => {
  const mobile = device === "mobile";
  const desktop = device === "desktop";
  const gutter = mobile ? 16 : desktop ? 32 : 24;

  return StyleSheet.create({
    // Pantalla
    screen: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      width: "100%",
      maxWidth: 1280,
      alignSelf: "center",
      paddingHorizontal: gutter,
      paddingTop: mobile ? 12 : 24,
      paddingBottom: 12,
    },
    headerLogo: { width: 44, height: 44, borderRadius: 12 },
    headerTitle: { fontSize: mobile ? 22 : 28, fontWeight: "700", color: colors.text },
    headerSubtitle: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
    content: {
      width: "100%",
      maxWidth: 1280,
      alignSelf: "center",
      paddingHorizontal: gutter,
      paddingTop: 8,
      paddingBottom: 40,
      gap: mobile ? 16 : 20,
    },
    flex: { flex: 1, minWidth: 0 },
    row: { flexDirection: "row", alignItems: "center", gap: 8 },
    rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    toolbar: { flexDirection: desktop ? "row" : "column", alignItems: desktop ? "center" : "stretch", gap: 12 },
    actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    actionMain: { flexGrow: 1, flexBasis: mobile ? "100%" : "auto", borderRadius: 12 },
    actionSecondary: { flexGrow: 1, borderRadius: 12, borderColor: colors.borderStrong },
    sectionTitle: { fontSize: 18, fontWeight: "700", color: colors.text },

    // Buscador
    search: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      height: 48,
      paddingHorizontal: 14,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      ...(desktop && { flex: 1 }),
    },
    searchInput: { flex: 1, minWidth: 0, height: "100%", fontSize: 16, color: colors.text, outlineColor: colors.primary },

    // Tarjetas y cifras
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: mobile ? 16 : 20,
    },
    stats: { flexDirection: "row", flexWrap: "wrap", gap: mobile ? 8 : 16 },
    stat: {
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: mobile ? "28%" : 120,
      minWidth: 0,
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: mobile ? 12 : 18,
      paddingHorizontal: mobile ? 12 : 20,
    },
    // Las cifras en pesos necesitan más ancho para no cortarse.
    statMoney: { flexBasis: mobile ? "45%" : 220 },
    statValue: { fontSize: mobile ? 22 : 30, fontWeight: "700", color: colors.primary },
    statLabel: { fontSize: mobile ? 12 : 14, color: colors.textMuted, marginTop: 2 },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
    gridCard: { width: mobile ? "100%" : "49%", gap: 12 },
    cardTitle: { fontSize: 17, fontWeight: "700", color: colors.text },
    muted: { fontSize: 14, color: colors.textMuted },
    body: { fontSize: 15, color: colors.text },
    strong: { fontSize: 15, fontWeight: "600", color: colors.text },
    money: { fontSize: 16, fontWeight: "700", color: colors.primary },
    moneyBig: { fontSize: mobile ? 24 : 28, fontWeight: "700", color: colors.primary },
    divider: { height: 1, backgroundColor: colors.border },
    empty: { alignItems: "center", gap: 12, paddingVertical: 40 },
    centerText: { textAlign: "center" },

    // Tabla (solo pantallas grandes)
    table: {
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    tableHead: { flexDirection: "row", gap: 12, paddingHorizontal: 20, paddingVertical: 14, backgroundColor: "#F4EEE5" },
    tableHeadText: { fontSize: 13, fontWeight: "600", color: colors.textMuted },
    tableRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 20,
      paddingVertical: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },

    // Etiquetas
    pill: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 4,
      minHeight: 32,
      borderRadius: 16,
      paddingHorizontal: 12,
    },
    pillText: { fontSize: 13, fontWeight: "600" },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: {
      fontSize: 12,
      color: colors.primary,
      backgroundColor: colors.primarySoft,
      borderRadius: 10,
      overflow: "hidden",
      paddingHorizontal: 9,
      paddingVertical: 3,
    },
    plazo: { alignSelf: "flex-start", fontSize: 13, fontWeight: "600", borderRadius: 10, overflow: "hidden", paddingHorizontal: 9, paddingVertical: 3 },
    pendientes: { flexDirection: mobile ? "column" : "row", alignItems: mobile ? "stretch" : "flex-start", gap: 12 },
    pendientesGrupo: { ...(!mobile && { flex: 1 }), minWidth: 0 },
    pendiente: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border },
    chipConfeccion: { color: "#7D560F", backgroundColor: "#FBEFD5" },
    selector: { flexDirection: "row", padding: 4, gap: 4, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
    selectorItem: { flexGrow: 1, flexShrink: 1, flexBasis: mobile ? "auto" : 0, minWidth: 0, paddingHorizontal: 4, minHeight: 40, alignItems: "center", justifyContent: "center", borderRadius: 9 },
    selectorActivo: { backgroundColor: colors.primarySoft },
    selectorTexto: { fontSize: mobile ? 13 : 14, fontWeight: "600", color: colors.textMuted },
    opcion: { minHeight: 40, justifyContent: "center", paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.card },
    opcionActiva: { borderColor: colors.primary, backgroundColor: colors.primary },
    opcionActivaTexto: { color: "#FFFFFF", fontWeight: "600" },

    // Ventanas de formulario
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: colors.overlay,
      justifyContent: "center",
      alignItems: "center",
      padding: mobile ? 0 : 24,
    },
    dialog: {
      width: "100%",
      maxWidth: mobile ? undefined : 720,
      height: mobile ? "100%" : undefined,
      maxHeight: "100%",
      backgroundColor: colors.background,
      borderRadius: mobile ? 0 : 20,
      overflow: "hidden",
    },
    dialogHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingLeft: mobile ? 16 : 24,
      paddingRight: 8,
      paddingVertical: 6,
      backgroundColor: colors.card,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    dialogTitle: { flex: 1, fontSize: 20, fontWeight: "700", color: colors.text },
    dialogScroll: { flexGrow: 0, flexShrink: 1 },
    dialogScrollFull: { flex: 1 },
    dialogBody: { padding: mobile ? 16 : 24, gap: 16 },
    dialogFooter: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 12,
      padding: mobile ? 12 : 16,
      backgroundColor: colors.card,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    dialogButton: { borderRadius: 12, ...(mobile && { flex: 1 }) },
    submit: { borderRadius: 12, alignSelf: mobile ? "stretch" : "flex-end" },

    // Campos
    fields: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
    field: { width: "100%", gap: 6 },
    fieldHalf: { width: mobile ? "100%" : "47%", flexGrow: 1, gap: 6 },
    label: { fontSize: 14, fontWeight: "600", color: colors.text },
    input: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      width: "100%",
      height: 48,
      paddingHorizontal: 14,
      fontSize: 16,
      color: colors.text,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      borderRadius: 12,
      outlineColor: colors.primary,
    },
    inputError: { borderColor: colors.error },
    inputDisabled: { backgroundColor: "#F1ECE4" },
    multiline: { height: 88, paddingTop: 12, textAlignVertical: "top" },
    error: { fontSize: 13, color: colors.error },
    sizes: { flexDirection: "row", gap: mobile ? 6 : 10 },
    size: { flex: 1, minWidth: 0, gap: 4 },
    sizeLabel: { fontSize: 13, fontWeight: "600", color: colors.textMuted, textAlign: "center" },
    sizeInput: { paddingHorizontal: 4, textAlign: "center" },
    summary: { backgroundColor: colors.primarySoft, borderRadius: 16, padding: 16, gap: 4 },

    // Selector de opciones
    options: {
      width: mobile ? "92%" : 420,
      maxHeight: "70%",
      backgroundColor: colors.card,
      borderRadius: 16,
      overflow: "hidden",
    },
    option: { minHeight: 48, justifyContent: "center", paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: colors.border },

    // Inicio de sesión
    login: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 16 },
    loginCard: { width: "100%", maxWidth: 420, gap: 16 },
    loginLogo: { width: 112, height: 112, borderRadius: 24, alignSelf: "center" },

    // Detalle del lote
    columns: { flexDirection: desktop ? "row" : "column", alignItems: desktop ? "flex-start" : "stretch", gap: 16 },
    columnMain: { ...(desktop && { flex: 3 }), minWidth: 0, gap: 16 },
    columnSide: { ...(desktop && { flex: 2 }), minWidth: 0, gap: 16 },
    info: { width: "46%", flexGrow: 1, gap: 2 },
    sizeBox: { flex: 1, minWidth: 0, alignItems: "center", paddingVertical: 8, borderRadius: 10, backgroundColor: colors.background },
  });
};

const cache: Partial<Record<Device, ReturnType<typeof crearEstilos>>> = {};

export default function useStyles() {
  const device = useDevice();
  return (cache[device] ??= crearEstilos(device));
}
