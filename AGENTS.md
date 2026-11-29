# TAYKA — guía para construir la experiencia web

## Misión del producto

TAYKA es un mercado de compras colectivas mayoristas para una hackathon de Solana. Su idea central no es vender unidades al precio minorista: una oferta mayorista se divide entre varias personas, cada comprador compromete una cantidad y la sala avanza hasta alcanzar el mínimo del lote. Cuando se completa, se notifica a los participantes y se ejecuta o confirma el flujo de compra en Solana.

La interfaz debe explicar esta idea en pocos segundos: **juntos alcanzamos el precio mayorista**. El progreso de una sala, el ahorro, la cantidad restante, el tiempo disponible y la confianza de la transacción deben dominar la experiencia.

## Estado real del sistema

- El backend es NestJS y su API local usa `http://localhost:3000/api/v1`.
- Swagger está disponible en desarrollo en `http://localhost:3000/api/v1/docs`.
- Los endpoints públicos actuales son únicamente `GET`. Sirven para catálogo, ofertas, salas y progreso.
- No existen todavía endpoints públicos para autenticarse, unirse a una sala, pagar, confirmar una firma ni recibir notificaciones.
- El módulo llamado `blockchain` conserva un modelo previo orientado a Stellar/Soroban. No debe presentarse como integración Solana.
- No simular capacidades inexistentes ni afirmar que una compra quedó registrada si solo cambió estado local del navegador.

Antes de implementar una integración, inspeccionar Swagger y `docs/TAYKA_MATRIZ_APIS_SWAGGER.md`. Si el contrato real difiere de este archivo, el contrato ejecutable y Swagger tienen prioridad.

## Alcance del frontend

Construir una aplicación responsive y lista para demo con estas experiencias:

1. **Inicio:** propuesta de valor inmediata, ofertas destacadas, salas próximas a completarse, explicación visual en tres pasos y prueba de integración con Solana Devnet.
2. **Mercado:** catálogo con búsqueda, categorías, marcas, ciudad, proveedor y estados de carga, vacío y error.
3. **Detalle del producto/oferta:** galería, variante, proveedor, precio mayorista, precio minorista de referencia, ahorro calculado con precisión decimal, lote mínimo, condiciones, destinos y CTA para entrar a una sala.
4. **Sala de compra:** cantidad comprometida, cantidad restante, porcentaje de avance, compradores, mínimo de compradores, precio fijado, cuenta regresiva, actividad reciente agregada y acción para participar.
5. **Flujo de participación:** conectar wallet, elegir cantidad, revisar total y ahorro, firmar, esperar confirmación y mostrar recibo con firma enlazada al explorador de Devnet.
6. **Actividad personal:** compromisos y estados de transacciones. Esta pantalla debe quedar detrás de la autenticación por wallet cuando exista el contrato backend correspondiente.

## Stack recomendado

- Next.js con App Router, React y TypeScript estricto.
- Tailwind CSS y componentes accesibles reutilizables. Puede usarse shadcn/ui como base, pero personalizarlo para evitar una apariencia genérica.
- TanStack Query para caché, revalidación y polling de progreso.
- React Hook Form y Zod para entradas y variables de entorno.
- `decimal.js` o una alternativa decimal; nunca convertir precios o cantidades del API a `number` para cálculos monetarios.
- Para código Solana nuevo, usar el stack oficial actual basado en `@solana/kit`, `@solana/react`, `@solana/kit-plugin-rpc` y `@solana/kit-plugin-wallet`. Usar Wallet Standard y Solana Devnet durante la hackathon.
- Encapsular Solana detrás de un adaptador propio para que UI, red y programa on-chain no queden acoplados.

No fijar versiones de paquetes de memoria. Verificar compatibilidad entre React, Next.js y el SDK oficial al instalar.

## Dirección visual

La estética debe sentirse como comercio colectivo confiable de Latinoamérica, no como un dashboard cripto genérico.

- Identidad: cálida, optimista y tangible; combinar tonos tierra/arcilla con verde profundo, marfil y un acento eléctrico asociado a Solana.
- Tipografía: una display con personalidad para titulares y una sans muy legible para datos y acciones.
- Usar fotografía o ilustración de productos reales en volumen, cajas y comunidad. Evitar monedas flotantes, neón excesivo y fondos espaciales.
- La barra o anillo de progreso de la sala es el elemento de marca: debe animarse con moderación al actualizarse y respetar `prefers-reduced-motion`.
- Mostrar la equivalencia visual del lote: por ejemplo, cajas completas y porciones ya reclamadas.
- El precio minorista debe aparecer como referencia; el precio colectivo y el ahorro son la jerarquía principal.
- Diseñar primero para móvil. El CTA de participar debe permanecer accesible sin tapar información crítica.
- Incluir skeletons estables, vacíos útiles, errores recuperables y contraste WCAG AA.

## Uso del API existente

Definir `NEXT_PUBLIC_API_BASE_URL`, con valor local por defecto solo en desarrollo. Mantener un cliente HTTP tipado y separar DTOs del dominio visual.

### Descubrimiento y catálogo

- `GET /geography/departamentos`
- `GET /geography/ciudades?departamentoId=...`
- `GET /catalog/categorias`
- `GET /catalog/marcas`
- `GET /catalog/productos?nombre=...&categoriaId=...&marcaId=...`
- `GET /catalog/productos/:id`
- `GET /catalog/productos/:id/variantes`
- `GET /catalog/variantes/:id`
- `GET /catalog/productos/:id/archivos`
- `GET /catalog/proveedores/:id`

### Ofertas y salas

- `GET /commerce/ofertas?ciudadId=...&varianteId=...&proveedorId=...`
- `GET /commerce/ofertas/:id`
- `GET /commerce/ofertas/:id/destinos`
- `GET /commerce/grupos`
- `GET /commerce/grupos/:id`
- `GET /commerce/grupos/:id/progreso`
- `GET /commerce/grupos/:id/participantes` devuelve los mismos agregados de progreso; no contiene identidades.

### Contenido auxiliar

- `GET /community/comentarios` exige exactamente uno de `productoId`, `ofertaId` o `grupoId`.
- `GET /community/resenas` exige exactamente uno de `productoId` o `proveedorId`.
- `GET /logistics/puntos-retiro?ciudadId=...`
- `GET /finance/medios-pago`

Los listados son arreglos sin `total`. Usan `page` desde 1 y `limit` hasta 100. UUID inválidos producen 400. Precios, cantidades, coordenadas y contadores pueden llegar como texto. Las fechas son ISO 8601.

## Composición de datos

El backend devuelve recursos normalizados. La tarjeta que ve el usuario debe componerse sin asumir joins inexistentes:

1. Producto → variantes y archivos.
2. Variante → ofertas vigentes.
3. Oferta → proveedor y destinos.
4. Oferta → grupos disponibles.
5. Grupo → progreso agregado.

Evitar una cascada N+1 ilimitada. Aplicar caché, deduplicación, carga diferida y concurrencia acotada. Si el volumen hace inviable esta composición, proponer un endpoint agregador/BFF en vez de ocultar el problema en el cliente.

## Actualización de una sala

- Mientras la sala esté visible, consultar `/commerce/grupos/:id/progreso` cada 3–5 segundos.
- Pausar polling cuando la pestaña no esté visible y revalidar al recuperar foco.
- Animar únicamente diferencias confirmadas por el servidor.
- Calcular `restante = max(cantidadMinima - cantidad, 0)` con decimales exactos.
- El progreso visual nunca debe ser negativo ni superar 100 %, aunque se permita sobreasignación en el dominio.
- Si vence `plazoAdhesion` o el grupo deja de ser público, bloquear el CTA y refrescar su estado.

## Contrato faltante para una compra Solana real

No implementar el botón de compra como una transferencia arbitraria desde el navegador. Coordinar y añadir contratos backend/programa equivalentes a:

- `POST /auth/solana/challenge`: nonce de un solo uso.
- `POST /auth/solana/verify`: verifica mensaje firmado, dominio, nonce, expiración y wallet.
- `POST /commerce/grupos/:id/participaciones/prepare`: valida cupo/precio y devuelve una transacción o instrucciones de Devnet asociadas al grupo, cantidad, wallet e idempotency key.
- `POST /commerce/grupos/:id/participaciones/confirm`: recibe la firma, verifica confirmación on-chain y registra la participación de forma idempotente.
- `GET /commerce/grupos/:id/mi-participacion`: estado privado del comprador autenticado.

El programa on-chain debe definir explícitamente custodia, objetivo del lote, cierre exitoso, cancelación, expiración y reembolso. La firma de wallet demuestra autorización; no debe aceptarse como prueba de pago sin verificar la transacción y sus cuentas/instrucciones en el servidor.

Hasta que existan esos contratos, ofrecer un **modo demo visible**:

- Los datos públicos siguen viniendo del backend real.
- El flujo de wallet puede conectarse a Devnet y firmar un mensaje de demostración.
- La UI debe rotular claramente `Demo — no registra una compra`.
- No alterar el progreso real de la sala con estado local ni mostrar confirmación de pago falsa.

## Estados del flujo Solana

Modelar la participación como una máquina de estados observable:

`idle → wallet_required → reviewing → awaiting_signature → submitted → confirming → confirmed`

Ramas de error: rechazo del usuario, saldo insuficiente, simulación fallida, bloque expirado, RPC temporal, transacción fallida, confirmación tardía y participación ya registrada. Permitir reintentos seguros únicamente con idempotencia y sin inducir una segunda compra.

Mostrar red, wallet abreviada, cantidad, total, comisión estimada, firma y enlace al explorador. Nunca solicitar una seed phrase ni clave privada.

## Calidad y demo

- El recorrido principal debe funcionar con teclado y en 360 px de ancho.
- No introducir secretos ni RPC privados en variables `NEXT_PUBLIC_*`.
- Añadir pruebas unitarias para cálculos de progreso/ahorro y pruebas de componentes para estados de wallet.
- Añadir Playwright para: explorar catálogo, abrir oferta, entrar a sala, error de API, conexión simulada y confirmación demo.
- Probar con API vacía, lenta, 400, 404 y 503.
- Mantener un dataset de demo reproducible en seeds del backend; no esconder mocks dentro de producción.
- Antes de entregar, ejecutar typecheck, lint, tests, build y una revisión visual móvil/escritorio.

## Criterios de aceptación de la hackathon

- En menos de 10 segundos un juez entiende qué se compra, por qué cuesta menos y qué falta para completar el lote.
- Catálogo, ofertas, salas y progreso provienen del backend real.
- La wallet se conecta mediante Wallet Standard en Solana Devnet.
- Una operación real solo se declara exitosa después de confirmación on-chain y verificación backend.
- La demo sigue siendo comprensible cuando la wallet no está instalada o el RPC falla.
- No se atribuye a Solana ninguna parte heredada de Stellar/Soroban.
- La interfaz tiene identidad propia, rendimiento razonable y estados accesibles; no parece una plantilla sin personalizar.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
