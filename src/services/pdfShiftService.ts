// Crea la factura en el propio equipo, sin PDFShift ni claves.
import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Lote } from "../types/lote";
import { entregasDe, pagosDe, precioUnitarioDe } from "../utils/lotes";
import { nombreServicio, servicioDe } from "../utils/servicios";

/** Evita que lo escrito en el lote se interprete como código HTML. */
const texto = (valor: unknown) =>
  String(valor || "N/A").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const plata = (valor: number) => `$${valor.toLocaleString("es-CO")}`;

const fila = (nombre: string, valor: string) => `<div class="cost-row"><span>${nombre}</span><span>${valor}</span></div>`;

/** Lo que se cobra por uno de los dos servicios del lote. */
const cobro = (nombre: string, lote: Lote, precio?: number) => {
  const prendas = Number(lote.totalPrendas) || 0;
  return fila(`${nombre} (${prendas} por ${plata(precio || 0)})`, plata(prendas * (precio || 0)));
};

function crearHTML(lote: Lote & { procesos?: any[] }): string {
  const precio = precioUnitarioDe(lote);
  const { segundas } = entregasDe(lote);
  const { abonado, saldo } = pagosDe(lote);
  const subtotalProcesos: number = (lote.procesos || []).reduce(
    (suma: number, p: any) => suma + (Number(p.costo) || 0),
    0
  );

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Factura - ${texto(lote.referenciaLote)}</title>
  <style>
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; margin: 0; padding: 0; box-sizing: border-box; }
    @page { size: letter; margin: 0; }
    body { font-family: Arial, sans-serif; color: #333; padding: 40px; }
    .container { max-width: 800px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; margin-bottom: 40px; padding-bottom: 20px; border-bottom: 3px solid #456B5C; }
    .company-info h1 { color: #456B5C; font-size: 28px; margin-bottom: 5px; }
    .company-info p { color: #666; font-size: 14px; }
    .invoice-info { text-align: right; }
    .invoice-info h2 { font-size: 24px; color: #333; }
    .status-badge { display: inline-block; padding: 6px 16px; border-radius: 20px; font-size: 12px; font-weight: bold; margin-top: 10px; }
    .status-completado { background: #4CAF50; color: white; }
    .status-en-proceso { background: #FF9800; color: white; }
    .status-en-confeccion { background: #FF9800; color: white; }
    .status-en-terminacion { background: #7E57A0; color: white; }
    .status-recibido { background: #2196F3; color: white; }
    .client-section { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
    .client-section h3 { color: #456B5C; font-size: 16px; margin-bottom: 10px; }
    .lote-info { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin-bottom: 30px; }
    .info-box { background: #fff; padding: 15px; border: 1px solid #e0e0e0; border-radius: 6px; }
    .info-box label { font-size: 12px; color: #666; text-transform: uppercase; font-weight: 600; display: block; margin-bottom: 5px; }
    .info-box .value { font-size: 16px; color: #333; font-weight: 500; }
    .color-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    .color-table th { background: #456B5C; color: white; padding: 12px; text-align: left; }
    .color-table td { padding: 10px 12px; border-bottom: 1px solid #e0e0e0; }
    .cost-summary { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-top: 30px; }
    .cost-row { display: flex; justify-content: space-between; padding: 10px 0; }
    .cost-total { background: #456B5C; color: white; padding: 15px; border-radius: 6px; margin-top: 10px; }
    .cost-total .cost-label, .cost-total .cost-value { color: white; font-size: 18px; font-weight: bold; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #e0e0e0; text-align: center; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="company-info">
        <h1>Mary Terminacion</h1>
        <p>Celular: 3105449314</p>
      </div>
      <div class="invoice-info">
        <h2>FACTURA</h2>
        <p><strong>No. ${texto(lote.referenciaLote)}</strong></p>
        <p>Fecha: ${new Date().toLocaleDateString('es-CO')}</p>
        <span class="status-badge status-${texto(lote.estado || 'Recibido').toLowerCase().replace(' ', '-').normalize('NFD').replace(/[\u0300-\u036f]/g, '')}">
          ${texto(lote.estado || 'Recibido')}
        </span>
      </div>
    </div>

    <div class="client-section">
      <h3>Cliente</h3>
      <p><strong>${texto(lote.cliente)}</strong></p>
    </div>

    <div class="lote-info">
      <div class="info-box"><label>Tipo de Prenda</label><div class="value">${texto(lote.tipoPrenda)}</div></div>
      <div class="info-box"><label>Referencia</label><div class="value">${texto(lote.referenciaPrenda)}</div></div>
      <div class="info-box"><label>Fecha Entrada</label><div class="value">${texto(lote.fechaEntrada)}</div></div>
      <div class="info-box"><label>Fecha Salida</label><div class="value">${texto(lote.fechaSalida)}</div></div>
      <div class="info-box"><label>Colores</label><div class="value">${Number(lote.colores) || 0}</div></div>
      <div class="info-box"><label>Total Prendas</label><div class="value">${Number(lote.totalPrendas) || 0}</div></div>
    </div>

    ${lote.cantidadesPorColor && lote.cantidadesPorColor.length > 0 ? `
      <table class="color-table">
        <thead><tr><th>Color</th><th>XS</th><th>S</th><th>M</th><th>L</th><th>XL</th><th>Total</th></tr></thead>
        <tbody>
          ${lote.cantidadesPorColor.map((c: any) => {
      const xs = Number(c.xs) || 0;
      const s = Number(c.s) || 0;
      const m = Number(c.m) || 0;
      const l = Number(c.l) || 0;
      const xl = Number(c.xl) || 0;
      const total = xs + s + m + l + xl;
      return `<tr><td>${texto(c.nombreColor)}</td><td>${xs}</td><td>${s}</td><td>${m}</td><td>${l}</td><td>${xl}</td><td><strong>${total}</strong></td></tr>`;
    }).join('')}
        </tbody>
      </table>
    ` : ''}

    <div class="cost-summary">
      ${fila("Servicio", nombreServicio(lote))}
      <div class="cost-row">
        <span>Cantidad de Prendas</span>
        <span><strong>${Number(lote.totalPrendas) || 0} unidades</strong></span>
      </div>
      ${subtotalProcesos > 0 ? `<div class="cost-row"><span>Subtotal Procesos</span><span>$${subtotalProcesos.toLocaleString('es-CO')}</span></div>` : ''}
      ${segundas ? fila("Prendas de segunda", `${segundas} unidades`) : ""}
      ${servicioDe(lote) === "Ambos" ? cobro("Confección", lote, lote.precioConfeccion) + cobro("Terminación", lote, lote.precioTerminacion) : ""}
      ${lote.precioUnitario ? fila("Precio por prenda", plata(precio)) : ""}
      ${lote.descuento ? fila("Descuento", `-${plata(lote.descuento)}`) : ""}
      <div class="cost-total">
        <div class="cost-row">
          <span class="cost-label">TOTAL</span>
          <span class="cost-value">$${(Number(lote.totalLote) || 0).toLocaleString('es-CO')}</span>
        </div>
      </div>
      ${abonado ? fila("Abonado", plata(abonado)) + (saldo > 0 ? fila("<strong>Saldo por pagar</strong>", `<strong>${plata(saldo)}</strong>`) : saldo < 0 ? fila("<strong>Saldo a favor</strong>", `<strong>${plata(-saldo)}</strong>`) : fila("Estado del pago", "Pagado")) : ""}
    </div>

    <div class="footer">
      <p>Gracias por su preferencia</p>
      <p>${new Date().toLocaleString('es-CO')}</p>
    </div>
  </div>
</body>
</html>`;
}

/** En el navegador se imprime solo la factura, no la página. */
function imprimirEnWeb(html: string) {
  const marco = document.createElement("iframe");
  marco.title = "Factura";
  marco.style.cssText = "position:fixed;width:0;height:0;border:0;visibility:hidden";
  marco.onload = () => {
    const ventana = marco.contentWindow;
    if (!ventana) return;
    ventana.onafterprint = () => setTimeout(() => marco.remove(), 0);
    ventana.focus();
    ventana.print();
  };
  marco.srcdoc = html;
  document.body.appendChild(marco);
}

/** Abre la ventana de impresión, donde también se puede guardar como PDF. */
export async function imprimirFactura(lote: any): Promise<void> {
  const html = crearHTML(lote);
  if (Platform.OS === "web") {
    imprimirEnWeb(html);
    return;
  }
  await Print.printAsync({ html });
}

/** Solo en el celular: crea el PDF y abre el menú de compartir. */
export async function compartirFactura(lote: any): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html: crearHTML(lote) });
  const referencia = String(lote.referenciaLote || "lote").replace(/[^a-zA-Z0-9_-]+/g, "_");
  const destino = `${FileSystem.cacheDirectory}Factura_${referencia}_${Date.now()}.pdf`;
  await FileSystem.moveAsync({ from: uri, to: destino });
  await Sharing.shareAsync(destino, {
    mimeType: "application/pdf",
    dialogTitle: `Factura ${lote.referenciaLote || ""}`,
    UTI: "com.adobe.pdf",
  });
}
