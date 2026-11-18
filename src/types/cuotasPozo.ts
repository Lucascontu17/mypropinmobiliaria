import { z } from 'zod';

export const MetodoPagoPozoEnum = z.enum(['EFECTIVO', 'TRANSFERENCIA', 'MERCADO_PAGO', 'OTRO']);

export interface CuotaPozo {
  id: string;
  unidad_id: string;
  inmobiliaria_id: string;
  comprador_id: string | null;
  numero_cuota: number;
  concepto: string | null;
  monto: string;
  fecha_vencimiento: string | null;
  monto_abonado: string;
  status: 'PENDIENTE' | 'PARCIAL' | 'PAGADO' | 'CERRADO';
  created_at: string;
  updated_at: string;
}

export interface PagoPozo {
  id: string;
  cuota_id: string;
  inmobiliaria_id: string;
  monto: string;
  fecha: string;
  metodo: 'Efectivo' | 'Transferencia' | 'Tarjeta' | 'Otro';
  comprobante_url: string | null;
  created_at: string;
}

export interface UnidadCuotasPozo {
  uid_prop: string;
  edificio_id: string | null;
  piso: string | null;
  departamento_unidad: string | null;
  valor_compra_pozo: string | null;
  comprador_id: string | null;
  comprador_nombre: string | null;
  edificio_direccion: string | null;
  forma_pago_pozo: 'contado' | 'cuotas' | null;
  cantidad_cuotas: number | null;
  usa_credito_bancario: boolean;
  total_cuotas: number;
  total_abonado: number;
  saldo: number;
  estado_cuotas: 'SIN_CUOTAS' | 'PAGADO' | 'PARCIAL' | 'PENDIENTE';
}

export const generarCuotasSchema = z.object({
  unidad_id: z.string().uuid(),
  forma_pago: z.enum(['contado', 'cuotas']),
  cantidad_cuotas: z.coerce.number().int().min(1).optional(),
  fecha_primer_vencimiento: z.string().optional(),
});

export const registrarPagoPozoSchema = z.object({
  monto: z.coerce.number().positive('El monto debe ser mayor a $0'),
  metodo: MetodoPagoPozoEnum.default('TRANSFERENCIA'),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Debe ser YYYY-MM-DD'),
  comprobante_url: z.string().optional().nullable(),
});

export const asignarCompradorSchema = z.object({
  comprador_id: z.string().uuid({ message: 'Debe seleccionar un comprador' }),
  forma_pago_pozo: z.enum(['contado', 'cuotas']),
  cantidad_cuotas: z.coerce.number().int().min(1).optional(),
  fecha_primer_vencimiento: z.string().optional(),
  usa_credito_bancario: z.boolean().default(false),
});

export type AsignarCompradorData = z.infer<typeof asignarCompradorSchema>;
export type RegistrarPagoPozoData = z.infer<typeof registrarPagoPozoSchema>;
export type GenerarCuotasData = z.infer<typeof generarCuotasSchema>;
