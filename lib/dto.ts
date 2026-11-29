export type Ciudad = {
  id: string;
  departamentoId: string;
  nombre: string;
  codigoPostal: string | null;
};

export type Categoria = {
  id: string;
  padreId: string | null;
  nombre: string;
  identificadorUrl: string;
  descripcion: string | null;
};

export type Marca = {
  id: string;
  nombre: string;
};

export type Producto = {
  id: string;
  categoriaId: string;
  marcaId: string | null;
  nombre: string;
  identificadorUrl: string;
  descripcion: string | null;
  descripcionGarantia: string | null;
  esPerecedero: boolean;
  esRegulado: boolean;
};

export type Proveedor = {
  id: string;
  nombreComercial: string | null;
  descripcion: string | null;
  ciudadId: string | null;
};

export type Variante = {
  id: string;
  productoId: string;
  sku: string;
  nombre: string;
  unidad: "pieza" | "caja" | "paquete" | "kg" | "g" | "l" | "ml";
  unidadesPorPaquete: string;
  pesoGramos: string | null;
};

export type ArchivoProducto = {
  id: string;
  productoId: string;
  varianteId: string | null;
  urlArchivo: string;
  textoAlternativo: string | null;
  tipoArchivo: "imagen" | "video";
  ordenVisualizacion: number;
};

export type Oferta = {
  id: string;
  proveedorId: string;
  varianteId: string;
  titulo: string;
  descripcionCondiciones: string | null;
  codigoMoneda: string;
  precioUnitario: string;
  precioMinoristaReferencia: string | null;
  cantidadMinimaPedido: string;
  minimoCompradores: number;
  cantidadMaxima: string | null;
  vigenteDesde: string;
  vigenteHasta: string;
  condicionesGarantia: string | null;
  condicionesDevolucion: string | null;
};

export type DestinoOferta = {
  id: string;
  ciudadId: string;
  modalidadEntrega: "retiro" | "envio";
  costoEnvioEstimado: string;
};

export type GrupoCompra = {
  id: string;
  ofertaId: string;
  codigoGrupo: string;
  estado: "abierto" | "pago_abierto";
  cantidadMinimaFijada: string;
  minimoCompradoresFijado: number;
  precioFijado: string;
  codigoMoneda: string;
  plazoAdhesion: string;
  plazoPago: string | null;
};

export type ProgresoGrupo = {
  grupoId: string;
  cantidadMinima: string;
  minimoCompradores: number;
  cantidad: string;
  compradores: string;
  cantidadPagada?: string;
  compradoresPagados?: string;
  minimosReservados?: boolean;
  minimosPagados?: boolean;
  estado?: string;
};

export type Cuenta = {
  usuario: { nombres: string; apellidos: string; correoElectronico: string };
  billeteras: { direccion: string; verificadaEn: string }[];
};

export type Tienda = { id: string; nombreComercial: string; ciudadId: string | null; estado: string; rol: string };

export type ProductoTienda = { id: string; nombre: string; estado: string; ofertaId: string; grupoId: string | null };

export type Participacion = {
  id: string;
  grupoId: string;
  codigoGrupo: string;
  titulo: string;
  cantidad: string;
  moneda: string;
  totalAdeudado: string | null;
  cargoEnvio: string;
  modalidadEntrega: 'retiro' | 'envio';
  estado: string;
  estadoGrupo: string;
  pago?: PagoSolana;
};

export type PagoSolana = {
  intentoId: string | null;
  habilitado: boolean;
  permitePreparar: boolean;
  anticipado: boolean;
  estado: 'preparado' | 'enviado' | 'confirmado' | 'vencido' | 'fallido' | null;
  venceEn: string | null;
  monto: string | null;
  moneda: string;
  lamports: string | null;
  tasaLamports: string | null;
  direccion: string | null;
  firma: string | null;
  motivo: string | null;
  reembolso: { estado: 'aprobado' | 'procesando' | 'completado'; firma: string | null; motivo: string | null } | null;
};

export type PagoPreparado = {
  id: string;
  red: 'solana:localnet';
  direccion: string;
  tesoreria: string;
  monto: string;
  moneda: string;
  lamports: string;
  tasaLamports: string;
  comisionLamports: string | null;
  referencia: string;
  blockhash: string;
  ultimaAlturaValida: string;
  venceEn: string;
  anticipado: boolean;
  transaccion: string;
};
