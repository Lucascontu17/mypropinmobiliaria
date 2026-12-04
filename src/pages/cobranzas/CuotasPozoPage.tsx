import { useState, useEffect, useMemo } from 'react';
import { useRegion } from '@/hooks/useRegion';
import { useApi } from '@/hooks/useApi';
import { Building2, Wallet, Plus, X, Loader2, CheckCircle2, Clock, AlertCircle, UserCheck } from 'lucide-react';
import { PageHeading, ViewState } from '@/components/ui/ZonatiaUI';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { UnidadCuotasPozo, CuotaPozo, PagoPozo } from '@/types/cuotasPozo';

interface OwnerOption {
  id: string;
  nombre: string;
}

const METODOS = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'MERCADO_PAGO', label: 'Mercado Pago' },
  { value: 'OTRO', label: 'Otro' },
];

const ESTADO_STYLE: Record<string, string> = {
  PAGADO: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PARCIAL: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDIENTE: 'bg-slate-50 text-slate-600 border-slate-200',
  VENCIDO: 'bg-red-50 text-red-700 border-red-200',
  SIN_CUOTAS: 'bg-slate-50 text-slate-500 border-slate-200',
};

export function CuotasPozoPage() {
  const { formatCurrency } = useRegion();
  const { apiFetch } = useApi();

  const [unidades, setUnidades] = useState<UnidadCuotasPozo[]>([]);
  const [owners, setOwners] = useState<OwnerOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');

  const [detalle, setDetalle] = useState<{ unidad: any; cuotas: CuotaPozo[]; pagos: PagoPozo[] } | null>(null);
  const [detalleLoading, setDetalleLoading] = useState(false);

  const [pagoCuota, setPagoCuota] = useState<CuotaPozo | null>(null);
  const [pagoMonto, setPagoMonto] = useState('');
  const [pagoMetodo, setPagoMetodo] = useState('TRANSFERENCIA');
  const [pagoFecha, setPagoFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [pagoSubmitting, setPagoSubmitting] = useState(false);

  const [asignarUnidad, setAsignarUnidad] = useState<UnidadCuotasPozo | null>(null);
  const [compradorId, setCompradorId] = useState('');
  const [formaPago, setFormaPago] = useState<'contado' | 'cuotas'>('cuotas');
  const [cantidadCuotas, setCantidadCuotas] = useState('12');
  const [fechaPrimerVenc, setFechaPrimerVenc] = useState(() => new Date().toISOString().slice(0, 10));
  const [usaCredito, setUsaCredito] = useState(false);
  const [asignarSubmitting, setAsignarSubmitting] = useState(false);

  const fetchUnidades = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await apiFetch('/admin/cuotas-pozo');
      if (!res?.success || !Array.isArray(res.unidades)) throw new Error();
      setUnidades(res.unidades);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchOwners = async () => {
    try {
      const res = await apiFetch('/admin/owners');
      if (res?.success) {
        const list = Array.isArray(res.owners) ? res.owners : Array.isArray(res) ? res : [];
        setOwners(list.map((o: any) => ({ id: o.id, nombre: o.nombre || 'Sin nombre' })));
      }
    } catch {
      /* silencioso */
    }
  };

  useEffect(() => {
    fetchUnidades();
    fetchOwners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const abrirDetalle = async (unidadId: string) => {
    setDetalleLoading(true);
    try {
      const res = await apiFetch(`/admin/cuotas-pozo/${unidadId}`);
      if (res?.success) {
        const summary = unidades.find((x) => x.uid_prop === unidadId);
        setDetalle({
          unidad: {
            ...res.unidad,
            edificio_direccion: summary?.edificio_direccion ?? null,
            comprador_nombre: summary?.comprador_nombre ?? null,
          },
          cuotas: res.cuotas ?? [],
          pagos: res.pagos ?? [],
        });
      }
    } catch {
      toast.error('No se pudo cargar el detalle de cuotas');
    } finally {
      setDetalleLoading(false);
    }
  };

  const grouped = useMemo(() => {
    const filtered = unidades.filter((u) => {
      const t = `${u.piso ?? ''} ${u.departamento_unidad ?? ''} ${u.comprador_nombre ?? ''} ${u.edificio_direccion ?? ''}`.toLowerCase();
      return t.includes(search.toLowerCase());
    });
    const map = new Map<string, UnidadCuotasPozo[]>();
    for (const u of filtered) {
      const key = u.edificio_id || u.edificio_direccion || 'Sin edificio';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(u);
    }
    return Array.from(map.entries()).map(([key, items]) => ({
      key,
      direccion: items[0]?.edificio_direccion || key,
      items,
    }));
  }, [unidades, search]);

  const submitPago = async () => {
    if (!pagoCuota) return;
    const monto = Number(pagoMonto);
    if (!monto || monto <= 0) {
      toast.error('Ingresá un monto válido');
      return;
    }
    setPagoSubmitting(true);
    try {
      const res = await apiFetch(`/admin/cuotas-pozo/${pagoCuota.id}/pagos`, {
        method: 'POST',
        body: JSON.stringify({ monto, metodo: pagoMetodo, fecha: pagoFecha }),
      });
      if (res?.success) {
        toast.success('Pago registrado');
        setPagoCuota(null);
        setPagoMonto('');
        if (detalle) abrirDetalle(detalle.unidad.uid_prop);
        fetchUnidades();
      } else {
        toast.error(res?.error || 'No se pudo registrar el pago');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error al registrar el pago');
    } finally {
      setPagoSubmitting(false);
    }
  };

  const submitAsignar = async () => {
    if (!asignarUnidad) return;
    if (!compradorId) {
      toast.error('Seleccioná un comprador');
      return;
    }
    setAsignarSubmitting(true);
    try {
      const res = await apiFetch(`/admin/propiedades/${asignarUnidad.uid_prop}/asignar-comprador`, {
        method: 'POST',
        body: JSON.stringify({
          comprador_id: compradorId,
          forma_pago_pozo: formaPago,
          cantidad_cuotas: formaPago === 'cuotas' ? Number(cantidadCuotas) : null,
          fecha_primer_vencimiento: fechaPrimerVenc || null,
          usa_credito_bancario: usaCredito,
        }),
      });
      if (res?.success) {
        toast.success('Comprador asignado y unidad marcada como vendida');
        setAsignarUnidad(null);
        setCompradorId('');
        fetchUnidades();
      } else {
        toast.error(res?.error || 'No se pudo asignar el comprador');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error al asignar comprador');
    } finally {
      setAsignarSubmitting(false);
    }
  };

  const montoAbonadoDeCuota = (cuota: CuotaPozo) => Number(cuota.monto_abonado || 0);
  const montoDeCuota = (cuota: CuotaPozo) => Number(cuota.monto || 0);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <PageHeading eyebrow="Finanzas" title="Cuotas en pozo"
        description="Consultá el plan de cada unidad en construcción y registrá los pagos del comprador." />
      <div className="z-filterbar">
        <div className="z-field">
          <label htmlFor="pozo-search">Buscar unidad, edificio o comprador</label>
          <input id="pozo-search" type="search" className="form-control" value={search}
            onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <ViewState kind="loading" title="Cargando unidades en pozo" />
      ) : loadError ? (
        <ViewState kind="error" title="No pudimos cargar las unidades"
          action={<button className="btn btn-outline-secondary" onClick={fetchUnidades}>Reintentar</button>} />
      ) : grouped.length === 0 ? (
        <ViewState title={unidades.length ? 'No encontramos coincidencias' : 'Todavía no hay unidades en pozo'}
          action={unidades.length ? <button className="btn btn-outline-secondary" onClick={() => setSearch('')}>Limpiar búsqueda</button> : undefined} />
      ) : (
        <div className="space-y-6">
          {grouped.map((g) => (
            <div key={g.key} className="bg-white rounded-2xl ring-1 ring-inset ring-admin-border border-transparent shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-admin-border-subtle flex items-center gap-2">
                <Building2 className="h-4 w-4 text-renta-500" />
                <h2 className="text-sm font-bold text-renta-950 font-jakarta truncate">{g.direccion}</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-renta-50/40 text-[10px] uppercase tracking-wider text-renta-400">
                    <tr>
                      <th className="px-5 py-3 font-bold">Unidad</th>
                      <th className="px-5 py-3 font-bold">Comprador</th>
                      <th className="px-5 py-3 font-bold text-right">Valor pozo</th>
                      <th className="px-5 py-3 font-bold text-right">Total cuotas</th>
                      <th className="px-5 py-3 font-bold text-right">Abonado</th>
                      <th className="px-5 py-3 font-bold text-right">Saldo</th>
                      <th className="px-5 py-3 font-bold">Estado</th>
                      <th className="px-5 py-3 font-bold text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {g.items.map((u) => (
                      <tr key={u.uid_prop} className="border-t border-admin-border-subtle hover:bg-renta-50/30">
                        <td className="px-5 py-3 font-semibold text-renta-950">
                          {u.piso ? `Piso ${u.piso}` : '—'}{u.departamento_unidad ? ` · ${u.departamento_unidad}` : ''}
                        </td>
                        <td className="px-5 py-3 text-renta-700">{u.comprador_nombre || 'Sin asignar'}</td>
                        <td className="px-5 py-3 text-right font-semibold">{formatCurrency(Number(u.valor_compra_pozo || 0))}</td>
                        <td className="px-5 py-3 text-right">{formatCurrency(u.total_cuotas)}</td>
                        <td className="px-5 py-3 text-right text-emerald-600">{formatCurrency(u.total_abonado)}</td>
                        <td className="px-5 py-3 text-right font-semibold">{formatCurrency(u.saldo)}</td>
                        <td className="px-5 py-3">
                          <span className={cn('inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border', ESTADO_STYLE[u.estado_cuotas] ?? ESTADO_STYLE.SIN_CUOTAS)}>
                            {u.estado_cuotas === 'PAGADO' ? <CheckCircle2 className="h-3 w-3" /> : u.estado_cuotas === 'PARCIAL' ? <Clock className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                            {u.estado_cuotas === 'SIN_CUOTAS' ? 'Sin cuotas' : u.estado_cuotas}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => abrirDetalle(u.uid_prop)}
                              className="text-[11px] uppercase tracking-wider font-bold text-renta-600 bg-white ring-1 ring-inset ring-admin-border border-transparent hover:bg-renta-50 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              Ver cuotas
                            </button>
                            <button
                              onClick={() => {
                                setAsignarUnidad(u);
                                setCompradorId(u.comprador_id || '');
                                setFormaPago((u.forma_pago_pozo as any) || 'cuotas');
                                setCantidadCuotas(String(u.cantidad_cuotas || 12));
                                setUsaCredito(Boolean(u.usa_credito_bancario));
                              }}
                              className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-bold text-white bg-renta-900 hover:bg-renta-800 px-3 py-1.5 rounded-lg transition-colors"
                            >
                              <UserCheck className="h-3 w-3" /> {u.comprador_id ? 'Reasignar' : 'Asignar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {detalle && (
        <div className="fixed inset-0 z-50 flex items-start md:items-center justify-center bg-black/40 backdrop-blur-sm overflow-y-auto p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl my-auto overflow-hidden">
            <div className="px-6 py-5 border-b border-admin-border-subtle flex items-center justify-between">
              <div>
                <h3 className="font-bold font-jakarta text-renta-950">
                  {detalle.unidad.piso ? `Piso ${detalle.unidad.piso}` : 'Unidad'}{detalle.unidad.departamento_unidad ? ` · ${detalle.unidad.departamento_unidad}` : ''}
                </h3>
                <p className="text-xs text-renta-500">{detalle.unidad.edificio_direccion}</p>
              </div>
              <button onClick={() => setDetalle(null)} className="text-renta-400 hover:text-renta-900"><X className="h-5 w-5" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {detalleLoading ? (
                <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-renta-400" /></div>
              ) : detalle.cuotas.length === 0 ? (
                <p className="text-center text-renta-500 py-8">Esta unidad aún no tiene cuotas generadas.</p>
              ) : (
                detalle.cuotas.map((c) => {
                  const abonado = montoAbonadoDeCuota(c);
                  const total = montoDeCuota(c);
                  return (
                    <div key={c.id} className="flex items-center justify-between rounded-xl ring-1 ring-inset ring-admin-border border-transparent p-4">
                      <div>
                        <p className="text-sm font-bold text-renta-950">{c.concepto || `Cuota ${c.numero_cuota}`}</p>
                        <p className="text-xs text-renta-500">
                          {c.fecha_vencimiento ? `Vence ${new Date(c.fecha_vencimiento).toLocaleDateString('es-AR')}` : 'Sin vencimiento'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold">{formatCurrency(total)}</p>
                        <p className="text-xs text-renta-500">Abonado {formatCurrency(abonado)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn('px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border', ESTADO_STYLE[c.status] ?? ESTADO_STYLE.PENDIENTE)}>
                          {c.status}
                        </span>
                        {abonado < total && (
                          <button
                            onClick={() => { setPagoCuota(c); setPagoMonto(String(total - abonado)); }}
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white bg-renta-900 hover:bg-renta-800 px-3 py-1.5 rounded-lg"
                          >
                            <Plus className="h-3 w-3" /> Cobrar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {pagoCuota && (
        <div className="fixed inset-0 z-50 flex items-start md:items-center justify-center bg-black/40 backdrop-blur-sm overflow-y-auto p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md my-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold font-jakarta text-renta-950">Registrar pago</h3>
              <button onClick={() => setPagoCuota(null)} className="text-renta-400 hover:text-renta-900"><X className="h-5 w-5" /></button>
            </div>
            <p className="text-sm text-renta-600">{pagoCuota.concepto || `Cuota ${pagoCuota.numero_cuota}`} · {formatCurrency(montoDeCuota(pagoCuota))}</p>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-renta-500 tracking-wider">Monto</label>
              <input type="number" value={pagoMonto} onChange={(e) => setPagoMonto(e.target.value)} className="w-full rounded-xl ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase text-renta-500 tracking-wider">Método</label>
                <select value={pagoMetodo} onChange={(e) => setPagoMetodo(e.target.value)} className="w-full rounded-xl ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm">
                  {METODOS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase text-renta-500 tracking-wider">Fecha</label>
                <input type="date" value={pagoFecha} onChange={(e) => setPagoFecha(e.target.value)} className="w-full rounded-xl ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
              </div>
            </div>
            <button onClick={submitPago} disabled={pagoSubmitting} className="w-full bg-renta-900 text-white font-bold py-3 rounded-xl hover:bg-renta-800 disabled:opacity-50 flex items-center justify-center gap-2">
              {pagoSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />} Registrar pago
            </button>
          </div>
        </div>
      )}

      {asignarUnidad && (
        <div className="fixed inset-0 z-50 flex items-start md:items-center justify-center bg-black/40 backdrop-blur-sm overflow-y-auto p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg my-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold font-jakarta text-renta-950">Asignar comprador</h3>
              <button onClick={() => setAsignarUnidad(null)} className="text-renta-400 hover:text-renta-900"><X className="h-5 w-5" /></button>
            </div>
            <p className="text-sm text-renta-600">
              {asignarUnidad.piso ? `Piso ${asignarUnidad.piso}` : 'Unidad'}{asignarUnidad.departamento_unidad ? ` · ${asignarUnidad.departamento_unidad}` : ''} — {formatCurrency(Number(asignarUnidad.valor_compra_pozo || 0))}
            </p>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-renta-500 tracking-wider">Comprador (Propietario)</label>
              <select value={compradorId} onChange={(e) => setCompradorId(e.target.value)} className="w-full rounded-xl ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm">
                <option value="">Seleccionar comprador...</option>
                {owners.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-renta-500 tracking-wider">Forma de pago</label>
              <select value={formaPago} onChange={(e) => setFormaPago(e.target.value as any)} className="w-full rounded-xl ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm">
                <option value="cuotas">En cuotas</option>
                <option value="contado">Contado</option>
              </select>
            </div>
            {formaPago === 'cuotas' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-renta-500 tracking-wider">Cantidad de cuotas</label>
                  <input type="number" min={1} value={cantidadCuotas} onChange={(e) => setCantidadCuotas(e.target.value)} className="w-full rounded-xl ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase text-renta-500 tracking-wider">Primer vencimiento</label>
                  <input type="date" value={fechaPrimerVenc} onChange={(e) => setFechaPrimerVenc(e.target.value)} className="w-full rounded-xl ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
                </div>
              </div>
            )}
            <label className="flex items-center gap-3 p-3 rounded-xl ring-1 ring-inset ring-admin-border border-transparent cursor-pointer">
              <input type="checkbox" checked={usaCredito} onChange={(e) => setUsaCredito(e.target.checked)} className="w-4 h-4 text-renta-600" />
              <span className="text-sm font-semibold text-renta-900">¿Usa crédito bancario?</span>
            </label>
            <button onClick={submitAsignar} disabled={asignarSubmitting} className="w-full bg-renta-900 text-white font-bold py-3 rounded-xl hover:bg-renta-800 disabled:opacity-50 flex items-center justify-center gap-2">
              {asignarSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />} Asignar y marcar vendida
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

