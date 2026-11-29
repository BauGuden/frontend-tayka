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

Crea un cliente OAuth de tipo aplicación web y registra `http://localhost:3001/tayka-api/auth/google/callback` como URI de redirección local. Configura `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_REDIRECT_URI` únicamente en NestJS. En producción registra la URL HTTPS correspondiente.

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
| `/demo` | Pruebas locales de interfaz, disponibles en desarrollo |

El registro de participación requiere sesión y billetera verificada. NestJS vuelve a validar la oferta, el destino, la cantidad y el cupo antes de guardar. El pago real y el seguimiento logístico posterior dependen de sus integraciones de servidor. La firma de vinculación verifica únicamente la dirección de la billetera.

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
