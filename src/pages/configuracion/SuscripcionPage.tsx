import { useState, useEffect } from 'react';
import { useRegion } from '@/hooks/useRegion';
import { useInmobiliaria } from '@/hooks/useInmobiliaria';
import { 
  CreditCard, 
  History, 
  Calendar, 
  CheckCircle2, 
  ArrowUpRight, 
  FileText,
  Loader2,
  AlertCircle,
  Download
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEden } from '@/services/eden';
import { format, isBefore, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { LocalShepherd, type ShepherdStep } from '@/components/shepherd/LocalShepherd';
import { downloadSubscriptionReceipt, formatReceiptAmount, formatReceiptDate, type SubscriptionReceipt } from '@/utils/subscriptionReceipt';

export function SuscripcionPage() {
  const { formatCurrency, currency_code } = useRegion();
  const { suscripcion } = useInmobiliaria();
  const { client: eden, isReady } = useEden();
  
  const [summary, setSummary] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [isGeneratingPayment, setIsGeneratingPayment] = useState(false);
  const [receipts, setReceipts] = useState<SubscriptionReceipt[]>([]);
  const [receiptError, setReceiptError] = useState(false);
  const [billingError, setBillingError] = useState('');
  const [downloadId, setDownloadId] = useState<string | null>(null);
  const paymentReturn = new URLSearchParams(window.location.search).get('pago');

  useEffect(() => {
    if (isReady) {
      fetchBillingData();
    }
  }, [eden, isReady]);

  const fetchBillingData = async () => {
    setIsLoading(true);
    try {
      const [summaryRes, historyRes, receiptsRes] = await Promise.all([
        eden.billing.summary.get(),
        eden.billing.history.get(),
        eden.billing.receipts.get().catch(() => null),
      ]);

      setSummary(summaryRes.data?.total_amount != null ? summaryRes.data : null);
      setHistory(Array.isArray(historyRes.data) ? historyRes.data : []);
      setReceipts(Array.isArray(receiptsRes?.data) ? receiptsRes.data : []);
      setReceiptError(!Array.isArray(receiptsRes?.data));
      setBillingError(summaryRes.data?.total_amount != null ? '' : 'No se pudo cargar el abono.');
    } catch (err) {
      console.error('Error fetching billing data:', err);
      setBillingError('No se pudo cargar la suscripción.');
      setReceiptError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePayClick = async () => {
    if (isGeneratingPayment) return;
    setIsGeneratingPayment(true);
    setBillingError('');
    try {
      const res = await eden.billing['create-preference'].post({
        monto: Number(summary?.total_amount || 0),
        moneda: summary?.currency || 'ARS'
      });
      const checkout = res.data?.success && res.data.preference?.init_point;
      if (typeof checkout !== 'string' || new URL(checkout).protocol !== 'https:') {
        throw new Error(res.data?.error || "Error al inicializar el pago");
      }
      window.location.assign(checkout);
    } catch {
      setBillingError('No se pudo abrir Mercado Pago. Volvé a intentar.');
    } finally {
      setIsGeneratingPayment(false);
    }
  };

  const handleReceiptDownload = async (receipt: SubscriptionReceipt) => {
    setDownloadId(receipt.id);
    setBillingError('');
    try {
      await downloadSubscriptionReceipt(receipt);
    } catch {
      setBillingError('No se pudo descargar el recibo. Volvé a intentar.');
    } finally {
      setDownloadId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 text-renta-400 animate-spin" />
      </div>
    );
  }

  const shepherdSteps: ShepherdStep[] = [
    {
      target: '[data-shepherd="sub-desglose"]',
      title: '🧾 Desglose de Facturación',
      content: `
        <div class="zt-row">
          <span class="zt-row-icon">📋</span>
          <span class="zt-row-text"><strong>Plan Base</strong> — el costo fijo mensual de su tier de suscripción (Starter, Pro o VIP).</span>
        </div>
        <div class="zt-row">
          <span class="zt-row-icon">➕</span>
          <span class="zt-row-text"><strong>Funciones Extra</strong> — los add-ons activados desde el Marketplace que se suman al plan base.</span>
        </div>
        <div class="zt-row">
          <span class="zt-row-icon">💳</span>
          <span class="zt-row-text"><strong>Total próximo pago</strong> — la suma de plan base + extras, a abonar en la fecha de vencimiento de su ciclo.</span>
        </div>
        <div class="zt-hint">⏰ Las funciones nuevas se cobran a partir del ciclo siguiente a su activación.</div>
      `,
      placement: 'bottom',
    },
    {
      target: '[data-shepherd="sub-historial"]',
      title: '📜 Historial de Transacciones',
      content: `
        <div class="zt-row">
          <span class="zt-row-icon">🪙</span>
          <span class="zt-row-text"><strong>Compras de puntos</strong> — registro de cada adquisición de créditos de visibilidad.</span>
        </div>
        <div class="zt-row">
          <span class="zt-row-icon">⭐</span>
          <span class="zt-row-text"><strong>Activaciones</strong> — funciones extra que activó en el Marketplace y desde qué ciclo aplican.</span>
        </div>
        <div class="zt-row">
          <span class="zt-row-icon">🏠</span>
          <span class="zt-row-text"><strong>Distribución de puntos</strong> — movimientos de créditos asignados a propiedades con Booster.</span>
        </div>
        <div class="zt-hint">📊 Use este historial para auditar el gasto y optimizar su inversión en visibilidad.</div>
      `,
      placement: 'left',
    },
  ];

  const isNotDueYet = summary?.period ? isBefore(startOfDay(new Date()), startOfDay(new Date(summary.period))) : false;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in-up">
      <LocalShepherd steps={shepherdSteps} storageKey="enjoy_local_suscripcion" />
      {billingError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{billingError}</p>}
      {paymentReturn === 'retorno' && (
        <p role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">
          Cuando Mercado Pago confirme el abono, vas a encontrar el recibo en esta pantalla.
        </p>
      )}
      {paymentReturn === 'fallido' && (
        <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
          Mercado Pago devolvió el pago como fallido. Si ves un débito, revisá la operación en Mercado Pago antes de reintentar.
        </p>
      )}
      
      {/* ── ALERTA DE BLOQUEO ── */}
      {suscripcion?.isBlocked && !summary?.is_vip && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-center gap-4 animate-in fade-in slide-in-from-top-4">
          <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <AlertCircle className="h-6 w-6 text-red-600" />
          </div>
          <div>
            <h2 className="text-red-900 font-bold text-lg font-jakarta">¡Suscripción vencida!</h2>
            <p className="text-red-700 text-sm mt-1">Realice el pago para volver a operar.</p>
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <div className="border-b border-admin-border-subtle pb-6">
        <h1 className="text-3xl font-bold text-renta-950 font-jakarta">Mi Suscripción</h1>
        <p className="text-sm text-renta-600 font-inter mt-1">Gestione su abono mensual y revise su historial de facturación.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* ── PRÓXIMO PAGO (Left 2/3) ── */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl ring-1 ring-inset ring-admin-border border-transparent overflow-hidden shadow-sm">
            <div data-shepherd="sub-desglose" className="bg-renta-50/50 px-8 py-6 border-b border-admin-border-subtle flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-renta-950 text-white flex items-center justify-center shadow-lg shadow-renta-950/20">
                  <CreditCard className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-renta-950 font-jakarta">Resumen del Próximo Pago</h2>
              </div>
              <div className={cn(
                "px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-full border",
                summary?.is_vip ? "bg-emerald-100 text-emerald-700 border-emerald-200" :
                suscripcion?.isBlocked ? "bg-red-100 text-red-700 border-red-200" :
                suscripcion?.status === 'gracia' ? "bg-amber-100 text-amber-700 border-amber-200" :
                "bg-emerald-100 text-emerald-700 border-emerald-200"
              )}>
                Estado: {summary?.is_vip ? 'VIP ACTIVO' : suscripcion?.isBlocked ? 'VENCIDA' : suscripcion?.status === 'gracia' ? 'EN GRACIA' : 'ACTIVO'}
              </div>
            </div>

            <div className="p-8 space-y-8">
              {/* Main Total */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-renta-400 uppercase tracking-widest">Próximo Pago</p>
                  <div className="flex items-center gap-2 text-renta-950 font-bold">
                    <Calendar className="h-4 w-4 text-renta-600" />
                    {summary?.period ? format(new Date(summary.period), "dd 'de' MMMM, yyyy", { locale: es }) : '---'}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-renta-400 uppercase tracking-widest mb-1">Total a Abonar</p>
                  <div className="text-5xl font-black text-renta-950 tracking-tighter flex items-baseline justify-end gap-2">
                    <span className="text-2xl text-renta-400 font-bold">{currency_code}</span>
                    {formatCurrency(summary?.total_amount || 0)}
                  </div>
                </div>
              </div>

              {/* Breakdown List */}
              <div className="space-y-4 pt-4">
                <p className="text-[10px] font-bold text-renta-400 uppercase tracking-widest border-b border-admin-border-subtle pb-2">Desglose Detallado</p>
                
                {/* Base Plan */}
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span className="text-sm font-medium text-renta-950">
                      Abono base de Zonatia
                      {summary?.is_vip && <span className="ml-2 text-xs font-bold text-emerald-500">(Bonificado)</span>}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-renta-950">{formatCurrency(summary?.base_price || 0)}</span>
                </div>

                {/* Addons */}
                {summary?.addons?.map((addon: any) => (
                  <div key={addon.id} className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-3">
                      <PlusCircleIcon className="h-4 w-4 text-renta-400" />
                      <div>
                        <span className="text-sm font-medium text-renta-950">
                          {addon.nombre}
                          {summary?.is_vip && <span className="ml-2 text-xs font-bold text-emerald-500">(Bonificado)</span>}
                        </span>
                        <p className="text-[10px] text-renta-500">Función Extra Adquirida</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-renta-950">{formatCurrency(addon.costo)}</span>
                  </div>
                ))}

                {!summary?.addons?.length && (
                  <p className="text-xs text-renta-400 italic">No posee funciones extra activas actualmente.</p>
                )}
              </div>

                <button 
                  onClick={handlePayClick}
                  disabled={isGeneratingPayment || !summary?.total_amount || Number(summary.total_amount) <= 0 || isNotDueYet}
                  className={cn(
                    "mt-6 w-full py-3.5 px-4 rounded-xl font-bold transition-all border",
                    "bg-renta-950 text-white border-renta-950 hover:bg-renta-900",
                    "disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  )}
                >
                  {isGeneratingPayment ? <Loader2 className="w-5 h-5 animate-spin" /> : <CreditCard className="w-5 h-5" />}
                  {isGeneratingPayment ? 'Abriendo Mercado Pago…' : !summary ? 'Abono no disponible' : Number(summary.total_amount) <= 0 ? 'Suscripción bonificada' : isNotDueYet ? 'Aún no es fecha de pago' : 'Abonar con Mercado Pago'}
                </button>

              <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 flex gap-3">
                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
                <p className="text-xs text-amber-800 leading-relaxed">
                  Las funciones adquiridas en el Marketplace durante el periodo actual se verán reflejadas en este desglose a partir del próximo ciclo de facturación.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── HISTORIAL (Right 1/3) ── */}
        <div className="space-y-6">
          <section className="rounded-3xl bg-white ring-1 ring-inset ring-admin-border shadow-sm">
            <div className="px-5 py-4 border-b border-admin-border-subtle flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-renta-950">Recibos de suscripción</h2>
              <button type="button" onClick={fetchBillingData} className="text-xs font-semibold text-renta-700 underline">
                Actualizar
              </button>
            </div>
            {receiptError && <p role="status" className="p-5 text-sm">No se pudieron consultar los recibos.</p>}
            {!receiptError && receipts.length === 0 && (
              <p className="p-5 text-sm text-renta-600">Los recibos aparecen acá al confirmarse cada abono.</p>
            )}
            <ul className="divide-y divide-admin-border-subtle max-h-[440px] overflow-y-auto">
              {receipts.map(receipt => (
                <li key={receipt.id} className="p-5 space-y-2">
                  <p className="text-sm font-semibold">
                    {receipt.vencimiento ? `Abono con vencimiento ${formatReceiptDate(receipt.vencimiento)}` : 'Abono de Zonatia'}
                  </p>
                  <p className="text-xs text-renta-600">Pagado el {formatReceiptDate(receipt.pagado_en)}</p>
                  <p className="text-sm font-bold">{formatReceiptAmount(receipt.monto, receipt.moneda)}</p>
                  {receipt.conceptos && (
                    <details className="text-xs text-renta-700">
                      <summary className="cursor-pointer py-1">Ver desglose</summary>
                      <dl className="space-y-2 pt-2">
                        {receipt.conceptos.map((concepto, index) => (
                          <div key={index} className="flex justify-between gap-3">
                            <dt>{concepto.nombre}</dt>
                            <dd className="shrink-0">{formatReceiptAmount(concepto.importe, receipt.moneda)}</dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  )}
                  <button type="button" disabled={downloadId !== null} onClick={() => handleReceiptDownload(receipt)}
                    className="inline-flex items-center gap-1.5 py-2 text-xs font-semibold text-renta-800 underline disabled:opacity-50">
                    <Download className="h-4 w-4" /> {downloadId === receipt.id ? 'Generando…' : 'Descargar PDF'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <div className="bg-white rounded-3xl ring-1 ring-inset ring-admin-border border-transparent shadow-sm flex flex-col">
            <div data-shepherd="sub-historial" className="px-6 py-5 border-b border-admin-border-subtle flex items-center gap-2">
              <History className="h-4 w-4 text-renta-600" />
              <h2 className="text-sm font-bold text-renta-950 font-jakarta">Historial de Transacciones</h2>
            </div>
            
            <div className="p-2 space-y-1 overflow-y-auto max-h-[600px]">
              {history?.map((tx) => (
                <div key={tx?.id} className="flex items-center justify-between p-4 hover:bg-admin-surface rounded-2xl transition-colors">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-renta-950">
                      {tx?.tipo === 'puntos_compra' ? 'Compra de Puntos' : 
                       tx?.tipo === 'addon_activacion' ? 'Activación de Función' : 
                       'Distribución de Puntos'}
                    </p>
                    <p className="text-[10px] text-renta-400">{tx?.fecha ? format(new Date(tx.fecha), "dd/MM/yyyy HH:mm") : '---'}</p>
                  </div>
                  <div className="text-right">
                    <p className={cn(
                      "text-xs font-bold",
                      tx?.monto ? "text-renta-950" : "text-amber-600"
                    )}>
                      {tx?.monto ? formatCurrency(tx.monto) : `${tx?.cantidad_puntos || 0} pts`}
                    </p>
                    <ArrowUpRight className="h-3 w-3 text-renta-300 ml-auto mt-1" />
                  </div>
                </div>
              ))}

              {!history.length && (
                <div className="py-20 text-center">
                   <FileText className="h-8 w-8 text-renta-100 mx-auto mb-2" />
                   <p className="text-xs text-renta-400 font-medium tracking-tight">Sin transacciones previas.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlusCircleIcon({ className }: { className?: string }) {
  return (
    <svg 
      className={className} 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>
    </svg>
  );
}
