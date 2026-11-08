# UX Tabler 01 · Pruebas

Fecha: 2026-11-08. Encargo de Sebastián: iniciar el rediseño de las cuatro interfaces en `pruebas`, siguiendo Tabler y `design.md` de la bóveda Zonatia.

## Resultado

Navegación agrupada con permisos existentes; inicio orientado al trabajo diario; cobranzas con búsqueda, filtros, tabla y tarjetas móviles; formulario con etiquetas y foco contenido; resultado persistente de pago confirmado y recibo pendiente. La consulta de recibos desde el listado continúa pendiente de conexión.

## Base común

`@tabler/core` 1.7.3 y `@tabler/icons-react` 3.50.0, fijados en package.json y bun.lock. La hoja de Tabler se importa en una capa propia, por debajo de las utilidades de Tailwind. React controla navegación, menú y diálogos; no se añade el JavaScript de Bootstrap. Los tokens y componentes comunes están en `src/styles/zonatia.css` y `src/components/ui/ZonatiaUI.tsx`; se mantienen idénticos entre interfaces independientes.

Fuente: [Tabler para React](https://docs.tabler.io/ui/getting-started/frameworks/react/) y [personalización](https://docs.tabler.io/ui/getting-started/customize/), consultadas el 2026-11-08.

## Validación y límites

Compilación, comprobaciones de tipos y revisión de escritorio/móvil se registran por revisión en la bóveda Zonatia. Las vistas aisladas usan adaptadores externos y datos ficticios: no validan Clerk, permisos del servidor, persistencia ni integraciones reales. No hay cambios de API ni de main en esta entrega.

La idempotencia de pagos y la recuperación de documentos en el servidor requieren validación integrada aparte; un bloqueo de botón no ofrece esa garantía. La revisión móvil es una simulación de navegador.

Para volver atrás, recuperar el despliegue de interfaz anterior desde su commit y conservar la configuración de entorno. Esta entrega no tiene migraciones ni cambios de datos.
