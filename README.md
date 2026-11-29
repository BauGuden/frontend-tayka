# TAYKA

## Modo presentación

Ejecuta `pnpm dev` y abre `http://localhost:3001`. La portada y las páginas `/demo/*` funcionan sin NestJS, PostgreSQL ni RPC. Hay cuatro productos, tres perfiles de ejemplo y acceso por correo y contraseña de prueba. Las cuentas creadas desde «Registrarme» se guardan en el navegador, con una derivación PBKDF2 de la contraseña. Usa datos inventados. Desde «Mis pedidos» puedes filtrar por tipo de wallet, abrir cada reserva y copiar su firma de mensaje, incluso después de recargar o volver a iniciar sesión.

En la sala de papel higiénico, cuatro compradores de ejemplo ya reservaron 12 de 16 rollos. Reserva dos como Ana, cambia a Diego y reserva los dos restantes para cerrar el lote. El stock y los compradores únicos se calculan al leer las reservas. Los datos y el acceso de demostración se guardan en el navegador y se comparten entre sus pestañas. Para repetir el recorrido, usa «Reiniciar demo» desde el menú de sesión. El reinicio borra las reservas de prueba y cierra la sesión. Las cuentas de demostración creadas en ese navegador se conservan.

La pasarela muestra el total en Bs y un equivalente en SOL calculado con una cotización ficticia. La wallet de prueba usa Solana Kit para generar una clave temporal y firmar y verificar un mensaje de intención. La opción «Usar mi wallet Devnet» conecta una extensión Wallet Standard para firmar ese mensaje de demostración. El comprobante es local. La firma requiere HTTPS o un origen localhost. Para presentar en un teléfono físico, sirve el frontend por HTTPS.

Las páginas de integración con NestJS siguen accesibles desde `/en-vivo`. El modo presentación y la integración usan datos independientes.

## Arquitectura y sistema visual

Next.js App Router define las rutas. Los componentes cliente consultan NestJS con TanStack Query, caché compartida y polling visible cada 4 s. Los DTOs reflejan Swagger y los cálculos de comercio usan decimales. El adaptador Solana contiene la conexión y la firma de demostración.

| Ruta | Experiencia |
| --- | --- |
| `/` | Mercado y salas de demostración |
| `/demo/salas/[id]` | Cupo, revisión, pasarela y comprobante local |
| `/demo/actividad` | Reservas del perfil de ejemplo |
| `/en-vivo` | Propuesta, ofertas reales y prueba de RPC Devnet |
| `/mercado` | Catálogo y filtros |
| `/productos/[id]` | Producto, galería, variantes y ofertas |
| `/ofertas/[id]` | Precio, ahorro, proveedor, destinos y salas |
| `/salas/[id]` | Progreso, cuenta regresiva y participación demo |
| `/actividad` | Disponibilidad de actividad privada |

La paleta usa marfil, verde profundo, terracota y acento violeta para Devnet. Los titulares usan serif y el contenido operativo usa sans. El progreso, el ahorro y la cantidad restante tienen prioridad en las vistas de compra.

## Desarrollo

Usa Node.js 24 y pnpm. Arranca NestJS y su PostgreSQL. La demo con datos necesita productos, ofertas vigentes y salas abiertas en el backend. Ejecuta `pnpm install` y `pnpm dev` en el frontend. El frontend usa el puerto 3001 y el backend el 3000. En desarrollo, Next reenvía `/tayka-api` a `http://localhost:3000/api/v1` para mantener las consultas en el mismo origen. Para un despliegue, define `NEXT_PUBLIC_API_BASE_URL` al compilar y habilita el origen del frontend en el backend si son distintos.

Swagger se publica en `/api/v1/docs` y `/api/v1/docs-json`. El esquema generado desde el módulo NestJS y la matriz del backend documentan 38 rutas GET. Las relaciones se cargan al abrir las vistas y las listas usan páginas o lotes acotados. Para indexar ofertas por producto y ordenar todas las salas por progreso a escala, el backend necesitaría un endpoint agregador con paginación y ordenamiento.

## Contrato pendiente para compras

- `POST /auth/solana/challenge` entrega nonce de un solo uso, dominio y vencimiento.
- `POST /auth/solana/verify` verifica esos datos y la firma de la wallet antes de emitir una sesión.
- `POST /commerce/grupos/:id/participaciones/prepare` valida cupo, precio, cantidad y wallet. Emite instrucciones o transacción Devnet y vincula la clave de idempotencia a la intención.
- `POST /commerce/grupos/:id/participaciones/confirm` verifica confirmación, programa, cuentas e instrucciones en servidor y registra la participación de forma idempotente.
- `GET /commerce/grupos/:id/mi-participacion` devuelve el estado privado con sesión válida.

El API público de progreso entrega solamente totales, sin un historial cronológico de actividad. La sala muestra la hora de la última lectura y los agregados vigentes.

El programa debe definir custodia, objetivo del lote, cierre, cancelación, expiración y reembolsos. Los cambios de cupo y confirmación deben tolerar concurrencia y reintentos. El demo actual firma un mensaje local y muestra el comprobante de firma. El explorador enlaza la cuenta en Devnet porque existe una firma de mensaje sin transacción.

## Verificación

Ejecuta `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm exec playwright install chromium`, `pnpm test:e2e` y `pnpm build`. Las respuestas controladas y la wallet simulada pertenecen únicamente a las pruebas Playwright.

Para poblar una base local de demostración con las migraciones aplicadas, ejecuta `psql -v ON_ERROR_STOP=1 -f demo/tayka.sql` con la conexión PostgreSQL de desarrollo. La semilla registra un lote al 76 %, con 24 cajas y un comprador pendientes para alcanzar los mínimos. Volver a ejecutarla renueva los plazos. El frontend consulta el resultado a través de NestJS.
