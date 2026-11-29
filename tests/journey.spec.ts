import { expect, test } from '@playwright/test';
import { installTestWallet } from './wallet-fixture';

const product = { id: '10000000-0000-4000-8000-000000000001', nombre: 'Café de los Yungas' };
const variant = { id: '10000000-0000-4000-8000-000000000002', productoId: product.id, nombre: 'Bolsa de café', unidad: 'paquete' };
const provider = { id: '10000000-0000-4000-8000-000000000003', nombreComercial: 'Cooperativa' };
const offer = { id: '10000000-0000-4000-8000-000000000004', titulo: 'Lote de café', varianteId: variant.id, proveedorId: provider.id,
  precioUnitario: '18', precioMinoristaReferencia: '24', codigoMoneda: 'BOB', cantidadMinimaPedido: '100', cantidadMaxima: '110', minimoCompradores: 10 };
const room = { id: '10000000-0000-4000-8000-000000000005', codigoGrupo: 'CAFÉ-01', ofertaId: offer.id,
  plazoAdhesion: '2099-01-01T00:00:00Z', estado: 'abierto', precioFijado: '18', codigoMoneda: 'BOB' };
const snapshot = { grupoId: room.id, cantidad: '76', cantidadMinima: '100', compradores: '7', minimoCompradores: 10 };
const city = { id: '10000000-0000-4000-8000-000000000006', nombre: 'La Paz' };
const destination = { id: '10000000-0000-4000-8000-000000000007', ciudadId: city.id, modalidadEntrega: 'retiro', costoEnvioEstimado: '0' };
const address = '11111111111111111111111111111111';
const participation = { id: 'participacion-1', titulo: offer.titulo, codigoGrupo: room.codigoGrupo, grupoId: room.id, estado: 'activo', moneda: 'BOB', cantidad: '2', totalAdeudado: '36', modalidadEntrega: 'retiro' };

test('catálogo, oferta, compra colectiva, vinculación Phantom y participación registrada por la API', async ({ page }) => {
  await installTestWallet(page, true);
  let linked = false;
  let committed = false;
  let signedIn = true;
  const data: Record<string, unknown> = {
    'catalog/productos': [product], [`catalog/productos/${product.id}`]: product,
    [`catalog/productos/${product.id}/variantes`]: [variant],
    [`catalog/variantes/${variant.id}`]: variant, [`catalog/proveedores/${provider.id}`]: provider,
    'commerce/ofertas': [offer], [`commerce/ofertas/${offer.id}`]: offer,
    'commerce/grupos': [room], [`commerce/grupos/${room.id}`]: room,
    [`commerce/ofertas/${offer.id}/destinos`]: [destination], 'geography/ciudades': [city],
  };
  await page.route('**/tayka-api/**', route => {
    const path = new URL(route.request().url()).pathname.slice('/tayka-api/'.length);
    if (path === 'auth/sesion') return signedIn
      ? route.fulfill({ json: { usuario: { nombres: 'Ana' }, billeteras: linked ? [{ direccion: address }] : [] } })
      : route.fulfill({ status: 401 });
    if (path === 'auth/salir') {
      signedIn = false;
      return route.fulfill({ status: 204 });
    }
    if (path === 'auth/disponibilidad') return route.fulfill({ json: { google: true } });
    if (path === 'auth/solana/challenge') return route.fulfill({ json: { mensaje: 'Vincular billetera de prueba' } });
    if (path === 'auth/solana/verify') {
      expect(route.request().postDataJSON()).toMatchObject({ direccion: address, firma: expect.stringMatching(/^[\w-]{86}$/) });
      linked = true;
      return route.fulfill({ json: { direccion: address } });
    }
    if (path === `commerce/grupos/${room.id}/participaciones`) {
      expect(route.request().postDataJSON()).toEqual({ destinoId: destination.id, cantidad: '2', direccion: address });
      committed = true;
      return route.fulfill({ status: 201, json: participation });
    }
    if (path === `commerce/grupos/${room.id}/progreso`) return route.fulfill({ json: { ...snapshot, cantidad: committed ? '78' : '76' } });
    if (path === `commerce/grupos/${room.id}/mi-participacion`) return route.fulfill({ json: { participacion: committed ? participation : null } });
    if (path === 'commerce/mi-actividad') return route.fulfill({ json: committed ? [participation] : [] });
    return route.fulfill({ json: data[path] ?? [] });
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Juntos compramos.*mejor/ })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Buscar en TAYKA' }).fill('Café');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page).toHaveURL(/\/mercado\?nombre=/);
  await page.getByRole('link', { name: 'Ver producto' }).click();
  await page.getByRole('link', { name: 'Ver oferta' }).click();
  await expect(page.getByText('Ahorra 25 %')).toBeVisible();
  await page.getByRole('link', { name: 'Ver compra colectiva', exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/compras-colectivas/${room.id}$`));
  await expect(page.getByText('Faltan 24 paquetes')).toBeVisible();
  await page.getByRole('button', { name: 'Conectar Phantom' }).click();
  await page.getByRole('button', { name: 'Firmar y vincular billetera' }).click();
  await expect(page.getByText('Billetera verificada')).toBeVisible();
  await page.getByLabel('Cantidad').fill('2');
  await page.getByLabel('Entrega o retiro').selectOption(destination.id);
  await expect(page.getByText('Total estimado con entrega')).toBeVisible();
  await page.getByRole('button', { name: 'Registrar participación' }).click();
  await expect(page.getByText('Participación registrada')).toBeVisible();
  await expect(page.getByText('Faltan 22 paquetes')).toBeVisible();
  await page.getByRole('link', { name: 'Ver mis participaciones' }).click();
  await expect(page.getByRole('heading', { name: offer.titulo })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('link', { name: 'Continuar con Google' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('API lenta, errores recuperables y catálogo vacío', async ({ page }) => {
  let status = 503;
  await page.route('**/tayka-api/**', async route => {
    if (new URL(route.request().url()).pathname.endsWith('/productos')) {
      await new Promise(resolve => setTimeout(resolve, 700));
      await route.fulfill({ status, json: [] });
      return;
    }
    await route.fulfill({ json: [] });
  });
  await page.goto('/mercado');
  await expect(page.getByRole('status', { name: 'Cargando datos' })).toBeVisible();
  await expect(page.getByText('TAYKA está temporalmente fuera de servicio.')).toBeVisible();
  status = 400;
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('La consulta contiene datos inválidos.')).toBeVisible();
  status = 200;
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Sin resultados. Prueba con otros filtros.')).toBeVisible();
  await page.route(`**/tayka-api/commerce/grupos/${room.id}`, route => route.fulfill({ status: 404, json: {} }));
  await page.goto(`/compras-colectivas/${room.id}`);
  await expect(page.getByText('Este recurso ya no está disponible.')).toBeVisible();
});
