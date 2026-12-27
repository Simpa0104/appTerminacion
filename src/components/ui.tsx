// Piezas visuales compartidas por todas las pantallas.
import React, { useEffect, useState } from "react";
import {
  BackHandler,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { ActivityIndicator, Button, Dialog, Icon, IconButton, Menu, Portal } from "react-native-paper";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useStyles, { useDevice } from "../styles/useStyles";
import { breakpoints, colors, estadoColors } from "../styles/theme";
import { aTexto, esFecha, hoy } from "../utils/fechas";
import { limpiarPesos, TALLAS } from "../utils/lotes";

/** Aviso cuando Firebase rechaza la lectura o falla. */
export const ERROR_CARGA = "No se pudieron cargar los datos. Revisa tu conexión y que tu cuenta tenga permiso.";

export const pesos = (valor: unknown) => `$${(Number(valor) || 0).toLocaleString("es-CO")}`;

export function SearchBar({ value, onChangeText, placeholder }: { value: string; onChangeText: (t: string) => void; placeholder: string }) {
  const styles = useStyles();
  return (
    <View style={styles.search}>
      <Icon source="magnify" size={22} color={colors.textMuted} />
      <TextInput
        style={styles.searchInput}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
      />
    </View>
  );
}

export function Stats({ items }: { items: { value: string | number; label: string }[] }) {
  const styles = useStyles();
  return (
    <View style={styles.stats}>
      {items.map((item) => (
        <View key={item.label} style={[styles.stat, String(item.value).startsWith("$") && styles.statMoney]}>
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{item.value}</Text>
          <Text style={styles.statLabel} numberOfLines={1}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

export function EmptyState({ loading, text, children }: { loading?: boolean; text: string; children?: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={[styles.card, styles.empty]}>
      {loading ? <ActivityIndicator /> : null}
      <Text style={[styles.muted, styles.centerText]}>{text}</Text>
      {children}
    </View>
  );
}

export type Columna<T> = { title: string; flex: number; render: (item: T) => React.ReactNode };

/** Tabla en pantallas anchas; tarjetas en las demás. */
export function DataList<T extends { id: string }>({ items, columns, renderCard }: { items: T[]; columns: Columna<T>[]; renderCard: (item: T) => React.ReactNode }) {
  const styles = useStyles();
  if (useWindowDimensions().width < breakpoints.table) {
    return (
      <View style={styles.grid}>
        {items.map((item) => (
          <View key={item.id} style={[styles.card, styles.gridCard]}>{renderCard(item)}</View>
        ))}
      </View>
    );
  }
  return (
    <View style={styles.table}>
      <View style={styles.tableHead}>
        {columns.map((c) => (
          <Text key={c.title} style={[styles.tableHeadText, { flex: c.flex }]}>{c.title}</Text>
        ))}
      </View>
      {items.map((item) => (
        <View key={item.id} style={styles.tableRow}>
          {columns.map((c) => {
            const contenido = c.render(item);
            return (
              <View key={c.title} style={{ flex: c.flex, minWidth: 0 }}>
                {typeof contenido === "string" || typeof contenido === "number" ? (
                  <Text style={styles.body}>{contenido}</Text>
                ) : (
                  contenido
                )}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function EstadoPill({ estado = "Recibido", desplegable = false }: { estado?: string; desplegable?: boolean }) {
  const styles = useStyles();
  const color = estadoColors[estado] ?? estadoColors.Recibido;
  return (
    <View style={[styles.pill, { backgroundColor: color.bg }]}>
      <Text style={[styles.pillText, { color: color.text }]} numberOfLines={1}>{estado}</Text>
      {desplegable ? <Icon source="chevron-down" size={18} color={color.text} /> : null}
    </View>
  );
}

export function EstadoMenu({ estado, onChange }: { estado?: string; onChange: (estado: string) => void }) {
  const [visible, setVisible] = useState(false);
  return (
    <Menu
      visible={visible}
      onDismiss={() => setVisible(false)}
      anchor={
        <TouchableOpacity
          onPress={() => setVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={`Cambiar estado, ahora ${estado || "Recibido"}`}
          hitSlop={8}
        >
          <EstadoPill estado={estado || "Recibido"} desplegable />
        </TouchableOpacity>
      }
    >
      {Object.keys(estadoColors).map((opcion) => (
        <Menu.Item
          key={opcion}
          title={opcion}
          onPress={() => {
            setVisible(false);
            onChange(opcion);
          }}
        />
      ))}
    </Menu>
  );
}

/** Línea con un nombre a la izquierda y su valor a la derecha. */
export function Dato({ label, children, fuerte }: { label: string; children: React.ReactNode; fuerte?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.rowBetween}>
      <Text style={[fuerte ? styles.strong : styles.muted, styles.flex]}>{label}</Text>
      {typeof children === "string" || typeof children === "number" ? <Text style={styles.strong}>{children}</Text> : children}
    </View>
  );
}

export function Acciones({ onVer, onEditar, onEliminar }: { onVer?: () => void; onEditar?: () => void; onEliminar: () => void }) {
  const margin = { margin: 0 };
  return (
    <View style={{ flexDirection: "row" }}>
      {onVer ? <IconButton icon="eye-outline" size={22} style={margin} iconColor={colors.primary} accessibilityLabel="Ver" onPress={onVer} /> : null}
      {onEditar ? <IconButton icon="pencil-outline" size={22} style={margin} iconColor={colors.primary} accessibilityLabel="Editar" onPress={onEditar} /> : null}
      <IconButton icon="trash-can-outline" size={22} style={margin} iconColor={colors.error} accessibilityLabel="Eliminar" onPress={onEliminar} />
    </View>
  );
}

export function ConfirmarEliminar({ visible, texto, onCancel, onConfirm }: { visible: boolean; texto: string; onCancel: () => void; onConfirm: () => void }) {
  const styles = useStyles();
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCancel} style={{ width: "90%", maxWidth: 440, alignSelf: "center", backgroundColor: colors.card }}>
        <Dialog.Title>Confirmar eliminación</Dialog.Title>
        <Dialog.Content>
          <Text style={styles.body}>{texto} Esta acción no se puede deshacer.</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={onCancel}>Cancelar</Button>
          <Button onPress={onConfirm} textColor={colors.error}>Eliminar</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

/** Pantalla completa en celular; ventana centrada en tablet y computador. */
export function FormDialog({ visible, title, onClose, onSave, guardando, children }: { visible: boolean; title: string; onClose: () => void; onSave?: () => void; guardando?: boolean; children: React.ReactNode }) {
  const styles = useStyles();
  const mobile = useDevice() === "mobile";
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  if (!visible) return null;
  return (
    <Portal>
      <KeyboardAvoidingView behavior="padding" style={styles.overlay}>
        <View style={[styles.dialog, mobile && { paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: colors.card }]}>
          <View style={styles.dialogHeader}>
            <Text style={styles.dialogTitle}>{title}</Text>
            <IconButton icon="close" accessibilityLabel="Cerrar" onPress={onClose} />
          </View>
          <ScrollView
            style={[mobile ? styles.dialogScrollFull : styles.dialogScroll, { backgroundColor: colors.background }]}
            contentContainerStyle={styles.dialogBody}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {onSave ? (
            <View style={styles.dialogFooter}>
              <Button mode="outlined" style={styles.dialogButton} onPress={onClose}>Cancelar</Button>
              <Button mode="contained" style={styles.dialogButton} loading={guardando} disabled={guardando} onPress={onSave}>Guardar cambios</Button>
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Portal>
  );
}

type ErrorProp = string | false | undefined;

function FieldBox({ label, error, half, children }: { label: string; error?: ErrorProp; half?: boolean; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={half ? styles.fieldHalf : styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Field({ label, error, half, multiline, ...input }: TextInputProps & { label: string; error?: ErrorProp; half?: boolean }) {
  const styles = useStyles();
  return (
    <FieldBox label={label} error={error} half={half}>
      <TextInput
        {...input}
        multiline={multiline}
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, multiline && styles.multiline, error ? styles.inputError : null]}
      />
    </FieldBox>
  );
}

export function DateField({ label, value, onChange, half }: { label: string; value: string; onChange: (fecha: string) => void; half?: boolean }) {
  const styles = useStyles();
  const [visible, setVisible] = useState(false);

  // El calendario nativo no existe en web, así que allí se usa el del navegador.
  if (Platform.OS === "web") {
    return (
      <FieldBox label={label} half={half}>
        <View style={styles.input}>
          {React.createElement("input", {
            type: "date",
            value,
            "aria-label": label,
            onChange: (e: any) => e.target.value && onChange(e.target.value),
            style: { flex: 1, minWidth: 0, border: 0, outline: "none", background: "transparent", fontFamily: "system-ui, sans-serif", fontSize: 16, color: colors.text },
          })}
        </View>
      </FieldBox>
    );
  }

  return (
    <FieldBox label={label} half={half}>
      <TouchableOpacity style={styles.input} onPress={() => setVisible(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`}>
        <Text style={styles.body}>{value}</Text>
        <Icon source="calendar-month-outline" size={22} color={colors.primary} />
      </TouchableOpacity>
      {visible ? (
        <DateTimePicker
          value={new Date(`${esFecha(value) ? value : hoy()}T12:00:00`)}
          mode="date"
          onChange={(event, fecha) => {
            setVisible(false);
            if (event.type === "set" && fecha) onChange(aTexto(fecha));
          }}
        />
      ) : null}
    </FieldBox>
  );
}

export function SelectField({ label, data, value, onSelect, placeholder, disabled, error, half }: {
  label: string;
  data: string[];
  value: string;
  onSelect: (item: string) => void;
  placeholder: string;
  disabled?: boolean;
  error?: ErrorProp;
  half?: boolean;
}) {
  const styles = useStyles();
  const [visible, setVisible] = useState(false);
  return (
    <FieldBox label={label} error={error} half={half}>
      <TouchableOpacity
        style={[styles.input, disabled && styles.inputDisabled, error ? styles.inputError : null]}
        onPress={() => setVisible(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || placeholder}`}
      >
        <Text style={[value ? styles.body : styles.muted, styles.flex]} numberOfLines={1}>{value || placeholder}</Text>
        <Icon source="chevron-down" size={22} color={colors.textMuted} />
      </TouchableOpacity>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={() => setVisible(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setVisible(false)}>
          <View style={styles.options}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>{label}</Text>
              <IconButton icon="close" accessibilityLabel="Cerrar" onPress={() => setVisible(false)} />
            </View>
            <FlatList
              data={data}
              keyExtractor={(item, index) => `${item}-${index}`}
              ListEmptyComponent={<Text style={[styles.muted, { padding: 20 }]}>No hay opciones registradas</Text>}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.option}
                  accessibilityRole="button"
                  onPress={() => {
                    onSelect(item);
                    setVisible(false);
                  }}
                >
                  <Text style={[styles.body, item === value && { color: colors.primary, fontWeight: "700" }]}>{item}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </FieldBox>
  );
}

/** Las cinco tallas en una sola fila. */
export function TallasInput({ valores, onChange }: { valores: any; onChange: (talla: string, valor: string) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.sizes}>
      {TALLAS.map((talla) => (
        <View key={talla} style={styles.size}>
          <Text style={styles.sizeLabel}>{talla.toUpperCase()}</Text>
          <TextInput
            style={[styles.input, styles.sizeInput]}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={`Talla ${talla.toUpperCase()}`}
            value={String(valores[talla] || "")}
            onChangeText={(texto) => onChange(talla, texto.replace(/\D/g, ""))}
          />
        </View>
      ))}
    </View>
  );
}

export const PROCESOS = [
  { key: "pulir", label: "Pulir", precio: "precioPulir" },
  { key: "planchar", label: "Planchar", precio: "precioPlanchar" },
  { key: "etiquetar", label: "Etiquetar", precio: "precioEtiquetar" },
  { key: "placa", label: "Colocar placa", precio: "precioPlaca" },
  { key: "doblar", label: "Doblar", precio: "precioDoblar" },
  { key: "empacar", label: "Empacar", precio: "precioEmpacar" },
];

/** Interruptores de procesos con su precio. */
export function ProcesosInput({ valores, onChange }: { valores: any; onChange: (campo: string, valor: any) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.fields}>
      {PROCESOS.map((p) => (
        <View key={p.key} style={[styles.card, styles.fieldHalf, { padding: 14 }]}>
          <View style={styles.rowBetween}>
            <Text style={styles.strong}>{p.label}</Text>
            <Switch
              value={!!valores[p.key]}
              onValueChange={(activo) => onChange(p.key, activo)}
              accessibilityLabel={p.label}
              trackColor={{ true: colors.primary, false: colors.borderStrong }}
              thumbColor="#FFFFFF"
              {...(Platform.OS === "web" ? ({ activeThumbColor: "#FFFFFF" } as any) : null)}
            />
          </View>
          {valores[p.key] ? (
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder="Precio del proceso"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel={`Precio de ${p.label}`}
              value={String(valores[p.precio] ?? "")}
              onChangeText={(texto) => onChange(p.precio, limpiarPesos(texto))}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** Tarjeta editable de un proceso personalizado. */
export function ProcesoCustom({ index, nombre, precio, onNombre, onPrecio, onEliminar }: {
  index: number;
  nombre: string;
  precio: string;
  onNombre: (t: string) => void;
  onPrecio: (t: string) => void;
  onEliminar: () => void;
}) {
  const styles = useStyles();
  return (
    <View style={[styles.card, { gap: 8 }]}>
      <View style={styles.rowBetween}>
        <Text style={styles.strong}>Proceso {index + 1}</Text>
        <Button compact textColor={colors.error} onPress={onEliminar}>Eliminar</Button>
      </View>
      <View style={styles.fields}>
        <Field half label="Nombre del proceso" placeholder="Ej: Bordado, Estampado..." value={nombre} onChangeText={onNombre} />
        <Field half label="Precio del proceso" placeholder="0" keyboardType="numeric" value={precio} onChangeText={(t) => onPrecio(limpiarPesos(t))} />
      </View>
    </View>
  );
}
