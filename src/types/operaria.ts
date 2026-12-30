export interface Operaria {
  id: string;
  nombre: string;
  celular?: string;
  /** Se propone al anotar horas. Cambiarlo no toca los trabajos ya anotados. */
  valorHora?: number;
  nota?: string;
  /** Ya no trabaja aquí: no aparece al anotar trabajos, pero conserva sus cuentas. */
  retirada?: boolean;
}

export type TipoTrabajo = "Por operación" | "Por horas" | "Otro";

export interface Trabajo {
  id: string;
  operariaId: string;
  tipo: TipoTrabajo;
  fecha: string;
  /** Con varios lotes, el valor se reparte por igual entre ellos. */
  loteIds: string[];
  /** Operación hecha, o qué se acordó en los de tipo "Otro". */
  proceso: string;
  /** Prendas u horas. En "Otro" es 1. */
  cantidad: number;
  valorUnitario: number;
  valor: number;
  nota: string;
}

export interface PagoOperaria {
  id: string;
  operariaId: string;
  fecha: string;
  valor: number;
  forma: string;
  nota: string;
}
