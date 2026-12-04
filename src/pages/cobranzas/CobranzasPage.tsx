import { useState, useMemo, useEffect } from 'react';
import { useInmobiliaria } from '@/hooks/useInmobiliaria';
import { useRegion } from '@/hooks/useRegion';
import { type PagoEnCuenta } from '@/types/cobranzas';
import { RegistrarIngresoModal } from '@/components/cobranzas/RegistrarIngresoModal';
import { CierrePeriodoModal } from '@/components/cobranzas/CierrePeriodoModal';
import { VerBoletasModal } from '@/components/cobranzas/VerBoletasModal';
import { IconArrowRight, IconCalendar, IconWallet, IconClock, IconReceipt, IconFiles, IconTrendingUp, IconPlus } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useEden } from '@/services/eden';
import { PageHeading, Metric, ViewState } from '@/components/ui/ZonatiaUI';

type FiltroEstado = 'TODOS' | 'AL_DIA' | 'CON_DEUDA' | 'SALDOS_A_FAVOR';
const FILTERS: { value:FiltroEstado; label:string }[] = [{value:'TODOS',label:'Todos'},{value:'CON_DEUDA',label:'Con saldo pendiente'},{value:'AL_DIA',label:'Al día'},{value:'SALDOS_A_FAVOR',label:'Saldo a favor'}];
const normalize = (value:string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();

export function CobranzasPage() {
  const { hasPermission } = useInmobiliaria();
  const { formatCurrency } = useRegion();
  const [searchTerm,setSearchTerm] = useState('');
  const [filtro,setFiltro] = useState<FiltroEstado>('TODOS');
  const [pagos,setPagos] = useState<PagoEnCuenta[]>([]);
  const [isLoading,setIsLoading] = useState(true);
  const [error,setError] = useState<string | null>(null);
  const { client:eden,isReady } = useEden();
  const [periodoActual,setPeriodoActual] = useState('');
  const [selectedPago,setSelectedPago] = useState<PagoEnCuenta | null>(null);
  const [showCierreModal,setShowCierreModal] = useState(false);
  const [boletasPagoId,setBoletasPagoId] = useState<{id:string;nombre:string} | null>(null);
  const fetchPagos = async (periodo?:string) => {
    setIsLoading(true); setError(null);
    try {
      const { data,error:apiError } = await eden.admin.pagos.get({query:periodo ? {periodo} : {}});
      if (apiError || !data) throw new Error('No pudimos cargar las cobranzas. Los datos anteriores se conservan.');
      setPagos((data?.pagos ?? []).map((pago: PagoEnCuenta) => ({
        ...pago,
        monto_a_abonar: Number(pago.monto_a_abonar ?? 0),
        monto_abonado: Number(pago.monto_abonado ?? 0),
        comision_administracion: Number(pago.comision_administracion ?? 0),
      })));
      if (data?.periodo_activo) setPeriodoActual(data.periodo_activo.trim());
    } catch { setError('No pudimos actualizar las cobranzas. Revisá tu conexión e intentá nuevamente.'); }
    finally { setIsLoading(false); }
  };
  useEffect(() => { if (isReady) fetchPagos(); },[eden,isReady]);
  const filtered = useMemo(() => pagos.filter(p => {
    if (!normalize(`${p.nombre_inquilino || ''} ${p.detalle_propiedad || ''}`).includes(normalize(searchTerm.trim()))) return false;
    const saldo=p.monto_a_abonar-p.monto_abonado;
    return filtro === 'AL_DIA' ? saldo === 0 : filtro === 'CON_DEUDA' ? saldo > 0 : filtro === 'SALDOS_A_FAVOR' ? saldo < 0 : true;
  }),[pagos,searchTerm,filtro]);
  const esperado=pagos.reduce((n,p)=>n+p.monto_a_abonar,0);
  const cobrado=pagos.reduce((n,p)=>n+p.monto_abonado,0);
  const pendiente=pagos.reduce((n,p)=>n+Math.max(0,p.monto_a_abonar-p.monto_abonado),0);
  const aFavor=pagos.reduce((n,p)=>n+Math.max(0,p.monto_abonado-p.monto_a_abonar),0);
  const comisiones=pagos.reduce((n,p)=>n+(p.comision_administracion || 0),0);
  const clear = () => { setSearchTerm(''); setFiltro('TODOS'); };
  const actions = (p:PagoEnCuenta) => <div className="z-payment-actions">{hasPermission(['superadmin','admin']) && p.monto_a_abonar > p.monto_abonado && <button type="button" className="btn btn-primary" data-shepherd="btn-registrar-pago" onClick={()=>setSelectedPago(p)}><IconPlus size={16} />Registrar pago</button>}<button type="button" className="btn btn-outline-secondary" aria-label={`Ver servicios de ${p.nombre_inquilino}`} onClick={()=>setBoletasPagoId({id:p.pago_id,nombre:p.nombre_inquilino})}><IconFiles size={17} />Servicios</button><button type="button" className="btn btn-ghost-secondary" disabled title="La consulta de recibos desde este listado todavía no está conectada" aria-label="Recibos: consulta pendiente de conexión"><IconReceipt size={17} />Recibos</button></div>;
  const badge = (p:PagoEnCuenta) => {
    const saldo=p.monto_a_abonar-p.monto_abonado;
    return <span className={`z-badge ${saldo < 0 || saldo === 0 ? 'z-badge-success' : p.status === 'PARCIAL' ? 'z-badge-warning' : 'z-badge-danger'}`}>{saldo < 0 ? 'A favor' : saldo === 0 ? 'Al día' : p.status === 'PARCIAL' ? 'Pago parcial' : 'Pendiente'}</span>;
  };
  return <section className="z-cobranzas">
    <PageHeading eyebrow="Finanzas" title="Cobranzas" description="Revisá lo cobrado, encontrá un contrato y registrá el próximo pago." actions={<>{hasPermission(['superadmin','admin']) && <><Link className="btn btn-outline-secondary" to="/cobranzas/aumentos"><IconTrendingUp size={17} />Aumentos</Link><button className="btn btn-outline-secondary" type="button" data-shepherd="btn-cierre-periodo" disabled={isLoading || !!error} onClick={()=>setShowCierreModal(true)}><IconCalendar size={17} />Cerrar período</button></>}</>} />
    <p className="z-period-label"><IconCalendar size={17} aria-hidden="true" />Período activo <strong>{periodoActual || 'Consultando…'}</strong><span>· Importes según la moneda de tu cuenta</span></p>
    {error && <ViewState kind="error" title="Las cobranzas no se actualizaron" action={<button className="btn btn-outline-secondary" onClick={()=>fetchPagos(periodoActual)}>Reintentar</button>}>{error}</ViewState>}
    <div className="z-metrics" aria-busy={isLoading}>
      <Metric label="Cobrado en el período" value={(isLoading || (!!error && !pagos.length)) ? '—' : formatCurrency(cobrado)} icon={IconWallet} />
      <Metric label="Saldo pendiente" value={(isLoading || (!!error && !pagos.length)) ? '—' : formatCurrency(pendiente)} icon={IconClock} />
      <Metric label="Total esperado" value={(isLoading || (!!error && !pagos.length)) ? '—' : formatCurrency(esperado)} icon={IconReceipt} />
      <Metric label="Saldos a favor" value={(isLoading || (!!error && !pagos.length)) ? '—' : formatCurrency(aFavor)} icon={IconTrendingUp} detail={`Comisiones: ${(isLoading || (!!error && !pagos.length)) ? '—' : formatCurrency(comisiones)}`} />
    </div>
    <div className="z-filterbar"><div className="z-field"><label htmlFor="cobranzas-search">Buscar inquilino o propiedad</label><input id="cobranzas-search" type="search" className="form-control" value={searchTerm} onChange={e=>setSearchTerm(e.target.value)} placeholder="Nombre o dirección" /></div><div className="z-filters" role="group" aria-label="Filtrar cobranzas por estado">{FILTERS.map(f=><button className="z-filter" type="button" key={f.value} onClick={()=>setFiltro(f.value)} aria-pressed={filtro === f.value}>{f.label}</button>)}</div></div>
    <p className="z-results-count" role="status">{isLoading ? 'Cargando cobranzas…' : `${filtered.length} ${filtered.length === 1 ? 'contrato' : 'contratos'} en este listado`}</p>
    {isLoading && !pagos.length ? <ViewState kind="loading" title="Cargando las cobranzas">Estamos consultando el período activo.</ViewState> : !error && !filtered.length ? <ViewState title={pagos.length ? 'No encontramos coincidencias' : 'Todavía no hay cuotas en este período'} action={pagos.length ? <button className="btn btn-outline-secondary" onClick={clear}>Limpiar búsqueda y filtros</button> : <Link className="btn btn-outline-secondary" to="/contratos">Revisar contratos <IconArrowRight size={16} /></Link>}>{pagos.length ? 'Probá con otro nombre, dirección o estado.' : 'Las cuotas vinculadas a tus contratos aparecerán acá.'}</ViewState> : <>
      <div className="card z-payments-desktop"><div className="z-table-wrap" tabIndex={0} role="region" aria-label="Cobranzas del período. Desplazá para ver todas las columnas"><table className="table table-hover"><caption className="sr-only">Cuotas, pagos registrados y saldos del período {periodoActual}</caption><thead data-shepherd="table-cobranzas"><tr><th scope="col">Inquilino / propiedad</th><th scope="col" className="text-right">Cuota</th><th scope="col" className="text-right">Cobrado</th><th scope="col" className="text-right">Saldo</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead><tbody>{filtered.map(p=><tr key={p.pago_id}><td><strong>{p.nombre_inquilino}</strong><p className="z-table-description">{p.detalle_propiedad}</p><p className="z-table-description">Comisión: {formatCurrency(p.comision_administracion || 0)}</p></td><td className="text-right z-money">{formatCurrency(p.monto_a_abonar)}</td><td className="text-right z-money">{formatCurrency(p.monto_abonado)}</td><td className="text-right z-money">{formatCurrency(p.monto_a_abonar-p.monto_abonado)}</td><td>{badge(p)}</td><td>{actions(p)}</td></tr>)}</tbody></table></div></div>
      <div className="z-payments-mobile">{filtered.map(p=><article className="card" key={p.pago_id}><div className="card-body"><div className="z-payment-card-header"><strong>{p.nombre_inquilino}</strong>{badge(p)}</div><p className="z-table-description">{p.detalle_propiedad}</p><dl className="z-payment-amounts"><div><dt>Cuota</dt><dd>{formatCurrency(p.monto_a_abonar)}</dd></div><div><dt>Cobrado</dt><dd>{formatCurrency(p.monto_abonado)}</dd></div><div><dt>Saldo</dt><dd>{formatCurrency(p.monto_a_abonar-p.monto_abonado)}</dd></div></dl><p className="z-table-description">Comisión: {formatCurrency(p.comision_administracion || 0)}</p>{actions(p)}</div></article>)}</div>
    </>}
    {selectedPago && <RegistrarIngresoModal pagoDestino={selectedPago} onClose={()=>setSelectedPago(null)} onSuccess={()=>{setSelectedPago(null);fetchPagos(periodoActual);}} />}
    {showCierreModal && <CierrePeriodoModal periodoActual={periodoActual} deudaEstimada={pendiente} saldoAFavorEstimado={aFavor} onClose={()=>setShowCierreModal(false)} onSuccess={next=>{setShowCierreModal(false);setPeriodoActual(next);fetchPagos(next);}} />}
    {boletasPagoId && <VerBoletasModal pagoId={boletasPagoId.id} inquilinoNombre={boletasPagoId.nombre} onClose={()=>setBoletasPagoId(null)} />}
  </section>;
}
