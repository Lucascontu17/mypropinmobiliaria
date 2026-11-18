import { z } from 'zod';

/**
 * Zod Schema para la creación y edición de Propiedades
 * Diseñado para la v3.4.5 de mypropDB.
 */

// Custom file validation: File para nuevas subidas, string para URLs existentes desde la API
const isBrowser = typeof window !== 'undefined';
const fileSchema = isBrowser ? z.union([z.instanceof(File), z.string()]) : z.any();

export const propertySchema = z.object({
  uid_prop: z.string().uuid().optional(), // Creado por backend
  owner_id: z.string().uuid({ message: "Debe seleccionar un propietario válido." }), // FK Vidu
  inmobiliaria_id: z.string().uuid().optional(), // Master Filter

  // Datos Generales
  direccion: z.string().min(5, "La dirección debe tener al menos 5 caracteres."),
  valor_alquiler: z.coerce.string().min(1, "El valor es requerido."),
  provincia: z.string().optional().nullable(),
  ciudad: z.string().optional().nullable(),
  barrio: z.string().optional().nullable(),
  tipo_inmueble: z.enum(["departamento", "casa", "ph", "terreno", "habitacion", "local", "galpon", "oficina", "otro"] as const, {
    message: "Debe seleccionar un tipo de inmueble."
  }),
  piso: z.string().optional().nullable(),
  departamento_unidad: z.string().optional().nullable(),
  interno: z.string().optional().nullable(),
  operacion: z.enum(["alquiler", "venta"]).default("alquiler"),
  moneda: z.enum(["ARS", "MXN", "USD"]).default("ARS"),
  valor_venta: z.coerce.string().optional(),

  // Soporte Geoespacial
  latitud: z.coerce.number()
    .min(-90, "Latitud mínima es -90")
    .max(90, "Latitud máxima es 90")
    .nullable()
    .optional(),
  longitud: z.coerce.number()
    .min(-180, "Longitud mínima es -180")
    .max(180, "Longitud máxima es 180")
    .nullable()
    .optional(),

  // Multimedia
  imagenes: z.array(fileSchema)
    .min(0)
    .max(60, "El límite máximo es 60 imágenes por propiedad."),

  // Planos PDF (por unidad en edificios en pozo)
  planos: z.array(fileSchema)
    .min(0)
    .max(20, "El límite máximo es 20 planos por unidad.")
    .optional()
    .default([]),

  // Detalles Técnicos (v1.9.0 Bunker Expansion)
  mts2: z.coerce.string().min(1, "La superficie es requerida"),
  habitaciones: z.coerce.number().int().min(0, "Mínimo 0 habitaciones"),
  ambientes: z.coerce.number().int().min(1, "Al menos 1 ambiente."),
  banos: z.coerce.number().int().min(0, "Mínimo 0 baños"),
  antiguedad: z.coerce.number().int().min(0, "Antigüedad no puede ser negativa"),
  cocheras: z.coerce.number().int().min(0, "Mínimo 0 cocheras").default(0),

  // Servicios (1:1 Parity Refactor)
  has_luz: z.boolean().default(false),
  has_gas: z.boolean().default(false),
  has_agua: z.boolean().default(false),
  has_expensas: z.boolean().default(false),
  valor_expensas: z.coerce.string().optional(),
  has_abl: z.boolean().default(false),
  tipo_abl: z.preprocess(
    (v) => (v === "" ? null : v),
    z.enum(["fijo", "variable"]).nullable().optional()
  ),
  valor_abl: z.coerce.string().optional(),

  // Construcción en pozo
  es_edificio_pozo: z.boolean().optional(),
  edificio_id: z.string().uuid().nullable().optional(),
  valor_compra_pozo: z.coerce.string().optional().nullable(),
  comprador_id: z.string().uuid().nullable().optional(),
  forma_pago_pozo: z.enum(["contado", "cuotas"]).nullable().optional(),
  cantidad_cuotas: z.coerce.number().int().min(1).nullable().optional(),
  usa_credito_bancario: z.boolean().optional(),
  
  status: z.enum(["DISPONIBLE", "ALQUILADA", "VENTA", "RESERVADA", "VENDIDA"]).default("DISPONIBLE"),
  titulo: z.string().optional().nullable(),
  descripcion: z.string().optional().nullable(),
}).superRefine((data, ctx) => {
  // Título y Descripción son obligatorios SOLO cuando la propiedad se publica (DISPONIBLE).
  // En el resto de estados (ej. "No Disponible" / ALQUILADA) son opcionales.
  if (data.status === 'DISPONIBLE') {
    if (!data.titulo || data.titulo.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "El título es obligatorio para publicar en la Landing Page.",
        path: ["titulo"]
      });
    }
    if (!data.descripcion || data.descripcion.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "La descripción es obligatoria para publicar en la Landing Page.",
        path: ["descripcion"]
      });
    }
  }
});

export type PropertyFormData = z.infer<typeof propertySchema>;

// Tipo devuelto por la API
export interface PropertyResponse {
  uid_prop: string;
  owner_id: string;
  inmobiliaria_id: string;
  direccion: string;
  status: 'DISPONIBLE' | 'ALQUILADA' | 'VENTA' | 'RESERVADA' | 'VENDIDA';
  operacion: 'alquiler' | 'venta';
  moneda: 'ARS' | 'MXN' | 'USD';
  valor_alquiler: string; // numeric(12,2) returned as string
  valor_venta: string | null;
  latitud: number | null;
  longitud: number | null;
  provincia?: string | null;
  ciudad?: string | null;
  barrio?: string | null;
  imagenes: string[]; 
  
  // Detalles Técnicos
  mts2: string;
  habitaciones: number;
  ambientes: number;
  banos: number;
  antiguedad: number;
  cocheras: number;
  tipo_inmueble: "departamento" | "casa" | "ph" | "terreno" | "habitacion" | "local" | "galpon" | "oficina" | "otro";
  piso?: string | null;
  departamento_unidad?: string | null;
  interno?: string | null;

  // 1:1 Parity Columns
  has_luz: boolean;
  has_gas: boolean;
  has_agua: boolean;
  has_expensas: boolean;
  valor_expensas?: string | null;
  has_abl: boolean;
  tipo_abl?: "fijo" | "variable" | null;
  valor_abl?: string | null;

  // Construcción en pozo
  es_edificio_pozo?: boolean;
  edificio_id?: string | null;
  valor_compra_pozo?: string | null;
  comprador_id?: string | null;
  forma_pago_pozo?: "contado" | "cuotas" | null;
  cantidad_cuotas?: number | null;
  usa_credito_bancario?: boolean;
  planos?: string[];

  created_at: string;
  updated_at: string;
}

export interface UnidadPozo {
  uid_prop?: string;
  piso: string;
  departamento_unidad: string;
  valor_compra_pozo: string;
  mts2: string;
  habitaciones: number;
  banos: number;
  ambientes: number;
  cocheras: number;
  has_expensas: boolean;
  valor_expensas: string;
  has_abl: boolean;
  tipo_abl: "fijo" | "variable" | "";
  valor_abl: string;
  planos: Array<File | string>;
  status?: "DISPONIBLE" | "RESERVADA" | "VENDIDA";
  comprador_id?: string | null;
  forma_pago_pozo?: "contado" | "cuotas" | null;
  cantidad_cuotas?: number | null;
  usa_credito_bancario?: boolean;
}
