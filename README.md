# TAYKA

Next.js y TanStack Query conectan el marketplace con NestJS. El catálogo, los destinos, los precios y el progreso salen de la base de Tayka. Los importes se calculan con `decimal.js`.

## Desarrollo

Usa Node.js 24 y la versión de pnpm indicada en cada `package.json`. En `backend-tayka`, configura PostgreSQL en `.env` con `DATABASE_ENABLED=true` y ejecuta:

```powershell
pnpm migration:run
pnpm seed:run
pnpm start:dev
```

En `frontend-tayka`, ejecuta `pnpm dev` una vez y deja abierta la pestaña de `http://localhost:3001`. Turbopack aplica Fast Refresh cuando guardas componentes y estilos. Usa `pnpm start` para servir una compilación de producción. Next reenvía `/tayka-api` a `http://localhost:3000/api/v1` durante el desarrollo. Para un entorno desplegado con el mismo origen, compila con `NEXT_PUBLIC_API_BASE_URL=/tayka-api` y `TAYKA_API_PROXY_TARGET` apuntando a la URL interna de NestJS que incluye `/api/v1`. Configura `FRONTEND_URL` en NestJS con el origen público exacto.

### Google y billeteras

Crea un cliente OAuth de tipo **Aplicación web** en [Google Auth Platform](https://console.cloud.google.com/auth/overview). En **Branding**, configura el nombre TAYKA y el correo de soporte. En **Audience**, elige **External** para cuentas de Google ajenas a tu organización. En **Clients**, registra `http://localhost:3001/tayka-api/auth/google/callback` como URI de redirección autorizada de desarrollo. En el `.env` de `backend-tayka`, define:

```dotenv
FRONTEND_URL=http://localhost:3001
GOOGLE_CLIENT_ID=tu-id-de-cliente.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=tu-secreto-de-cliente
GOOGLE_REDIRECT_URI=http://localhost:3001/tayka-api/auth/google/callback
```

Reinicia NestJS. Abre `/registro`, elige **Comprador** o **Tienda** y continúa con Google. Para una prueba entre varios usuarios en distintos dispositivos, despliega TAYKA en una URL HTTPS común con acceso a la misma base de datos. Usa un cliente de producción con la URI `https://TU-DOMINIO/tayka-api/auth/google/callback`, configura el origen HTTPS en `FRONTEND_URL` y publica la app OAuth externa según lo indicado por Google Cloud. Mantén el ID y el secreto del lado del servidor. [Configurar credenciales de Google](https://developers.google.com/workspace/guides/create-credentials?hl=es) · [Audiencia OAuth](https://support.google.com/cloud/answer/15549945?hl=es)

Después de iniciar sesión, el comprador puede vincular Phantom u otra billetera compatible con Wallet Standard. La extensión firma un desafío de un solo uso. En un teléfono con HTTPS, «Abrir Phantom» abre un enlace temporal en la app. Tras firmar, el comprador vuelve al navegador donde inició sesión. La cuenta de Tayka conserva las direcciones verificadas.

## Recorridos

| Ruta | Experiencia |
| --- | --- |
| `/` | Banner, categorías, ofertas y compras colectivas públicas |
| `/mercado` | Búsqueda, filtros, imágenes y precios mayoristas |
| `/productos/[id]` | Fotos, variantes y ofertas |
| `/ofertas/[id]` | Proveedor, ahorro, destinos y compras colectivas |
| `/compras-colectivas/[id]` | Progreso, cantidad, entrega o retiro y registro de participación |
| `/actividad` | Cuenta de Google, billeteras e historial privado |
| `/registro` | Alta con Google como comprador o tienda |
| `/tienda` | Alta del comercio y publicación con foto, precio y lote público |
| `/demo` | Pruebas locales de interfaz, disponibles en desarrollo |

El registro de participación requiere sesión y billetera verificada. NestJS vuelve a validar la oferta, el destino, la cantidad y el cupo antes de guardar. En desarrollo, Compra colectiva y Mi cuenta pueden mostrar los pagos de prueba cuando NestJS tiene Solana Localnet habilitado. La confirmación y los reembolsos se consultan en la API. La firma de vinculación verifica únicamente la dirección de la billetera.

Una cuenta de comprador también puede abrir su tienda desde **Mi cuenta**. Al publicar se guardan el producto, la foto, la oferta y la compra colectiva en la misma transacción. La tienda declara su ciudad de retiro durante el registro y el precio se publica en bolivianos. Se aceptan fotos JPEG, PNG o WebP de hasta 2 MB.

Las imágenes de marca están en `public/brand`. La portada usa la identidad TAYKA suministrada y mantiene su mensaje y llamada a la acción en HTML editable. `tayka-campana.webp` es la campaña suministrada y `tayka-banner.png` es la propuesta generada con ImageGen.

## Verificación

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
```

Playwright tiene perfiles de escritorio y móvil. Se puede usar Chrome instalado con `TAYKA_TEST_BROWSER=chrome`.
