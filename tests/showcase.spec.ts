import { expect, test, type Page } from '@playwright/test';
import { installTestWallet } from './wallet-fixture';

async function payDemo(page: Page) {
  await page.getByRole('button', { name: 'Continuar a Solana' }).click();
  await expect(page.getByRole('heading', { name: 'Pasarela de prueba' })).toBeVisible();
  await page.getByRole('button', { name: 'Simular pago con wallet de prueba' }).click();
  await expect(page.getByRole('heading', { name: 'Reserva demo confirmada' })).toBeVisible();
  await page.getByText('Ver firma del mensaje').click();
  await expect(page.locator('dialog code')).toHaveText(/^[1-9A-HJ-NP-Za-km-z]{80,90}$/);
  await page.getByRole('button', { name: 'Volver a la compra colectiva' }).click();
}

test('perfiles y pago demo sin backend, cupo máximo e historial por comprador', async ({ page }) => {
  const requests: string[] = [];
  await page.route(/tayka-api|localhost:3000\/api|api\.devnet\.solana\.com/, route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.goto('/demo');
  await expect(page.getByText('Modo demo · compras y pagos simulados')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Compras colectivas del mercado' })).toBeVisible();
  await page.getByRole('button', { name: 'Despensa' }).click();
  await expect(page.getByRole('heading', { name: 'Arroz de grano largo' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Papel higiénico doble hoja' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Todo', exact: true }).click();
  await page.getByRole('searchbox').fill('papel');
  await page.getByRole('link', { name: 'Ver compra colectiva de Papel higiénico doble hoja' }).click();

  await expect(page.getByRole('heading', { name: 'Quedan 4 rollos' })).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '12');
  await page.getByRole('button', { name: 'Añadir una unidad' }).click();
  await page.getByRole('button', { name: 'Reservar y probar pago' }).click();
  await page.getByRole('button', { name: /Ana Flores/ }).click();
  await expect(page.getByRole('heading', { name: 'Revisa tu reserva' })).toBeVisible();
  await expect(page.getByRole('dialog').getByText('Bs 6,00')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Quedan 4 rollos' })).toBeVisible();
  await page.getByRole('button', { name: 'Reservar y probar pago' }).click();
  await payDemo(page);
  await expect(page.getByRole('heading', { name: 'Quedan 2 rollos' })).toBeVisible();
  await expect(page.getByText('5 compradores', { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Quedan 2 rollos' })).toBeVisible();
  await page.getByRole('button', { name: 'Reservar y probar pago' }).click();
  await payDemo(page);
  await expect(page.getByRole('heading', { name: 'Queda 1 rollo' })).toBeVisible();
  await expect(page.getByText('5 compradores', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Añadir una unidad' })).toBeDisabled();

  await page.getByRole('button', { name: 'Ana' }).click();
  await page.getByRole('button', { name: /Diego Rojas/ }).click();
  await page.getByRole('button', { name: 'Reservar y probar pago' }).click();
  await payDemo(page);
  await expect(page.getByRole('heading', { name: 'Se reservó todo el lote' })).toBeVisible();
  await expect(page.getByText('6 compradores', { exact: true })).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '16');
  await expect(page.getByRole('button', { name: 'Reservar y probar pago' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Mis pedidos', exact: true }).click();
  await expect(page.getByText(/1 rollo · Bs 3,00/)).toHaveCount(1);
  await expect(page.getByText(/2 rollos · Bs 6,00/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Diego' }).click();
  await page.getByRole('button', { name: 'Reiniciar demo' }).click();
  await page.getByRole('button', { name: 'Confirmar reinicio' }).click();
  await expect(page.getByText('Elige un perfil de prueba para ver sus reservas.')).toBeVisible();
  await page.goto('/demo/compras-colectivas/papel-higienico');
  await expect(page.getByRole('heading', { name: 'Quedan 4 rollos' })).toBeVisible();
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


test('la pasarela admite una wallet estándar y permite recuperarse de un rechazo', async ({ page }) => {
  await installTestWallet(page);
  await page.goto('/demo/compras-colectivas/papel-higienico');
  await page.getByRole('button', { name: 'Reservar y probar pago' }).click();
  await page.getByRole('button', { name: /Luz Mamani/ }).click();
  await page.getByRole('button', { name: 'Continuar a Solana' }).click();
  await page.getByRole('button', { name: 'Usar mi wallet Devnet' }).click();
  await page.getByRole('button', { name: 'Conectar Wallet de prueba' }).click();
  await page.getByRole('button', { name: 'Firmar mensaje con mi wallet' }).click();
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('La firma no se completó');
  await page.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Quedan 4 rollos' })).toBeVisible();
  await page.getByRole('button', { name: 'Añadir una unidad' }).click();
  await page.getByRole('button', { name: 'Reservar y probar pago' }).click();
  await page.getByRole('button', { name: 'Continuar a Solana' }).click();
  await page.getByRole('button', { name: 'Usar mi wallet Devnet' }).click();
  await page.getByRole('button', { name: 'Firmar mensaje con mi wallet' }).click();
  await expect(page.getByRole('heading', { name: 'Reserva demo confirmada' })).toBeVisible();
  await page.getByText('Ver firma del mensaje').click();
  await expect(page.getByRole('link', { name: 'Ver cuenta en Devnet' })).toHaveAttribute('href', /explorer\.solana\.com\/address\/.+\?cluster=devnet$/);
});

test('registra una cuenta e inspecciona y copia la firma después de volver a entrar', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/demo/compras-colectivas/papel-higienico');
  await page.getByRole('button', { name: 'Reservar y probar pago' }).click();
  const access = page.getByRole('dialog', { name: 'Acceso de demostración' });
  await access.getByRole('button', { name: 'Registrarme' }).click();
  await access.getByLabel('Nombre', { exact: true }).fill('Valeria Prueba');
  await access.getByLabel('Correo de prueba').fill('valeria@example.test');
  await access.getByLabel('Contraseña', { exact: true }).fill('demo-clave-123');
  await access.getByRole('button', { name: 'Mostrar contraseña' }).click();
  await expect(access.getByLabel('Contraseña', { exact: true })).toHaveAttribute('type', 'text');
  await access.getByRole('button', { name: 'Crear cuenta de prueba' }).click();
  await page.getByRole('button', { name: 'Continuar a Solana' }).click();
  await page.getByRole('button', { name: 'Simular pago con wallet de prueba' }).click();
  await expect(page.getByRole('heading', { name: 'Reserva demo confirmada' })).toBeVisible();
  await page.getByText('Ver firma del mensaje').click();
  const signature = await page.locator('dialog code').textContent();
  expect(signature).toMatch(/^[1-9A-HJ-NP-Za-km-z]{80,90}$/);
  await page.getByRole('dialog').getByRole('link', { name: /Mis pedidos/ }).click();
  await expect(page).toHaveURL(/\/demo\/actividad$/);
  await expect(page.getByRole('heading', { name: 'Mis pedidos' })).toBeVisible();
  await page.getByRole('button', { name: 'Valeria' }).click();
  await access.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Accede a tus pedidos' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Ver firma' })).toHaveCount(0);

  await page.getByRole('button', { name: /Acceder a mi cuenta/ }).click();
  await access.getByLabel('Correo de prueba').fill('VALERIA@example.test');
  await access.getByLabel('Contraseña', { exact: true }).fill('clave-incorrecta');
  await access.getByRole('button', { name: /Entrar con correo/ }).click();
  await expect(access.getByRole('alert')).toContainText('El correo o la contraseña no coinciden');
  await access.getByLabel('Contraseña', { exact: true }).fill('demo-clave-123');
  await access.getByRole('button', { name: /Entrar con correo/ }).click();
  await expect(page.getByText('Reservas de Valeria Prueba')).toBeVisible();

  await page.getByRole('button', { name: 'Wallet conectada' }).click();
  await expect(page.getByText('Aún no hay pedidos con este tipo de firma.')).toBeVisible();
  await page.getByRole('button', { name: 'Wallet de prueba' }).click();
  await page.getByRole('button', { name: /Ver firma/ }).click();
  const detail = page.getByRole('dialog', { name: 'Detalle del pedido' });
  await expect(detail.locator('code')).toHaveText(signature!);
  await detail.getByRole('button', { name: 'Copiar firma' }).click();
  await expect(detail.getByRole('status')).toHaveText('Firma copiada.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(signature);
  expect(await detail.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
});

test('abre la firma de un pedido guardado antes de añadir el registro', async ({ page }) => {
  const signature = '7'.repeat(88);
  await page.addInitScript(orderSignature => {
    localStorage.setItem('tayka-showcase-v1', JSON.stringify({
      profile: 'ana',
      orders: [{
        id: '53c825d7-5943-482f-a938-bf952f301450',
        profile: 'ana',
        product: 'papel-higienico',
        amount: 2,
        total: '6.00',
        sol: '0.006',
        date: '2026-11-28T17:00:00.000Z',
        method: 'demo',
        wallet: '11111111111111111111111111111111',
        signature: orderSignature,
      }],
    }));
  }, signature);
  await page.goto('/demo/actividad');
  await expect(page.getByText('Reservas de Ana Flores')).toBeVisible();
  await page.getByRole('button', { name: /Ver firma/ }).click();
  await expect(page.getByRole('dialog').locator('code')).toHaveText(signature);
});
