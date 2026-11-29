import { expect, test } from '@playwright/test';
import { installTestWallet } from './wallet-fixture';

const product = { id: '10000000-0000-4000-8000-000000000001', nombre: 'Café de los Yungas' };
const variant = { id: '10000000-0000-4000-8000-000000000002', productoId: product.id, nombre: 'Bolsa de café', unidad: 'paquete' };
const provider = { id: '10000000-0000-4000-8000-000000000003', nombreComercial: 'Cooperativa' };
const offer = { id: '10000000-0000-4000-8000-000000000004', titulo: 'Lote de café', varianteId: variant.id, proveedorId: provider.id,
  precioUnitario: '18', precioMinoristaReferencia: '24', codigoMoneda: 'BOB', cantidadMinimaPedido: '100', cantidadMaxima: '110' };
const room = { id: '10000000-0000-4000-8000-000000000005', codigoGrupo: 'CAFÉ-01', ofertaId: offer.id,
  plazoAdhesion: '2099-01-01T00:00:00Z', estado: 'abierto', precioFijado: '18', codigoMoneda: 'BOB' };
const snapshot = { grupoId: room.id, cantidad: '76', cantidadMinima: '100', compradores: '7', minimoCompradores: 10 };

test('catálogo, oferta, sala y firma demo con Wallet Standard', async ({ page }) => {
  await installTestWallet(page);
  const data: Record<string, unknown> = {
    'catalog/productos': [product], [`catalog/productos/${product.id}`]: product,
    [`catalog/productos/${product.id}/variantes`]: [variant],
    [`catalog/variantes/${variant.id}`]: variant, [`catalog/proveedores/${provider.id}`]: provider,
    'commerce/ofertas': [offer], [`commerce/ofertas/${offer.id}`]: offer,
    'commerce/grupos': [room], [`commerce/grupos/${room.id}`]: room,
    [`commerce/grupos/${room.id}/progreso`]: snapshot,
  };
  await page.route('**/tayka-api/**', route => {
    expect(route.request().method()).toBe('GET');
    const path = new URL(route.request().url()).pathname.slice('/tayka-api/'.length);
    return route.fulfill({ json: data[path] ?? [] });
  });

  await page.goto('/en-vivo');
  await expect(page.getByRole('heading', { name: 'Juntos llegamos al precio mayorista.' })).toBeVisible();
  await page.getByRole('link', { name: 'Explorar mercado' }).click();
  await page.getByRole('searchbox', { name: 'Producto' }).fill('Café');
  await page.getByRole('button', { name: 'Buscar productos' }).click();
  await page.getByRole('link', { name: 'Ver producto' }).click();
  await page.getByRole('link', { name: 'Ver oferta' }).click();
  await expect(page.getByText('Ahorra 25 %')).toBeVisible();
  await page.getByRole('link', { name: 'Entrar a la sala' }).click();
  await expect(page.getByText('Faltan 24 paquetes')).toBeVisible();
  await page.getByRole('button', { name: 'Conectar Wallet de prueba' }).click();
  await expect(page.getByRole('button', { name: 'Firmar mensaje demo' })).toBeDisabled();
  await page.getByLabel('Cantidad').fill('1');
  await page.getByRole('button', { name: 'Firmar mensaje demo' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'La firma no se completó' })).toBeVisible();
  await page.getByLabel('Cantidad').fill('2');
  await expect(page.getByText('Total de referencia · Bs 36,00')).toBeVisible();
  await page.getByRole('button', { name: 'Firmar mensaje demo' }).click();
  await expect(page.getByRole('heading', { name: 'Mensaje demo firmado' })).toBeVisible();
  await expect(page.getByText('Faltan 24 paquetes')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ver cuenta en Solana Explorer' })).toHaveAttribute('href', /cluster=devnet$/);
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
  await expect(page.getByText('El catálogo está temporalmente fuera de servicio.')).toBeVisible();
  status = 400;
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('La consulta contiene datos inválidos.')).toBeVisible();
  status = 200;
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Sin resultados. Prueba con otros filtros.')).toBeVisible();
  await page.route(`**/tayka-api/commerce/grupos/${room.id}`, route => route.fulfill({ status: 404, json: {} }));
  await page.goto(`/salas/${room.id}`);
  await expect(page.getByText('Este recurso ya no está disponible.')).toBeVisible();
});
