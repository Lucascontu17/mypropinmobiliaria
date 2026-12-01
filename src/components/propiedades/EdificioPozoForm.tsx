import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useApi } from '@/hooks/useApi';
import { useRegion } from '@/hooks/useRegion';
import { MapPicker } from './MapPicker';
import { GalleryUploader } from './GalleryUploader';
import { Building2, Plus, Trash2, Save, Loader2, FileText, Zap, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { UnidadPozo } from '@/types/property';

interface ProveedorOpcion {
  id: string;
  nombre: string;
}

interface EdificioPozoFormProps {
  owners: ProveedorOpcion[];
  tenantId: string;
  onCancel?: () => void;
  onSubmitSuccess?: () => void;
}

const edificioSchema = z.object({
  owner_id: z.string().min(1, 'Seleccioná la constructora (propietario)'),
  direccion: z.string().min(5, 'La dirección debe tener al menos 5 caracteres'),
  provincia: z.string().optional(),
  ciudad: z.string().optional(),
  barrio: z.string().optional(),
  latitud: z.coerce.number().nullable().optional(),
  longitud: z.coerce.number().nullable().optional(),
  titulo: z.string().optional(),
  descripcion: z.string().optional(),
  imagenes: z.array(z.any()).default([]),
  has_luz: z.boolean().default(false),
  has_gas: z.boolean().default(false),
  has_agua: z.boolean().default(false),
});

const UNIDAD_VACIA: UnidadPozo = {
  piso: '',
  departamento_unidad: '',
  valor_compra_pozo: '',
  mts2: '',
  habitaciones: 0,
  banos: 0,
  ambientes: 1,
  cocheras: 0,
  has_expensas: false,
  valor_expensas: '',
  has_abl: false,
  tipo_abl: '',
  valor_abl: '',
  planos: [],
};

export function EdificioPozoForm({ owners, tenantId, onCancel, onSubmitSuccess }: EdificioPozoFormProps) {
  const { apiFetch } = useApi();
  const { currency_code } = useRegion();

  const methods = useForm({
    resolver: zodResolver(edificioSchema) as any,
    defaultValues: {
      owner_id: '',
      direccion: '',
      provincia: '',
      ciudad: '',
      barrio: '',
      titulo: '',
      descripcion: '',
      imagenes: [],
      has_luz: false,
      has_gas: false,
      has_agua: false,
    },
  });

  const [unidades, setUnidades] = useState<UnidadPozo[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const addUnidad = () => setUnidades((prev) => [...prev, { ...UNIDAD_VACIA, planos: [] }]);
  const removeUnidad = (i: number) => setUnidades((prev) => prev.filter((_, idx) => idx !== i));
  const updateUnidad = (i: number, patch: Partial<UnidadPozo>) =>
    setUnidades((prev) => prev.map((u, idx) => (idx === i ? { ...u, ...patch } : u)));

  const onPlanosChange = (i: number, files: File[]) => {
    setUnidades((prev) =>
      prev.map((u, idx) => (idx === i ? { ...u, planos: [...u.planos, ...files] } : u))
    );
  };

  const removePlano = (i: number, planoIndex: number) => {
    setUnidades((prev) =>
      prev.map((u, idx) => (idx === i ? { ...u, planos: u.planos.filter((_, pi) => pi !== planoIndex) } : u))
    );
  };

  const submit = async (edificio: any) => {
    if (unidades.length === 0) {
      toast.error('Agregá al menos una unidad funcional');
      return;
    }
    for (const u of unidades) {
      if (!u.piso && !u.departamento_unidad) {
        toast.error('Cada unidad debe tener piso o número de departamento');
        return;
      }
      if (!Number(u.valor_compra_pozo)) {
        toast.error('Cada unidad debe tener su valor de compra de pozo');
        return;
      }
    }

    setSubmitting(true);
    const createdUnitIds: string[] = [];
    let edificioId: string | null = null;
    try {
      const newFiles = (edificio.imagenes || []).filter((f: any) => f instanceof File);
      const existingUrls = (edificio.imagenes || []).filter((f: any) => typeof f === 'string');

      const edificioData = {
        owner_id: edificio.owner_id,
        direccion: edificio.direccion,
        provincia: edificio.provincia || null,
        ciudad: edificio.ciudad || null,
        barrio: edificio.barrio || null,
        latitud: edificio.latitud ?? null,
        longitud: edificio.longitud ?? null,
        titulo: edificio.titulo?.trim() || `Edificio en pozo - ${edificio.direccion}`,
        descripcion: edificio.descripcion?.trim() || `Edificio en pozo ubicado en ${edificio.direccion}. Unidades funcionales disponibles a estrenar.`,
        operacion: 'venta',
        moneda: currency_code || 'ARS',
        tipo_inmueble: 'departamento',
        valor_alquiler: '0',
        valor_venta: '0',
        mts2: '0',
        ambientes: 1,
        habitaciones: 0,
        banos: 0,
        cocheras: 0,
        antiguedad: 0,
        has_luz: edificio.has_luz,
        has_gas: edificio.has_gas,
        has_agua: edificio.has_agua,
        has_expensas: false,
        has_abl: false,
        status: 'VENTA',
        es_edificio_pozo: true,
        imagenes: existingUrls,
      };

      let edificioRes: any;
      if (newFiles.length) {
        const fd = new FormData();
        fd.append('data', JSON.stringify(edificioData));
        newFiles.forEach((f: any) => fd.append('imagenes', f));
        edificioRes = await apiFetch('/admin/propiedades', { method: 'POST', body: fd });
      } else {
        edificioRes = await apiFetch('/admin/propiedades', { method: 'POST', body: JSON.stringify(edificioData) });
      }
      if (!edificioRes?.success) throw new Error(edificioRes?.error || 'No se pudo crear el edificio');
      edificioId = edificioRes.data?.uid_prop;
      if (!edificioId) throw new Error('No se obtuvo el ID del edificio');

      const buildingImages = Array.isArray(edificioRes.data?.imagenes) && edificioRes.data.imagenes.length > 0
        ? edificioRes.data.imagenes
        : existingUrls;

      for (const u of unidades) {
        const planosFiles = u.planos.filter((p) => p instanceof File);
        const planosUrls = u.planos.filter((p) => typeof p === 'string');
        const unitData = {
          owner_id: edificio.owner_id,
          direccion: edificio.direccion,
          provincia: edificio.provincia || null,
          ciudad: edificio.ciudad || null,
          barrio: edificio.barrio || null,
          latitud: edificio.latitud ?? null,
          longitud: edificio.longitud ?? null,
          operacion: 'venta',
          moneda: currency_code || 'ARS',
          tipo_inmueble: 'departamento',
          piso: u.piso || null,
          departamento_unidad: u.departamento_unidad || null,
          valor_alquiler: '0',
          valor_venta: u.valor_compra_pozo || '0',
          valor_compra_pozo: u.valor_compra_pozo || '0',
          mts2: u.mts2 || '0',
          habitaciones: Number(u.habitaciones) || 0,
          banos: Number(u.banos) || 0,
          ambientes: Number(u.ambientes) || 1,
          cocheras: Number(u.cocheras) || 0,
          antiguedad: 0,
          has_luz: edificio.has_luz,
          has_gas: edificio.has_gas,
          has_agua: edificio.has_agua,
          has_expensas: u.has_expensas,
          valor_expensas: u.valor_expensas || '0',
          has_abl: u.has_abl,
          tipo_abl: u.tipo_abl || null,
          valor_abl: u.valor_abl || '0',
          status: 'DISPONIBLE',
          es_edificio_pozo: false,
          edificio_id: edificioId,
          imagenes: buildingImages,
          planos: planosUrls,
          titulo: '',
          descripcion: '',
        };

        let res: any;
        if (planosFiles.length) {
          const fd = new FormData();
          fd.append('data', JSON.stringify(unitData));
          planosFiles.forEach((f) => fd.append('planos', f));
          res = await apiFetch('/admin/propiedades', { method: 'POST', body: fd });
        } else {
          res = await apiFetch('/admin/propiedades', { method: 'POST', body: JSON.stringify(unitData) });
        }
        if (!res?.success) throw new Error(res?.error || `No se pudo crear la unidad ${u.piso}/${u.departamento_unidad}`);
        const unitId = res?.data?.uid_prop;
        if (unitId) createdUnitIds.push(unitId);
      }

      toast.success('Edificio en pozo cargado con sus unidades');
      onSubmitSuccess?.();
    } catch (err: any) {
      // Rollback compensatorio: eliminar unidades y edificio creados parcialmente.
      for (const id of createdUnitIds) {
        try { await apiFetch(`/admin/propiedades/${id}`, { method: 'DELETE' }); } catch { /* best-effort */ }
      }
      if (edificioId) {
        try { await apiFetch(`/admin/propiedades/${edificioId}`, { method: 'DELETE' }); } catch { /* best-effort */ }
      }
      toast.error(err?.message || 'Error al guardar el edificio en pozo');
    } finally {
      setSubmitting(false);
    }
  };

  const { register, handleSubmit, formState: { errors } } = methods;

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(submit)} className="space-y-6 font-inter bg-white p-6 rounded-2xl ring-1 ring-inset ring-admin-border border-transparent shadow-sm max-w-5xl mx-auto">
        <div className="flex justify-between items-center border-b border-admin-border-subtle pb-4">
          <h2 className="text-xl font-bold font-jakarta text-renta-950 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-renta-600" /> Alta de Edificio en Pozo
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="bg-renta-50/30 p-5 rounded-2xl ring-1 ring-inset ring-admin-border border-transparent space-y-4">
              <h3 className="text-sm font-jakarta font-bold text-renta-900 flex items-center gap-2 mb-3">
                <Building2 className="h-4 w-4" /> Datos del Edificio
              </h3>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-renta-900">Constructora (Propietario) <span className="text-red-500">*</span></label>
                <select {...register('owner_id')} className={cn("w-full rounded-xl border bg-white px-4 py-2.5 text-sm", errors.owner_id ? "border-red-400" : "border-admin-border")}>
                  <option value="">Seleccionar constructora...</option>
                  {owners.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
                </select>
                {errors.owner_id && <p className="text-xs text-red-500 font-medium">{errors.owner_id.message as string}</p>}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-renta-900">Dirección <span className="text-red-500">*</span></label>
                <input {...register('direccion')} placeholder="Av. Corrientes 1234, Buenos Aires" className={cn("w-full rounded-xl border bg-white px-4 py-2.5 text-sm", errors.direccion ? "border-red-400" : "border-admin-border")} />
                {errors.direccion && <p className="text-xs text-red-500 font-medium">{errors.direccion.message as string}</p>}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input {...register('provincia')} placeholder="Provincia" className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent bg-white px-3 py-2 text-xs" />
                <input {...register('ciudad')} placeholder="Ciudad" className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent bg-white px-3 py-2 text-xs" />
                <input {...register('barrio')} placeholder="Barrio" className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent bg-white px-3 py-2 text-xs" />
              </div>
              <MapPicker />
            </div>

            <div className="bg-white p-5 rounded-2xl ring-1 ring-inset ring-admin-border border-transparent space-y-4">
              <h3 className="text-sm font-jakarta font-bold text-renta-900 flex items-center gap-2 mb-3">
                <Zap className="h-4 w-4" /> Servicios Comunes del Edificio
              </h3>
              {([['has_luz', 'Energía Eléctrica (Luz)'], ['has_gas', 'Gas Natural'], ['has_agua', 'Agua Corriente']] as const).map(([key, label]) => (
                <label key={key} className="flex items-center gap-3 p-3 bg-white rounded-xl ring-1 ring-inset ring-admin-border border-transparent cursor-pointer">
                  <input type="checkbox" {...register(key)} className="w-4 h-4 text-renta-600" />
                  <span className="text-sm font-semibold text-renta-900">{label}</span>
                </label>
              ))}
              <p className="text-[10px] text-renta-500">Expensas y ABL se aclaran por cada unidad funcional.</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-blue-50/30 p-5 rounded-2xl border border-blue-200 space-y-4">
              <h3 className="text-sm font-jakarta font-bold text-blue-900">Publicación (Landing)</h3>
              <input {...register('titulo')} placeholder="Título del edificio" className="w-full rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm" />
              <textarea {...register('descripcion')} rows={3} placeholder="Descripción del proyecto" className="w-full rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm resize-none" />
            </div>
            <div className="bg-renta-50/30 p-5 rounded-2xl ring-1 ring-inset ring-admin-border border-transparent">
              <GalleryUploader name="imagenes" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold font-jakarta text-renta-950">Unidades Funcionales</h3>
            <button type="button" onClick={addUnidad} className="inline-flex items-center gap-1.5 text-sm font-bold text-white bg-renta-900 hover:bg-renta-800 px-4 py-2 rounded-xl transition-colors">
              <Plus className="h-4 w-4" /> Agregar unidad
            </button>
          </div>
          {unidades.length === 0 && (
            <p className="text-sm text-renta-500 bg-renta-50/40 rounded-xl p-6 text-center">Agregá al menos una unidad funcional.</p>
          )}

          {unidades.map((u, i) => (
            <div key={i} className="rounded-2xl ring-1 ring-inset ring-admin-border border-transparent p-4 space-y-3 bg-renta-50/20">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-renta-950">Unidad {i + 1}</h4>
                <button type="button" onClick={() => removeUnidad(i)} className="text-renta-400 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-renta-500">Piso</label>
                  <input value={u.piso} onChange={(e) => updateUnidad(i, { piso: e.target.value })} className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" placeholder="2" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-renta-500">Depto / Unidad</label>
                  <input value={u.departamento_unidad} onChange={(e) => updateUnidad(i, { departamento_unidad: e.target.value })} className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" placeholder="A" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-renta-500">Valor pozo *</label>
                  <input type="number" value={u.valor_compra_pozo} onChange={(e) => updateUnidad(i, { valor_compra_pozo: e.target.value })} className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" placeholder="120000" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-renta-500">Superficie m²</label>
                  <input value={u.mts2} onChange={(e) => updateUnidad(i, { mts2: e.target.value })} className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" placeholder="55" />
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-renta-500">Ambientes</label>
                  <input type="number" value={u.ambientes} onChange={(e) => updateUnidad(i, { ambientes: Number(e.target.value) })} className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-renta-500">Habitaciones</label>
                  <input type="number" value={u.habitaciones} onChange={(e) => updateUnidad(i, { habitaciones: Number(e.target.value) })} className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-renta-500">Baños</label>
                  <input type="number" value={u.banos} onChange={(e) => updateUnidad(i, { banos: Number(e.target.value) })} className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-renta-500">Cocheras</label>
                  <input type="number" value={u.cocheras} onChange={(e) => updateUnidad(i, { cocheras: Number(e.target.value) })} className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2 rounded-lg ring-1 ring-inset ring-admin-border border-transparent p-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={u.has_expensas} onChange={(e) => updateUnidad(i, { has_expensas: e.target.checked })} className="w-4 h-4 text-renta-600" />
                    <span className="text-xs font-semibold text-renta-900">Expensas</span>
                  </label>
                  {u.has_expensas && (
                    <input value={u.valor_expensas} onChange={(e) => updateUnidad(i, { valor_expensas: e.target.value })} placeholder="Valor expensas" className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
                  )}
                </div>
                <div className="space-y-2 rounded-lg ring-1 ring-inset ring-admin-border border-transparent p-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={u.has_abl} onChange={(e) => updateUnidad(i, { has_abl: e.target.checked })} className="w-4 h-4 text-renta-600" />
                    <span className="text-xs font-semibold text-renta-900">ABL</span>
                  </label>
                  {u.has_abl && (
                    <>
                      <select value={u.tipo_abl} onChange={(e) => updateUnidad(i, { tipo_abl: e.target.value as any })} className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm">
                        <option value="">Modalidad</option>
                        <option value="fijo">Fijo mensual</option>
                        <option value="variable">Variable</option>
                      </select>
                      {u.tipo_abl === 'fijo' && (
                        <input value={u.valor_abl} onChange={(e) => updateUnidad(i, { valor_abl: e.target.value })} placeholder="Valor ABL" className="w-full rounded-lg ring-1 ring-inset ring-admin-border border-transparent px-3 py-2 text-sm" />
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase text-renta-500">Planos (PDF)</label>
                <input
                  type="file"
                  accept="application/pdf"
                  multiple
                  onChange={(e) => {
                    if (e.target.files) {
                      onPlanosChange(i, Array.from(e.target.files));
                      e.target.value = '';
                    }
                  }}
                  className="block w-full text-xs text-renta-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-renta-50 file:text-renta-700 file:font-semibold"
                />
                {u.planos.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {u.planos.map((p, pi) => (
                      <span key={pi} className="inline-flex items-center gap-1.5 text-xs bg-renta-50 text-renta-700 px-2.5 py-1.5 rounded-lg">
                        <FileText className="h-3 w-3" /> {p instanceof File ? p.name : `Plano ${pi + 1}`}
                        <button type="button" onClick={() => removePlano(i, pi)} className="text-renta-400 hover:text-red-500"><X className="h-3 w-3" /></button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 pt-5 border-t border-admin-border-subtle">
          {onCancel && (
            <button type="button" onClick={onCancel} className="px-5 py-2.5 rounded-xl ring-1 ring-inset ring-admin-border border-transparent text-sm font-bold text-renta-600 hover:bg-renta-50 transition-colors">
              Cancelar
            </button>
          )}
          <button type="submit" disabled={submitting} className="inline-flex items-center gap-2 bg-renta-900 text-white font-bold px-6 py-2.5 rounded-xl hover:bg-renta-800 disabled:opacity-50 transition-colors">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Guardar Edificio y Unidades
          </button>
        </div>
      </form>
    </FormProvider>
  );
}
