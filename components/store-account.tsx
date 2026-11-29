'use client';

import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { ApiError, post, postForm } from '@/lib/api';
import type { Categoria, Ciudad, ProductoTienda, Tienda } from '@/lib/dto';
import { AccessNotice, GoogleAccess, useAccount } from './account';
import { LoadState, useApi } from './data';

const storesPath = 'catalog/mi-tienda';
const lookupParams = { limit: '100' };
const errorMessage = (cause: unknown) => cause instanceof ApiError ? cause.message : 'TAYKA no pudo completar la solicitud. Intenta nuevamente.';

function CreateStore() {
  const cities = useApi<Ciudad[]>('geography/ciudades', lookupParams);
  const client = useQueryClient();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(''); setSaving(true);
    try {
      const store = await post<Tienda>(storesPath, { nombreComercial: data.get('nombreComercial'), ciudadId: data.get('ciudadId') });
      client.setQueryData([storesPath, {}], [store]);
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setSaving(false); }
  }

  return <form className="card store-form" onSubmit={create}>
    <h2>Registra tu tienda</h2>
    <label>Nombre comercial<input name="nombreComercial" required minLength={2} maxLength={220} autoComplete="organization" disabled={saving} /></label>
    {cities.data ? <label>Ciudad de retiro<select name="ciudadId" required defaultValue="" disabled={saving}>
      <option value="" disabled>Selecciona una ciudad</option>
      {cities.data.map((city) => <option value={city.id} key={city.id}>{city.nombre}</option>)}
    </select></label> : <LoadState error={cities.error} retry={cities.refetch} />}
    {error && <p role="alert">{error}</p>}
    <button className="button" disabled={saving || !cities.data?.length}>{saving ? 'Registrando…' : 'Crear tienda'}</button>
  </form>;
}

function ProductForm({ path }: { path: string }) {
  const categories = useApi<Categoria[]>('catalog/categorias', lookupParams);
  const client = useQueryClient();
  const operation = useRef<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ProductoTienda>();

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const photo = data.get('foto');
    setError(''); setResult(undefined);
    if (!(photo instanceof File) || !photo.size || photo.size > 2 * 1024 * 1024) {
      setError('Selecciona una foto JPEG, PNG o WebP de hasta 2 MB.');
      return;
    }
    operation.current ??= crypto.randomUUID();
    data.set('operacionId', operation.current);
    data.set('precio', String(data.get('precio')).trim().replace(',', '.'));
    setSaving(true);
    try {
      const product = await postForm<ProductoTienda>(path, data);
      setResult(product); operation.current = null; form.reset();
      await client.invalidateQueries({ predicate: ({ queryKey: [key] }) => typeof key === 'string' && (key === path || key === 'catalog/productos' || key === 'commerce/ofertas' || key === 'commerce/grupos') });
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setSaving(false); }
  }

  return <form className="card store-form" onSubmit={publish} onChange={() => { operation.current = null; }}>
    <h2>Publica un producto</h2>
    <fieldset disabled={saving} className="store-product-fields">
      <label>Nombre del producto<input name="nombre" required minLength={2} maxLength={220} /></label>
      {categories.data ? <label>Categoría<select name="categoriaId" required defaultValue="">
        <option value="" disabled>Selecciona una categoría</option>
        {categories.data.map((category) => <option value={category.id} key={category.id}>{category.nombre}</option>)}
      </select></label> : <LoadState error={categories.error} retry={categories.refetch} />}
      <label className="store-field-wide">Descripción<textarea name="descripcion" required minLength={3} maxLength={3000} rows={3} /></label>
      <label>Precio mayorista por unidad (Bs)<input name="precio" required inputMode="decimal" pattern="[0-9]{1,10}([.,][0-9]{1,2})?" placeholder="19,90" /></label>
      <label>Unidad<select name="unidad" defaultValue="pieza"><option value="pieza">Pieza</option><option value="caja">Caja</option><option value="paquete">Paquete</option></select></label>
      <label>Unidades del lote<input name="unidades" type="number" required min={2} max={100000} step={1} /></label>
      <label>Compradores mínimos<input name="compradores" type="number" required min={2} max={100000} step={1} /></label>
      <label>Días para completar el lote<input name="dias" type="number" required min={1} max={7} step={1} defaultValue={7} /></label>
      <label>Foto del producto<input name="foto" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
    </fieldset>
    <p>Retiro en la ciudad de tu tienda. La foto puede pesar hasta 2 MB.</p>
    {error && <p role="alert">{error}</p>}
    {result && <p role="status">Producto publicado. <Link className="text-link" href={`/productos/${result.id}`}>Ver en el catálogo</Link></p>}
    <button className="button" disabled={saving || !categories.data?.length}>{saving ? 'Publicando…' : 'Publicar producto'}</button>
  </form>;
}

function StoreDashboard({ store }: { store: Tienda }) {
  const path = `${storesPath}/${store.id}/productos`;
  const products = useApi<ProductoTienda[]>(path);
  const canPublish = ['propietario', 'administrador', 'editor'].includes(store.rol) && ['registrado', 'verificado'].includes(store.estado) && store.ciudadId;
  return <>
    {canPublish ? <ProductForm path={path} /> : <p className="notice">Esta tienda todavía no puede publicar productos.</p>}
    <h2>Mis productos</h2>
    {!products.data ? <LoadState error={products.error} retry={products.refetch} /> : products.data.length ? <div className="grid">
      {products.data.map((product) => <article className="card" key={product.ofertaId}>
        <h3>{product.nombre}</h3>
        {product.estado === 'activo' && <Link href={`/productos/${product.id}`} className="text-link">Ver producto</Link>}
        {product.grupoId && product.estado === 'activo' && <p><Link href={`/compras-colectivas/${product.grupoId}`} className="text-link">Ver compra colectiva</Link></p>}
      </article>)}
    </div> : <p className="notice">Todavía no tienes productos publicados.</p>}
  </>;
}

export function StoreAccount({ accessState }: { accessState?: string }) {
  const session = useAccount();
  const stores = useApi<Tienda[]>(storesPath, {}, Boolean(session.data));
  const [selected, setSelected] = useState('');
  const store = stores.data?.find((item) => item.id === selected) ?? stores.data?.[0];
  return <section className="wrap section">
    <h1>{store?.nombreComercial ?? 'Mi tienda'}</h1>
    <AccessNotice state={accessState} />
    {!session.data ? session.data === null ? <div className="card account-card"><h2>Accede para abrir tu tienda</h2><GoogleAccess next="/tienda" /></div>
      : <LoadState error={session.error} retry={session.refetch} /> : !stores.data ? <LoadState error={stores.error} retry={stores.refetch} /> : store ? <>
        {stores.data.length > 1 && <label className="store-switch">Tienda<select value={store.id} onChange={(event) => setSelected(event.target.value)}>
          {stores.data.map((item) => <option value={item.id} key={item.id}>{item.nombreComercial}</option>)}
        </select></label>}
        <StoreDashboard key={store.id} store={store} />
      </> : <CreateStore />}
  </section>;
}
