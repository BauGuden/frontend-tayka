'use client';

import { useRef, useState, type FormEvent } from 'react';
import { demoCategories } from '@/lib/demo-market';
import { DemoDialog } from './dialog';
import { publishDemoListing } from './store';

async function preparePhoto(file: File | null) {
  if (!file?.size) return null;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 4_000_000) {
    throw new Error('Selecciona una imagen JPG, PNG o WebP de hasta 4 MB.');
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('No se pudo abrir la foto. Prueba con otra imagen.');
  });
  try {
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No se pudo preparar la foto.');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', 0.76);
  } finally {
    bitmap.close();
  }
}

export function ListingForm({ close, onPublished }: { close: () => void; onPublished: (id: string) => void }) {
  const pending = useRef(false);
  const id = useRef<string>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    const data = new FormData(event.currentTarget);
    const read = (field: string) => String(data.get(field) ?? '');
    setBusy(true);
    setError('');
    try {
      id.current ??= crypto.randomUUID();
      await publishDemoListing({
        id: id.current,
        title: read('title'),
        category: read('category'),
        city: read('city'),
        description: read('description'),
        unit: read('unit'),
        plural: read('plural'),
        size: Number(read('size')),
        price: read('price'),
        retail: read('retail'),
        image: await preparePhoto(data.get('photo') as File | null),
      });
      onPublished(id.current);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'No se pudo publicar el lote.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <DemoDialog className="seller-form-dialog" title="Publicar un lote" close={close} blockClose={busy}>
    <span className="showcase-kicker">CATÁLOGO DE DEMOSTRACIÓN</span>
    <h2>Publicar un lote</h2>
    <p>Define el producto, el tamaño del lote y el precio colectivo.</p>
    <form className="seller-form" onSubmit={publish}>
      <fieldset disabled={busy}>
        <legend>Producto</legend>
        <label className="seller-span-two">Nombre del producto<input name="title" required minLength={3} maxLength={80} placeholder="Ej. Lentejas seleccionadas" /></label>
        <label>Categoría<select name="category" required defaultValue=""><option value="" disabled>Selecciona una categoría</option>
          {demoCategories.map(category => <option key={category}>{category}</option>)}
        </select></label>
        <label>Ciudad<input name="city" required maxLength={60} placeholder="Ej. La Paz" /></label>
        <label className="seller-span-two">Descripción<textarea name="description" required maxLength={500} rows={3} placeholder="Describe la presentación y cómo se retira el producto." /></label>
        <label className="seller-span-two">Foto (opcional)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Lote y precio por unidad</legend>
        <label>Presentación en singular<input name="unit" required maxLength={32} placeholder="Ej. bolsa de 1 kg" /></label>
        <label>Presentación en plural<input name="plural" required maxLength={36} placeholder="Ej. bolsas de 1 kg" /></label>
        <label className="seller-span-two">Unidades del lote<input name="size" type="number" min={2} max={999} step={1} required placeholder="Ej. 24" /></label>
        <label>Precio mayorista (Bs)<input name="price" inputMode="decimal" required maxLength={9} placeholder="Ej. 8,50" /></label>
        <label>Precio minorista (Bs)<input name="retail" inputMode="decimal" required maxLength={9} placeholder="Ej. 12,00" /></label>
      </fieldset>
      {error && <p className="account-error" role="alert">{error}</p>}
      <button type="submit" className="showcase-button primary full" disabled={busy}>{busy ? 'Publicando…' : 'Publicar en el mercado'} <span aria-hidden="true">↗</span></button>
    </form>
  </DemoDialog>;
}
