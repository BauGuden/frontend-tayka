'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { get } from '@/lib/api';
import type { ArchivoProducto, Ciudad, GrupoCompra, Oferta, Producto, ProgresoGrupo, Proveedor, Variante } from '@/lib/dto';
import { money, progress, quantity, savings } from '@/lib/commerce';
import { LoadState, useApi } from './data';

const list = { limit: '100' };
const pageSize = 12;
type Named = { id: string; nombre: string };

export function Price({ value, reference, currency }: { value: string; reference: string | null; currency: string }) {
  const saving = savings(value, reference);
  return <div className="prices"><strong>{money(value, currency)}</strong>
    {reference && <del title="Referencia minorista">{money(reference, currency)}</del>}
    {saving && <span className="saving">Ahorra {quantity(saving.percent)} %</span>}
  </div>;
}

export function Meter({ current, minimum, unit }: { current: string; minimum: string; unit?: string }) {
  const { percent, remaining } = progress(current, minimum);
  const names: Record<string, string> = { caja: 'cajas', pieza: 'piezas', paquete: 'paquetes' };
  const displayUnit = unit && !remaining.eq(1) ? names[unit] ?? unit : unit;
  return <div className="meter">
    <div className="split"><strong>Faltan {quantity(remaining)}{displayUnit ? ` ${displayUnit}` : ' del lote'}</strong><span>{Math.floor(percent)} %</span></div>
    <div className="track" role="progressbar" aria-label="Lote comprometido" aria-valuenow={percent}><span style={{ width: `${percent}%` }} /></div>
    <small>{quantity(current)} de {quantity(minimum)} comprometidos</small>
  </div>;
}

function Media({ files, name }: { files: ArchivoProducto[]; name: string }) {
  if (!files.length) return <div className="placeholder" aria-label="Sin fotos disponibles">▧</div>;
  return <div className="gallery">{[...files].sort((a, b) => a.ordenVisualizacion - b.ordenVisualizacion).map(file => file.tipoArchivo === 'video'
    ? <video key={file.id} controls preload="none" src={file.urlArchivo} aria-label={file.textoAlternativo ?? name} />
    // eslint-disable-next-line @next/next/no-img-element
    : <img key={file.id} loading="lazy" src={file.urlArchivo} alt={file.textoAlternativo ?? name} />)}</div>;
}

function OfferCard({ offer }: { offer: Oferta }) {
  return <article className="card"><span className="eyebrow">Precio colectivo</span><h3>{offer.titulo}</h3>
    <Price value={offer.precioUnitario} reference={offer.precioMinoristaReferencia} currency={offer.codigoMoneda} />
    <p>Lote mínimo de {quantity(offer.cantidadMinimaPedido)}</p>
    <Link className="text-link" href={`/ofertas/${offer.id}`}>Ver oferta →</Link>
  </article>;
}

function RoomHighlight({ room, snapshot }: { room: GrupoCompra; snapshot: ProgresoGrupo }) {
  const offer = useApi<Oferta>(`commerce/ofertas/${room.ofertaId}`);
  const reference = offer.data?.codigoMoneda === room.codigoMoneda ? offer.data.precioMinoristaReferencia : null;
  return <article className="card">
    <span className="eyebrow">Sala {room.codigoGrupo}</span><h3>{offer.data?.titulo ?? 'Sala colectiva'}</h3>
    <Price value={room.precioFijado} reference={reference} currency={room.codigoMoneda} />
    <Meter current={snapshot.cantidad} minimum={snapshot.cantidadMinima} />
    <Link className="text-link" href={`/salas/${room.id}`}>Entrar a la sala →</Link>
  </article>;
}

export function Highlights() {
  const offers = useApi<Oferta[]>('commerce/ofertas', { limit: '3' });
  const rooms = useApi<GrupoCompra[]>('commerce/grupos', { limit: '8' });
  const candidates = rooms.data?.filter(room => room.estado === 'abierto') ?? [];
  const snapshots = useQueries({ queries: candidates.map(room => {
    const path = `commerce/grupos/${room.id}/progreso`;
    return { queryKey: [path, {}], queryFn: ({ signal }: { signal: AbortSignal }) => get<ProgresoGrupo>(path, {}, signal) };
  }) });
  const closest = candidates.flatMap((room, index) => {
    const snapshot = snapshots[index].data;
    return snapshot ? [{ room, snapshot }] : [];
  }).sort((a, b) => progress(b.snapshot.cantidad, b.snapshot.cantidadMinima).percent - progress(a.snapshot.cantidad, a.snapshot.cantidadMinima).percent).slice(0, 3);
  return <>
    <section className="wrap section">
      <div className="split"><h2>Salas por completar</h2><Link className="text-link" href="/mercado">Ir al mercado →</Link></div>
      {!rooms.data ? <LoadState error={rooms.error} retry={rooms.refetch} /> :
        snapshots.some(s => s.isPending) ? <LoadState error={null} retry={rooms.refetch} /> :
        closest.length ? <div className="grid">{closest.map(({ room, snapshot }) => <RoomHighlight key={room.id} room={room} snapshot={snapshot} />)}</div> : snapshots.some(s => s.isError)
          ? <LoadState error={snapshots.find(s => s.error)?.error ?? null} retry={() => snapshots.forEach(s => s.refetch())} />
          : <p className="notice">Todavía no hay salas abiertas.</p>}
    </section>
    <section className="wrap section"><h2>Ofertas destacadas</h2>
      {!offers.data ? <LoadState error={offers.error} retry={offers.refetch} /> : offers.data.length
        ? <div className="grid">{offers.data.map(offer => <OfferCard key={offer.id} offer={offer} />)}</div>
        : <p className="notice">Por ahora no hay ofertas vigentes.</p>}
    </section>
  </>;
}

function Select({ label, name, choices }: { label: string; name: string; choices?: Named[] }) {
  return <label>{label}<select name={name}><option value="">Todos</option>
    {choices?.map(choice => <option key={choice.id} value={choice.id}>{choice.nombre}</option>)}
  </select></label>;
}

export function Market() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const { ciudadId = '', proveedorId = '', ...productFilters } = filters;
  const [mode, setMode] = useState<'products' | 'offers'>('products');
  const offerMode = mode === 'offers';
  const pageParams = { page: String(page), limit: String(pageSize) };
  const products = useApi<Producto[]>('catalog/productos', { ...productFilters, ...pageParams }, !offerMode);
  const offers = useApi<Oferta[]>('commerce/ofertas', { ciudadId, proveedorId, ...pageParams }, offerMode);
  const cities = useApi<Ciudad[]>('geography/ciudades', list);
  const categories = useApi<Named[]>('catalog/categorias', list);
  const brands = useApi<Named[]>('catalog/marcas', list);
  const providers = useApi<Proveedor[]>('catalog/proveedores', list);
  const result = offerMode ? offers : products;
  const lookupError = [cities, categories, brands, providers].find(query => query.isError);
  return <section className="wrap section">
    <span className="eyebrow">Compra colectiva</span><h1>Mercado</h1>
    <p>Explora productos o encuentra ofertas por destino y proveedor.</p>
    <form className="filters" onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const values = Object.fromEntries([...form].map(([key, value]) => [key, String(value).trim()]));
      const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      setMode(submitter?.value === 'ofertas' ? 'offers' : 'products');
      setFilters(submitter?.value === 'ofertas'
        ? { ciudadId: values.ciudadId, proveedorId: values.proveedorId }
        : { nombre: values.nombre, categoriaId: values.categoriaId, marcaId: values.marcaId });
      setPage(1);
    }}>
      <fieldset><legend>Buscar productos</legend>
        <label>Producto<input name="nombre" type="search" maxLength={220} placeholder="¿Qué buscas?" /></label>
        <Select label="Categoría" name="categoriaId" choices={categories.data} />
        <Select label="Marca" name="marcaId" choices={brands.data} />
        <button className="button" value="productos">Buscar productos</button>
      </fieldset>
      <fieldset><legend>Buscar ofertas</legend>
        <Select label="Ciudad" name="ciudadId" choices={cities.data} />
        <Select label="Proveedor" name="proveedorId" choices={providers.data?.map(item => ({ id: item.id, nombre: item.nombreComercial ?? 'Proveedor' }))} />
        <button className="button secondary" value="ofertas">Buscar ofertas</button>
      </fieldset>
    </form>
    {lookupError && <LoadState error={lookupError.error} retry={lookupError.refetch} />}
    {!result.data ? <LoadState error={result.error} retry={result.refetch} /> :
      result.data.length === 0 ? <p className="notice">Sin resultados. Prueba con otros filtros.</p> :
      <div className="grid">{offerMode ? offers.data?.map(offer => <OfferCard key={offer.id} offer={offer} />) :
        products.data?.map(product => <article className="card" key={product.id}>
          <div className="placeholder compact" aria-hidden="true">▧</div><h3>{product.nombre}</h3>
          {product.descripcion && <p>{product.descripcion}</p>}
          <Link className="text-link" href={`/productos/${product.id}`}>Ver producto →</Link>
        </article>)}</div>}
    <div className="pagination">{page > 1 && <button className="button secondary" onClick={() => setPage(page - 1)}>Anterior</button>}
      {result.data?.length === pageSize && <button className="button secondary" onClick={() => setPage(page + 1)}>Siguiente</button>}</div>
  </section>;
}

export function ProductDetail({ id }: { id: string }) {
  const product = useApi<Producto>(`catalog/productos/${id}`);
  const variants = useApi<Variante[]>(`catalog/productos/${id}/variantes`, list, Boolean(product.data));
  const files = useApi<ArchivoProducto[]>(`catalog/productos/${id}/archivos`, list, Boolean(product.data));
  const [selected, setSelected] = useState('');
  const variant = variants.data?.find(item => item.id === selected) ?? variants.data?.[0];
  const offers = useApi<Oferta[]>('commerce/ofertas', { varianteId: variant?.id ?? '', ...list }, Boolean(variant));
  const record = product.data;
  if (!record) return <div className="wrap section"><LoadState error={product.error} retry={product.refetch} /></div>;
  return <section className="wrap section"><Link className="text-link" href="/mercado">← Mercado</Link>
    <div className="detail">
      {files.data ? <Media name={record.nombre} files={files.data.filter(file => !file.varianteId || file.varianteId === variant?.id)} /> : <LoadState error={files.error} retry={files.refetch} />}
      <div><h1>{record.nombre}</h1><p>{record.descripcion}</p><p>{record.descripcionGarantia}</p>
        {!variants.data ? <LoadState error={variants.error} retry={variants.refetch} /> : variant ?
          <label>Presentación<select value={variant.id} onChange={e => setSelected(e.target.value)}>
            {variants.data.map(item => <option key={item.id} value={item.id}>{item.nombre}</option>)}
          </select></label> : <p>Sin presentaciones disponibles.</p>}
      </div>
    </div>
    <h2>Ofertas vigentes</h2>
    {variant && !offers.data ? <LoadState error={offers.error} retry={offers.refetch} /> : offers.data?.length ?
      <div className="grid">{offers.data.map(offer => <OfferCard key={offer.id} offer={offer} />)}</div> : <p className="notice">Sin ofertas para esta presentación.</p>}
  </section>;
}

function Destination({ destination, currency }: { destination: { ciudadId: string; modalidadEntrega: string; costoEnvioEstimado: string }; currency: string }) {
  const city = useApi<Ciudad>(`geography/ciudades/${destination.ciudadId}`);
  return <li>{city.data?.nombre ?? (city.isError ? 'Ciudad no disponible' : 'Cargando ciudad…')} · {destination.modalidadEntrega} · {money(destination.costoEnvioEstimado, currency)}</li>;
}

export function OfferDetail({ id }: { id: string }) {
  const offer = useApi<Oferta>(`commerce/ofertas/${id}`);
  const record = offer.data;
  const provider = useApi<Proveedor>(`catalog/proveedores/${record?.proveedorId}`, {}, !!record);
  const variant = useApi<Variante>(`catalog/variantes/${record?.varianteId}`, {}, !!record);
  const files = useApi<ArchivoProducto[]>(`catalog/productos/${variant.data?.productoId}/archivos`, list, !!variant.data);
  const destinations = useApi<import('@/lib/dto').DestinoOferta[]>(`commerce/ofertas/${id}/destinos`, { limit: '12' }, !!record);
  const rooms = useApi<GrupoCompra[]>('commerce/grupos', list, !!record);
  if (!record) return <div className="wrap section"><LoadState error={offer.error} retry={offer.refetch} /></div>;
  const related = rooms.data?.filter(room => room.ofertaId === id) ?? [];
  return <section className="wrap section">
    <Link className="text-link" href={variant.data ? `/productos/${variant.data.productoId}` : '/mercado'}>← Volver al catálogo</Link>
    <div className="detail">
      {files.data ? <Media name={record.titulo} files={files.data.filter(file => !file.varianteId || file.varianteId === record.varianteId)} /> :
        <LoadState error={variant.error ?? files.error} retry={variant.isError ? variant.refetch : files.refetch} />}
      <div><span className="eyebrow">Oferta mayorista</span><h1>{record.titulo}</h1>
        <Price value={record.precioUnitario} reference={record.precioMinoristaReferencia} currency={record.codigoMoneda} />
        <p>{variant.data?.nombre} · Lote mínimo de {quantity(record.cantidadMinimaPedido)} {variant.data?.unidad}</p>
        {provider.data ? <p>Proveedor · {provider.data.nombreComercial ?? 'Nombre comercial no publicado'}</p> : <LoadState error={provider.error} retry={provider.refetch} />}
        <p>{record.descripcionCondiciones}</p><p>{record.condicionesGarantia}</p><p>{record.condicionesDevolucion}</p>
        <a className="button" href="#salas">Ver salas</a>
      </div>
    </div>
    <h2>Destinos</h2>
    {!destinations.data ? <LoadState error={destinations.error} retry={destinations.refetch} /> : destinations.data.length ? <ul>
      {destinations.data.map(destination => <Destination key={destination.id} destination={destination} currency={record.codigoMoneda} />)}
    </ul> : <p>Sin destinos publicados.</p>}
    <h2 id="salas">Salas de compra</h2>
    {!rooms.data ? <LoadState error={rooms.error} retry={rooms.refetch} /> : related.length ? <div className="grid">
      {related.map(room => <article className="card" key={room.id}><h3>{room.codigoGrupo}</h3>
        <p>{room.estado === 'abierto' ? 'Adhesión abierta' : 'En etapa de pago'}</p>
        <Link className="button" href={`/salas/${room.id}`}>Entrar a la sala</Link>
      </article>)}
    </div> : <p className="notice">Sin salas para esta oferta en el lote consultado.</p>}
  </section>;
}
