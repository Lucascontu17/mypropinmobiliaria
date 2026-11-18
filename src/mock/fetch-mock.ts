// Interceptor global de fetch para mypropinmobiliaria - rama MOCK
// Cubre los endpoints que se consumen con fetch nativo (useInmobiliaria, useApi, uploads).
import { MOCK_PROPIETARIOS } from './eden-mock';

function mockJsonRes(data: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => data,
    text: async () => JSON.stringify(data),
    headers: new Headers({ "content-type": "application/json" }),
  };
}

// ─── TICKETS DE SOPORTE ───
const MOCK_TICKETS = [
  {
    id: "ticket-1",
    subject: "Error al generar boleta de servicios",
    description: "Al intentar descargar la boleta de luz de un inquilino, el PDF queda en blanco.",
    category: "Consulta Técnica",
    status: "en_curso",
    priority: "alta",
    current_level: 2,
    created_at: "2026-08-18T10:30:00Z",
    updated_at: "2026-08-21T14:00:00Z",
    closed_at: null,
  },
  {
    id: "ticket-2",
    subject: "Consulta sobre aumento por ICL",
    description: "Queremos confirmar cómo se aplica el índice ICL en los contratos con periodicidad semestral.",
    category: "Consulta Técnica",
    status: "pendiente",
    priority: "media",
    current_level: 1,
    created_at: "2026-08-20T09:15:00Z",
    updated_at: "2026-08-20T09:15:00Z",
    closed_at: null,
  },
  {
    id: "ticket-3",
    subject: "Sugerencia: exportar cobranzas a Excel",
    description: "Estaría bueno poder exportar la cuenta corriente a un archivo Excel.",
    category: "Sugerencia",
    status: "cerrado",
    priority: "baja",
    current_level: 1,
    created_at: "2026-07-10T12:00:00Z",
    updated_at: "2026-07-12T16:30:00Z",
    closed_at: "2026-07-12T16:30:00Z",
  },
  {
    id: "ticket-4",
    subject: "Problema con facturación de suscripción",
    description: "Me llegó el doble de lo esperado en la última cuota de suscripción.",
    category: "Facturación",
    status: "pendiente",
    priority: "alta",
    current_level: 2,
    created_at: "2026-08-21T08:00:00Z",
    updated_at: "2026-08-21T08:00:00Z",
    closed_at: null,
  },
  {
    id: "ticket-5",
    subject: "No puedo cargar fotos de una propiedad",
    description: "Al subir imágenes desde el celular, la carga se corta y no guarda.",
    category: "Consulta Técnica",
    status: "en_curso",
    priority: "media",
    current_level: 1,
    created_at: "2026-08-19T15:45:00Z",
    updated_at: "2026-08-20T10:20:00Z",
    closed_at: null,
  },
  {
    id: "ticket-6",
    subject: "Consulta sobre comisiones de propietarios",
    description: "¿Cómo configuro comisión fija para un propietario en particular?",
    category: "Consulta Técnica",
    status: "cerrado",
    priority: "baja",
    current_level: 1,
    created_at: "2026-06-25T11:00:00Z",
    updated_at: "2026-06-26T09:10:00Z",
    closed_at: "2026-06-26T09:10:00Z",
  },
];

const MOCK_MESSAGES: Record<string, Array<{ id: string; sender_role: string; sender_name: string; content: string; created_at: string }>> = {
  "ticket-1": [
    { id: "m1-1", sender_role: "inmobiliaria", sender_name: "Propiedades del Plata", content: "Hola, no puedo descargar la boleta de luz del inquilino: el PDF sale en blanco.", created_at: "2026-08-18T10:30:00Z" },
    { id: "m1-2", sender_role: "hiperadmin", sender_name: "Soporte Zonatia", content: "Hola, gracias por avisar. ¿Nos confirmás el navegador y sistema operativo?", created_at: "2026-08-18T11:05:00Z" },
    { id: "m1-3", sender_role: "inmobiliaria", sender_name: "Propiedades del Plata", content: "Chrome 127 en Windows 11.", created_at: "2026-08-18T11:20:00Z" },
    { id: "m1-4", sender_role: "hiperadmin", sender_name: "Soporte Zonatia", content: "Perfecto, lo estamos revisando y te actualizamos por acá.", created_at: "2026-08-18T11:40:00Z" },
  ],
  "ticket-3": [
    { id: "m3-1", sender_role: "inmobiliaria", sender_name: "Propiedades del Plata", content: "Sería útil exportar a Excel la cuenta corriente.", created_at: "2026-07-10T12:00:00Z" },
    { id: "m3-2", sender_role: "hiperadmin", sender_name: "Soporte Zonatia", content: "¡Gracias por la sugerencia! Ya está en nuestro roadmap.", created_at: "2026-07-12T16:30:00Z" },
  ],
  "ticket-4": [
    { id: "m4-1", sender_role: "inmobiliaria", sender_name: "Propiedades del Plata", content: "La última cuota de suscripción vino duplicada, ¿pueden revisar?", created_at: "2026-08-21T08:00:00Z" },
  ],
  "ticket-5": [
    { id: "m5-1", sender_role: "inmobiliaria", sender_name: "Propiedades del Plata", content: "Al subir fotos desde el celular la carga se corta.", created_at: "2026-08-19T15:45:00Z" },
    { id: "m5-2", sender_role: "hiperadmin", sender_name: "Soporte Zonatia", content: "¿Probaste con menos imágenes a la vez?", created_at: "2026-08-20T10:20:00Z" },
  ],
  "ticket-6": [
    { id: "m6-1", sender_role: "inmobiliaria", sender_name: "Propiedades del Plata", content: "¿Cómo configuro comisión fija para un propietario?", created_at: "2026-06-25T11:00:00Z" },
    { id: "m6-2", sender_role: "hiperadmin", sender_name: "Soporte Zonatia", content: "Desde Propietarios > Editar podés elegir el tipo de comisión.", created_at: "2026-06-26T09:10:00Z" },
  ],
};

// ─── CUOTAS EN POZO ───
const EDIFICIOS_POZO = [
  { id: "edificio-pozo-1", direccion: "Torre Alvear 1200, Palermo", valor: 18500000, cuotas: 12 },
  { id: "edificio-pozo-2", direccion: "Torre Juncal 1500, Belgrano", valor: 21000000, cuotas: 24 },
  { id: "edificio-pozo-3", direccion: "Torre Quintana 1800, Recoleta", valor: 24000000, cuotas: 36 },
];

const MOCK_UNIDADES_POZO = Array.from({ length: 9 }, (_, i) => {
  const ed = EDIFICIOS_POZO[Math.floor(i / 3)];
  const comprador = i % 3 !== 0 ? MOCK_PROPIETARIOS[i % 22] : null;
  const pagadas = i % 3 === 0 ? 0 : i % 3 === 1 ? Math.floor(ed.cuotas / 2) : ed.cuotas;
  const montoCuota = Math.round(ed.valor / ed.cuotas);
  const abonado = montoCuota * pagadas;
  return {
    uid_prop: `unidad-pozo-${i + 1}`,
    edificio_id: ed.id,
    piso: String((i % 3) + 1),
    departamento_unidad: String.fromCharCode(65 + (i % 3)),
    valor_compra_pozo: String(ed.valor),
    comprador_id: comprador ? comprador.id : null,
    comprador_nombre: comprador ? comprador.nombre : null,
    edificio_direccion: ed.direccion,
    forma_pago_pozo: comprador ? "cuotas" : null,
    cantidad_cuotas: comprador ? ed.cuotas : null,
    usa_credito_bancario: i % 2 === 0,
    total_cuotas: comprador ? ed.cuotas : 0,
    total_abonado: abonado,
    saldo: ed.valor - abonado,
    estado_cuotas: comprador ? (pagadas >= ed.cuotas ? "PAGADO" : "PARCIAL") : "SIN_CUOTAS",
  };
});

const MOCK_CUOTAS_POZO: Record<string, Array<Record<string, unknown>>> = {};
const MOCK_PAGOS_POZO: Record<string, Array<Record<string, unknown>>> = {};

MOCK_UNIDADES_POZO.forEach((u) => {
  const n = u.cantidad_cuotas || 12;
  const total = Number(u.valor_compra_pozo || 0);
  const montoCuota = Math.round(total / n);
  const cuotasPagadas = u.total_cuotas > 0 ? Math.floor(u.total_abonado / montoCuota) : 0;

  const cuotas = Array.from({ length: n }, (_, k) => {
    const pagada = k < cuotasPagadas;
    return {
      id: `${u.uid_prop}-cuota-${k + 1}`,
      unidad_id: u.uid_prop,
      inmobiliaria_id: "imm_001",
      comprador_id: u.comprador_id,
      numero_cuota: k + 1,
      concepto: k === 0 ? "Entrega inicial" : k === n - 1 ? "Cuota final (posesión)" : `Cuota ${k + 1}`,
      monto: String(montoCuota),
      fecha_vencimiento: `2026-${String(8 + (k % 6)).padStart(2, "0")}-15`,
      monto_abonado: pagada ? String(montoCuota) : "0",
      status: u.total_cuotas === 0 ? "PENDIENTE" : pagada ? "PAGADO" : "PENDIENTE",
      created_at: "2026-05-01T10:00:00Z",
      updated_at: "2026-08-01T10:00:00Z",
    };
  });
  MOCK_CUOTAS_POZO[u.uid_prop] = cuotas;

  const pagos: Array<Record<string, unknown>> = [];
  for (let k = 0; k < cuotasPagadas; k++) {
    pagos.push({
      id: `${u.uid_prop}-pago-${k + 1}`,
      cuota_id: `${u.uid_prop}-cuota-${k + 1}`,
      inmobiliaria_id: "imm_001",
      monto: String(montoCuota),
      fecha: `2026-0${6 + (k % 3)}-10`,
      metodo: k % 2 === 0 ? "Transferencia" : "Efectivo",
      comprobante_url: null,
      created_at: `2026-0${6 + (k % 3)}-10T12:00:00Z`,
    });
  }
  MOCK_PAGOS_POZO[u.uid_prop] = pagos;
});

// ─── BORRADORES ───
const MOCK_BORRADORES = [
  { id: "draft-1", titulo: "Departamento 3 ambientes en Palermo", data: {}, updated_at: "2026-11-17T10:30:00Z" },
  { id: "draft-2", titulo: "Casa con patio en Belgrano", data: {}, updated_at: "2026-11-16T09:15:00Z" },
];

// ─── ADDONS ACTIVOS (forma que consume useActiveAddons: res.addons) ───
const MOCK_MY_ADDONS = [
  { id: "addon-1", nombre: "Logo Personalizado en Panel", descripcion: "Muestra el logo propio de tu inmobiliaria en el panel de gestión.", costo_mensual: 15000, is_acquired: true, icon_tag: "🏢" },
  { id: "addon-2", nombre: "Zonatia AI Copilot", descripcion: "Genera descripciones atractivas y optimizadas para SEO en cada propiedad.", costo_mensual: 300, is_acquired: true, icon_tag: "🤖" },
  { id: "addon-3", nombre: "Borradores Ilimitados", descripcion: "Mantené cualquier cantidad de borradores abiertos a la vez.", costo_mensual: 9000, is_acquired: false, icon_tag: "📝" },
];

// ─── ACM (Análisis Comparativo de Mercado) ───
const MOCK_ACM_RESULT = {
  testigos: [
    { uid_prop: "t1", titulo: "Depto 3 amb en Palermo", direccion: "Av. Santa Fe 3000", barrio: "Palermo", mts2: "78", ambientes: 3, valor_venta: "230000", precio_cierre: "218000", moneda: "USD", antiguedad: 8, habitaciones: 2, banos: 2, cocheras: 1, piso: "5", tipo_inmueble: "departamento", status: "VENDIDA" },
    { uid_prop: "t2", titulo: "Depto 3 amb luminoso", direccion: "Honduras 4200", barrio: "Palermo", mts2: "82", ambientes: 3, valor_venta: "245000", precio_cierre: "232000", moneda: "USD", antiguedad: 5, habitaciones: 2, banos: 2, cocheras: 1, piso: "3", tipo_inmueble: "departamento", status: "VENDIDA" },
    { uid_prop: "t3", titulo: "Depto 3 amb a estrenar", direccion: "Gorriti 5100", barrio: "Palermo", mts2: "75", ambientes: 3, valor_venta: "238000", precio_cierre: "225000", moneda: "USD", antiguedad: 0, habitaciones: 2, banos: 2, cocheras: 0, piso: "7", tipo_inmueble: "departamento", status: "VENDIDA" },
    { uid_prop: "t4", titulo: "Depto 3 amb con balcón", direccion: "Nicaragua 4800", barrio: "Palermo", mts2: "85", ambientes: 3, valor_venta: "255000", precio_cierre: "240000", moneda: "USD", antiguedad: 12, habitaciones: 2, banos: 2, cocheras: 1, piso: "2", tipo_inmueble: "departamento", status: "VENDIDA" },
  ],
  estadisticas: {
    cantidad: 14,
    precio_promedio: 232500,
    precio_mediana: 225000,
    precio_minimo: 185000,
    precio_maximo: 320000,
    rango_recomendado: { desde: 210000, hasta: 248000 },
    precio_por_m2_promedio: 2350,
  },
  metada: {
    moneda: "USD",
    consulta: { tipo_inmueble: "departamento", operacion: "venta", barrio: "Palermo", ambientes: 3, mts2: 80 },
  },
};

// Respuestas keyed por subpath de la URL (formas alineadas a cada consumidor)
const API_MOCK: Record<string, unknown> = {
  "/admin/me": {
    data: {
      nombre: "Propiedades del Plata",
      logo_url: "",
      enviar_whatsapp_rollover: true,
      enviar_email_onboarding: true,
      twilio_phone: "+54 11 4500-1234",
      slug: "propiedades-del-plata",
      suscripcion: {
        status: "activa",
        isBlocked: false,
        is_vip: false,
        fecha_vencimiento: "2026-06-15",
        proximo_pago: "2026-05-15",
      },
    },
  },
  "/public/upload": { url: "https://placehold.co/600x400/428c8a/white?text=Upload" },
};

const _origFetch = window.fetch;

window.fetch = async function mockFetch(input: RequestInfo | URL, init?: RequestInit) {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const method = (init?.method || "GET").toUpperCase();

  if (!url.includes("api.zonatia.com") && !url.includes("localhost") && !url.includes("api/v1")) {
    return _origFetch(input, init);
  }

  await new Promise((r) => setTimeout(r, 200));

  // Soporte: mensajes de un ticket
  if (url.includes("/soporte/tickets/") && url.includes("/messages")) {
    const ticketId = url.split("/soporte/tickets/")[1]?.split("/messages")[0];
    return mockJsonRes({ success: true, data: MOCK_MESSAGES[ticketId] || [] }) as unknown as Response;
  }

  // Soporte: listado o creación de tickets
  if (url.includes("/soporte/tickets")) {
    if (method === "POST") {
      return mockJsonRes({ success: true, data: { id: "ticket-new" } }) as unknown as Response;
    }
    return mockJsonRes({ success: true, data: MOCK_TICKETS }) as unknown as Response;
  }

  // Cuotas en pozo: registrar pago de una cuota
  if (url.includes("/admin/cuotas-pozo/") && url.endsWith("/pagos")) {
    return mockJsonRes({ success: true, data: { id: "pago-pozo-new" } }) as unknown as Response;
  }

  // Cuotas en pozo: detalle de una unidad
  if (url.includes("/admin/cuotas-pozo/")) {
    const unidadId = url.split("/admin/cuotas-pozo/")[1]?.split("?")[0] || "";
    const unidad = MOCK_UNIDADES_POZO.find((x) => x.uid_prop === unidadId) || MOCK_UNIDADES_POZO[0];
    return mockJsonRes({
      success: true,
      unidad,
      cuotas: MOCK_CUOTAS_POZO[unidad.uid_prop] || [],
      pagos: MOCK_PAGOS_POZO[unidad.uid_prop] || [],
    }) as unknown as Response;
  }

  // Cuotas en pozo: listado de unidades
  if (url.includes("/admin/cuotas-pozo")) {
    return mockJsonRes({ success: true, unidades: MOCK_UNIDADES_POZO }) as unknown as Response;
  }

  // Asignar comprador a una unidad en pozo
  if (url.includes("/admin/propiedades/") && url.includes("/asignar-comprador")) {
    return mockJsonRes({ success: true }) as unknown as Response;
  }

  // Alta de edificio / unidad en pozo (POST /admin/propiedades)
  if (url.includes("/admin/propiedades") && method === "POST") {
    return mockJsonRes({ success: true, data: { uid_prop: "prop-pozo-new", imagenes: [] } }) as unknown as Response;
  }

  // Propietarios: alta rápida (POST) y listado (GET) para el selector de comprador
  if (url.includes("/admin/owners") && method === "POST") {
    return mockJsonRes({ success: true, data: { id: "propietario-new", nombre: "Nuevo Propietario" } }) as unknown as Response;
  }
  if (url.includes("/admin/owners")) {
    return mockJsonRes({ success: true, owners: MOCK_PROPIETARIOS }) as unknown as Response;
  }

  // Borradores: actualizar (PUT), eliminar (DELETE), crear (POST) y listar (GET)
  if (url.includes("/borradores/") && (method === "PUT" || method === "DELETE")) {
    const id = url.split("/borradores/")[1]?.split("?")[0] || "";
    return mockJsonRes({ success: true, data: { id } }) as unknown as Response;
  }
  if (url.includes("/borradores") && method === "POST") {
    return mockJsonRes({ success: true, data: { id: "draft-new" } }) as unknown as Response;
  }
  if (url.includes("/borradores")) {
    return mockJsonRes({
      success: true,
      borradores: MOCK_BORRADORES,
      limits: { used: MOCK_BORRADORES.length, limit: 3, unlimited: false },
    }) as unknown as Response;
  }

  // IA: generación de copy para propiedades
  if (url.includes("/ai/generate-copy")) {
    return mockJsonRes({
      success: true,
      data: {
        titulo: "Hermoso departamento de 3 ambientes en Palermo",
        descripcion: "Descripción optimizada para SEO. Luminoso departamento de 3 ambientes en el corazón de Palermo, ideal para quienes buscan confort y cercanía a los mejores bares, restaurantes y espacios verdes de la ciudad. Cuenta con balcón, cocina integrada y excelente distribución.",
      },
    }) as unknown as Response;
  }

  // ACM: consulta comparativa y cierre de venta
  if (url.includes("/admin/acm/consultar")) {
    return mockJsonRes({ success: true, data: MOCK_ACM_RESULT }) as unknown as Response;
  }
  if (url.includes("/admin/acm/aportar-cierre")) {
    return mockJsonRes({ success: true, data: { puntos_otorgados: 150, nuevo_balance: 500 } }) as unknown as Response;
  }

  // Marketplace: addons activos (forma res.addons)
  if (url.includes("/marketplace/my-addons")) {
    return mockJsonRes({ addons: MOCK_MY_ADDONS }) as unknown as Response;
  }

  for (const [path, data] of Object.entries(API_MOCK)) {
    if (url.includes(path)) {
      return mockJsonRes(data) as unknown as Response;
    }
  }

  return mockJsonRes({ data: [] }) as unknown as Response;
} as typeof window.fetch;
