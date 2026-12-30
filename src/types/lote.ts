import type { ProcesoPrenda } from "../utils/servicios";

export interface CantidadColor {
  nombreColor: string;
  xs: string;
  s: string;
  m: string;
  l: string;
  xl: string;
}

export interface Entrega {
  id: string;
  fecha: string;
  buenas: number;
  /** Prendas con problemas. */
  segundas: number;
  nota: string;
}

export interface Pago {
  id: string;
  fecha: string;
  valor: number;
  forma: string;
  nota: string;
}

export interface Lote {
  id: string;
  estado?: string;
  /** Sin valor en los lotes antiguos, que son de terminación. */
  servicio?: string;
  /** Copia de los procesos de la prenda. Es informativa: no suma al total. */
  procesosPrenda?: ProcesoPrenda[];
  fechaEntrada?: string;
  fechaSalida?: string;
  /** Día acordado con el cliente. Vacía o sin valor si no se ha puesto. */
  fechaPrometida?: string;
  fechaCompletado?: string;
  referenciaLote?: string;
  cliente?: string;
  referenciaPrenda?: string;
  tipoPrenda?: string;
  totalPrendas?: number | string;
  precioUnitario?: number;
  /** Cuánto del precio unitario es de cada servicio, en los lotes con los dos. */
  precioConfeccion?: number;
  precioTerminacion?: number;
  descuento?: number;
  /** Lo que se cobra: prendas por precio, menos el descuento. */
  totalLote?: number | string;
  colores?: string | number;
  cantidadesPorColor?: CantidadColor[];
  xs?: string | number;
  s?: string | number;
  m?: string | number;
  l?: string | number;
  xl?: string | number;
  insumos?: string;
  entregas?: Entrega[];
  pagos?: Pago[];
}
