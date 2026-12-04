import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { cierrePeriodoSchema, type CierrePeriodoData } from '@/types/cobranzas';
import { useInmobiliaria } from '@/hooks/useInmobiliaria';
import { AlertCircle, LockKeyhole, FolderSync, ShieldAlert } from 'lucide-react';
import { useEden } from '@/services/eden';
import { toast } from 'sonner';

interface CierrePeriodoModalProps {
  periodoActual: string; // Ej. 2026-04
  deudaEstimada: number;
  saldoAFavorEstimado: number;
  onClose: () => void;
  onSuccess?: (nextPeriodo: string) => void;
}

export function CierrePeriodoModal({ periodoActual, deudaEstimada, saldoAFavorEstimado, onClose, onSuccess }: CierrePeriodoModalProps) {
  const { inmobiliaria_id } = useInmobiliaria();
  const { client: eden } = useEden();
  
  const { handleSubmit, formState: { isSubmitting, errors } } = useForm<CierrePeriodoData>({
    resolver: zodResolver(cierrePeriodoSchema),
    defaultValues: {
      inmobiliaria_id: undefined,
      periodo_actual: (periodoActual || '').trim()
    }
  });

  // Calcular periodo N+1 simulado para UI (con guarda ante periodo vacío/malformado)
  const nextPeriodo = (() => {
    const match = (periodoActual || '').match(/^(\d{4})-(\d{2})$/);
    if (!match) {
      const fallback = new Date();
      fallback.setMonth(fallback.getMonth() + 1);
      return `${fallback.getFullYear()}-${String(fallback.getMonth() + 1).padStart(2, '0')}`;
    }
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const date = new Date(year, month - 1, 1);
    date.setMonth(date.getMonth() + 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  })();

  const onSubmit = async (data: CierrePeriodoData) => {
    try {
      const payload: CierrePeriodoData = {
        ...data,
        inmobiliaria_id: inmobiliaria_id || undefined
      };
      
      toast.info('Procesando Cierre Maestro en Búnker...');
      const res = await eden.admin.pagos['cierre-maestro'].post(payload);

      if (res.error) throw new Error('Error al ejecutar el cierre maestro.');

      const procesados: number = res.data?.data?.procesados ?? res.data?.procesados ?? -1;
      if (procesados === 0) {
        toast.success(`No había pagos pendientes; se avanzó el periodo a ${nextPeriodo}.`);
      } else {
        toast.success('Cierre de periodo y Rollover completados con éxito.');
      }
      if (onSuccess) onSuccess(nextPeriodo);
      onClose();
    } catch (e: any) {
      console.error(e);
      toast.error('Error al ejecutar el cierre maestro.');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-renta-950/60 p-4 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden shadow-renta-950/50">
        
        <div className="bg-red-500/10 px-6 py-5 flex items-start gap-4 border-b border-red-500/20">
           <div className="h-10 w-10 shrink-0 bg-red-100 rounded-full flex items-center justify-center border border-red-200 shadow-sm text-red-600">
             <AlertCircle className="h-5 w-5" />
           </div>
           <div>
             <h3 className="font-jakarta text-xl font-bold text-red-950">
               Confirmación de Cierre Maestro
             </h3>
             <p className="text-sm font-medium text-red-800/80 mt-1 font-inter">
               Operación irreversible de flujo de caja (Transacción ACID).
             </p>
           </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6 font-inter">
          
          <div className="space-y-4">
            <p className="text-sm text-renta-800 leading-relaxed font-medium">
              Estás a punto de clausurar la recopilación de fondos del periodo <strong className="bg-renta-100 px-1 py-0.5 rounded text-renta-900 border border-renta-200">{periodoActual}</strong>. 
              El motor financiero del Búnker realizará un <em>Rollover Automatizado</em> hacia el periodo <strong className="text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200">{nextPeriodo}</strong>.
            </p>

            <div className="bg-admin-surface ring-1 ring-inset ring-admin-border border-transparent rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-widest text-renta-500 mb-2 border-b border-admin-border-subtle pb-2">Proyección del Rollover</h4>
              
              <div className="flex justify-between items-center text-sm">
                 <span className="font-medium text-renta-700">Deuda Impaga a Arrastrar:</span>
                 <span className="font-bold text-red-600">${deudaEstimada.toLocaleString('es-AR')}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                 <span className="font-medium text-renta-700">Saldos a Favor Inquilinos:</span>
                 <span className="font-bold text-emerald-600">-${saldoAFavorEstimado.toLocaleString('es-AR')}</span>
              </div>
            </div>

            <div className="flex bg-rose-50 border border-rose-200 rounded-xl p-3 items-start gap-3">
               <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
               <p className="text-[11px] text-rose-800 font-medium">
                  <strong>Master Filter Activo:</strong> Esta operación solo afectará la cuenta corriente de los contratos vinculados al Tenant actual. Ninguna otra inmobiliaria se verá impactada.
               </p>
            </div>
          </div>

          {/* Debug Global Errors */}
          {Object.keys(errors).length > 0 && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 space-y-1 animate-fade-in">
               <div className="font-bold flex items-center gap-1.5">
                 <AlertCircle className="h-3.5 w-3.5 text-red-600 shrink-0" />
                 Errores de validación detectados:
               </div>
               <ul className="list-disc list-inside pl-1 space-y-0.5">
                 {Object.entries(errors).map(([key, value]: [string, any]) => (
                   <li key={key}>{value.message || `${key} inválido`}</li>
                 ))}
               </ul>
            </div>
          )}

          <div className="pt-4 flex justify-between gap-3 items-center">
             <button
               type="button"
               onClick={onClose}
               className="px-5 py-2.5 bg-white ring-1 ring-inset ring-admin-border border-transparent hover:border-renta-300 rounded-xl text-renta-700 text-sm font-bold transition-all hover:bg-renta-50"
             >
               Abortar Operación
             </button>
             <button
               type="submit"
               disabled={isSubmitting}
               className="px-5 py-2.5 bg-red-600 hover:bg-red-700 rounded-xl text-white text-sm font-bold flex items-center gap-2 shadow-lg shadow-red-600/30 transition-all disabled:opacity-50 disabled:grayscale"
             >
               <FolderSync className="h-4 w-4" /> Ejecutar Cierre en Búnker
             </button>
          </div>
        </form>

      </div>
    </div>
  );
}
