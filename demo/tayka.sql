-- Dataset de desarrollo para PostgreSQL con las migraciones de TAYKA aplicadas.
-- Volver a ejecutar para renovar los plazos de los registros de demo.
BEGIN;

INSERT INTO geography.departamentos (id, nombre)
VALUES ('a7a0d000-0000-4000-8000-000000000001', 'La Paz Demo TAYKA')
ON CONFLICT (id) DO NOTHING;

INSERT INTO geography.ciudades (id, departamento_id, nombre)
VALUES ('a7a0d000-0000-4000-8000-000000000002', 'a7a0d000-0000-4000-8000-000000000001', 'La Paz')
ON CONFLICT (id) DO NOTHING;

INSERT INTO catalog.categorias (id, nombre, identificador_url)
VALUES ('a7a0d000-0000-4000-8000-000000000003', 'Frutas de temporada', 'frutas-demo-tayka')
ON CONFLICT (id) DO NOTHING;

INSERT INTO catalog.marcas (id, nombre)
VALUES ('a7a0d000-0000-4000-8000-000000000004', 'Cosecha Andina Demo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO catalog.proveedores (id, razon_social, nombre_comercial, estado, ciudad_id)
VALUES ('a7a0d000-0000-4000-8000-000000000005', 'Proveedor Demo TAYKA', 'Cosecha Andina Demo', 'verificado',
        'a7a0d000-0000-4000-8000-000000000002')
ON CONFLICT (id) DO NOTHING;

INSERT INTO catalog.productos (id, categoria_id, marca_id, nombre, identificador_url, descripcion, estado, es_perecedero)
VALUES ('a7a0d000-0000-4000-8000-000000000006', 'a7a0d000-0000-4000-8000-000000000003',
        'a7a0d000-0000-4000-8000-000000000004', 'Naranjas de temporada', 'naranjas-demo-tayka',
        'Naranjas en cajas de 5 kg para retirar en La Paz.', 'activo', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO catalog.variantes_producto (id, producto_id, sku, nombre, unidad, peso_gramos)
VALUES ('a7a0d000-0000-4000-8000-000000000007', 'a7a0d000-0000-4000-8000-000000000006',
        'TAYKA-DEMO-NAR-5', 'Caja de 5 kg', 'caja', 5000)
ON CONFLICT (id) DO NOTHING;

INSERT INTO catalog.archivos_producto (id, producto_id, url_archivo, texto_alternativo)
VALUES ('a7a0d000-0000-4000-8000-000000000008', 'a7a0d000-0000-4000-8000-000000000006',
        '/mercado-andino.webp', 'Imagen ilustrativa de cajas de frutas en un mercado')
ON CONFLICT (id) DO NOTHING;

INSERT INTO commerce.ofertas (
  id, proveedor_id, variante_id, titulo, descripcion_condiciones, precio_unitario,
  precio_minorista_referencia, cantidad_minima_pedido, minimo_compradores,
  cantidad_maxima, vigente_desde, vigente_hasta, estado
) VALUES (
  'a7a0d000-0000-4000-8000-000000000009', 'a7a0d000-0000-4000-8000-000000000005',
  'a7a0d000-0000-4000-8000-000000000007', 'Naranjas · caja de 5 kg',
  'Oferta de demostración con retiro en La Paz.', 45, 60, 100, 8, 120,
  now() - interval '1 hour', now() + interval '5 days', 'activo'
) ON CONFLICT (id) DO UPDATE SET vigente_desde = EXCLUDED.vigente_desde, vigente_hasta = EXCLUDED.vigente_hasta;

INSERT INTO commerce.destinos_oferta (id, oferta_id, ciudad_id, modalidad_entrega)
VALUES ('a7a0d000-0000-4000-8000-000000000010', 'a7a0d000-0000-4000-8000-000000000009',
        'a7a0d000-0000-4000-8000-000000000002', 'retiro')
ON CONFLICT (id) DO NOTHING;

INSERT INTO commerce.versiones_oferta (id, oferta_id, numero_version, condiciones_fijadas)
VALUES ('a7a0d000-0000-4000-8000-000000000011', 'a7a0d000-0000-4000-8000-000000000009',
        1, '{"precio":"45.0000000","moneda":"BOB","modalidad":"retiro"}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO identity.usuarios (id, correo_electronico, nombres, apellidos)
SELECT ('a7a0d001-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
       'tayka-comprador-' || n || '@example.invalid', 'Comprador', 'Demo ' || n
FROM generate_series(1, 7) AS buyer(n)
ON CONFLICT (id) DO NOTHING;

INSERT INTO commerce.grupos_compra (
  id, oferta_id, version_oferta_id, abierto_por, codigo_grupo, cantidad_minima_fijada,
  minimo_compradores_fijado, precio_fijado, abierto_en, plazo_adhesion
) VALUES (
  'a7a0d000-0000-4000-8000-000000000012', 'a7a0d000-0000-4000-8000-000000000009',
  'a7a0d000-0000-4000-8000-000000000011', 'a7a0d001-0000-4000-8000-000000000001',
  'TAYKA-DEMO-NAR', 100, 8, 45, now() - interval '1 hour', now() + interval '2 days'
) ON CONFLICT (id) DO UPDATE SET abierto_en = EXCLUDED.abierto_en, plazo_adhesion = EXCLUDED.plazo_adhesion;

INSERT INTO commerce.participantes_grupo (
  grupo_id, usuario_id, cantidad, precio_unitario_fijado, modalidad_entrega,
  ciudad_destino_id, version_condiciones_aceptada_id
)
SELECT 'a7a0d000-0000-4000-8000-000000000012',
       ('a7a0d001-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
       CASE WHEN n = 7 THEN 16 ELSE 10 END, 45, 'retiro',
       'a7a0d000-0000-4000-8000-000000000002', 'a7a0d000-0000-4000-8000-000000000011'
FROM generate_series(1, 7) AS buyer(n)
ON CONFLICT (grupo_id, usuario_id) DO NOTHING;

COMMIT;
