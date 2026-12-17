import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Minus, RotateCcw, ChevronDown, AlertCircle, ExternalLink } from 'lucide-react';

// ============================================================
// BRAND TOKENS
// ============================================================
const C = {
  bg: '#0A1729',
  bgCard: '#142847',
  bgCardSubtle: '#0F1F38',
  bgInput: 'rgba(10, 23, 41, 0.6)',
  border: 'rgba(201, 169, 97, 0.12)',
  borderStrong: 'rgba(201, 169, 97, 0.3)',
  borderInput: 'rgba(139, 157, 195, 0.18)',
  borderInputFocus: 'rgba(201, 169, 97, 0.5)',
  gold: '#C9A961',
  goldDim: '#8B7541',
  goldSoft: 'rgba(201, 169, 97, 0.7)',
  textPrimary: '#F5F5F0',
  textSecondary: '#8B9DC3',
  textMuted: '#5B6B85',
  green: '#4ADE80',
  greenBg: 'rgba(74, 222, 128, 0.10)',
  yellow: '#FBBF24',
  yellowBg: 'rgba(251, 191, 36, 0.10)',
  red: '#EF4444',
  redBg: 'rgba(239, 68, 68, 0.10)',
};

const STORAGE_KEY = 'centro-comando-data-v2';

// Months in Spanish for dynamic month/year picker
const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const getCurrentMonth = () => MESES[new Date().getMonth()];
const getCurrentYear = () => new Date().getFullYear();

// ============================================================
// DATA MODEL — flat structure for simpler updates
// ============================================================
const DEFAULT_STATE = {
  month: getCurrentMonth(),
  year: getCurrentYear(),

  // Ingresos (4 flat fields, no toggle - always visible)
  ingresos_salario: 0,
  ingresos_secundario: 0,
  ingresos_pasivo: 0,
  ingresos_cartera: 0,

  // Operaciones — Vivienda
  vivienda_total: 0,
  vivienda_expanded: false,
  vivienda_hipoteca: 0,
  vivienda_utilidades: 0,
  vivienda_internet: 0,
  vivienda_mantenimiento: 0,
  vivienda_seguro: 0,

  // Operaciones — Comida
  comida_total: 0,
  comida_expanded: false,
  comida_compra: 0,
  comida_restaurantes: 0,

  // Operaciones — Transporte
  transporte_total: 0,
  transporte_expanded: false,
  transporte_prestamo: 0,
  transporte_combustible: 0,
  transporte_seguro: 0,

  // Operaciones — Simple categories
  salud: 0,
  personal: 0,
  otrosGastos: 0,

  // Operaciones — Pagos de Deuda
  pagosDeuda_total: 0,
  pagosDeuda_expanded: false,
  pagosDeuda_tarjetas: 0,
  pagosDeuda_estudiantiles: 0,
  pagosDeuda_personales: 0,

  // 5CT
  seguridad: 0,
  libertad: 0,
  juego: 0,
  legado: 0,
  segurosVida: 0,

  // Patrimonio
  activos_liquidos: 0,
  activos_inversion: 0,
  deudas_total: 0,
};

// ============================================================
// CATEGORY CONFIG — each category with optional breakdown
// ============================================================
const INGRESOS_FIELDS = [
  { key: 'salario', label: 'Salario principal', simple: true },
  { key: 'secundario', label: 'Salario secundario / parcial', hint: 'Trabajo parcial, freelance, gigs', simple: true },
  { key: 'pasivo', label: 'Pasivo', hint: 'Renta de propiedades, distribuciones', simple: true },
  { key: 'cartera', label: 'Cartera', hint: 'Intereses, dividendos, ganancias', simple: true },
];

const OPERACIONES_FIELDS = [
  {
    key: 'vivienda',
    label: 'Vivienda',
    breakdown: [
      { key: 'hipoteca', label: 'Hipoteca / alquiler' },
      { key: 'utilidades', label: 'Utilidades (luz, agua, gas)' },
      { key: 'internet', label: 'Internet / celular / streaming' },
      { key: 'mantenimiento', label: 'Mantenimiento' },
      { key: 'seguro', label: 'Seguro de propiedad' },
    ],
  },
  {
    key: 'comida',
    label: 'Comida',
    breakdown: [
      { key: 'compra', label: 'Compra (groceries)' },
      { key: 'restaurantes', label: 'Restaurantes / delivery' },
    ],
  },
  {
    key: 'transporte',
    label: 'Transporte',
    breakdown: [
      { key: 'prestamo', label: 'Préstamo auto / leasing' },
      { key: 'combustible', label: 'Combustible' },
      { key: 'seguro', label: 'Seguro / peajes / parking' },
    ],
  },
  { key: 'salud', label: 'Salud', simple: true, hint: 'Seguro médico, medicinas, consultas' },
  { key: 'personal', label: 'Personal / Familia', simple: true, hint: 'Dependientes, ropa, cuidado' },
  {
    key: 'pagosDeuda',
    label: 'Pagos de deuda',
    breakdown: [
      { key: 'tarjetas', label: 'Tarjetas de crédito' },
      { key: 'estudiantiles', label: 'Préstamos estudiantiles' },
      { key: 'personales', label: 'Préstamos personales' },
    ],
  },
  { key: 'otrosGastos', label: 'Otros gastos', simple: true, hint: 'Suscripciones, escuela, profesionales' },
];

const SEGURIDAD_FIELDS = [
  { key: 'seguridad', label: 'Fondo de emergencia', hint: 'Aporte mensual al colchón', simple: true },
  { key: 'segurosVida', label: 'Seguros de protección', hint: 'Vida, discapacidad', simple: true },
];

const LIBERTAD_FIELDS = [
  { key: 'libertad', label: 'Inversión a largo plazo', hint: '401k, IRA, índices, ETFs', simple: true },
];

const JUEGO_FIELDS = [
  { key: 'juego', label: 'Diversión sin culpa', hint: 'Vacaciones, hobbies, salidas', simple: true },
];

const LEGADO_FIELDS = [
  { key: 'legado', label: 'Donación, regalos, herencia', hint: 'Lo que dejas y das', simple: true },
];

const PATRIMONIO_FIELDS = [
  { key: 'activos_liquidos', label: 'Activos líquidos', hint: 'Cheques, ahorros, money market', simple: true },
  { key: 'activos_inversion', label: 'Activos de inversión', hint: 'Retiro, acciones, bienes raíces', simple: true },
  { key: 'deudas_total', label: 'Deuda total', hint: 'Saldo total de todas tus deudas', simple: true },
];

// ============================================================
// HELPERS
// ============================================================
const formatCurrency = (n) => {
  if (n === null || n === undefined) return '—';
  if (n === 0) return '$0';
  const abs = Math.abs(n);
  if (abs >= 1000000) return `${n < 0 ? '-' : ''}$${(abs / 1000000).toFixed(2)}M`;
  if (abs >= 10000) return `${n < 0 ? '-' : ''}$${(abs / 1000).toFixed(1)}K`;
  return `${n < 0 ? '-' : ''}$${Math.round(abs).toLocaleString('en-US')}`;
};

const formatCurrencyFull = (n) => {
  if (n === null || n === undefined) return '—';
  return `${n < 0 ? '-' : ''}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
};

const formatPct = (n) => {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return `${(n * 100).toFixed(1)}%`;
};

const formatNum = (n, decimals = 1) => {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return n.toFixed(decimals);
};

// Get category total: if expanded, sum breakdown. If not, use total field.
const getCategoryTotal = (data, key) => {
  const expanded = data[`${key}_expanded`];
  if (!expanded) return Number(data[`${key}_total`]) || 0;

  // Sum breakdown fields based on category config
  let config = INGRESOS_FIELDS.find((f) => f.key === key) ||
               OPERACIONES_FIELDS.find((f) => f.key === key);
  if (!config || !config.breakdown) return Number(data[`${key}_total`]) || 0;

  return config.breakdown.reduce(
    (sum, b) => sum + (Number(data[`${key}_${b.key}`]) || 0),
    0
  );
};

// ============================================================
// COMPUTE METRICS
// ============================================================
function compute(data) {
  // Ingresos (4 flat fields)
  const salario = Number(data.ingresos_salario) || 0;
  const secundario = Number(data.ingresos_secundario) || 0;
  const pasivo = Number(data.ingresos_pasivo) || 0;
  const cartera = Number(data.ingresos_cartera) || 0;
  const ingresoTotal = salario + secundario + pasivo + cartera;
  const ingresoPasivo = pasivo + cartera;

  // Operaciones
  const vivienda = getCategoryTotal(data, 'vivienda');
  const comida = getCategoryTotal(data, 'comida');
  const transporte = getCategoryTotal(data, 'transporte');
  const pagosDeuda = getCategoryTotal(data, 'pagosDeuda');
  const salud = Number(data.salud) || 0;
  const personal = Number(data.personal) || 0;
  const otrosGastos = Number(data.otrosGastos) || 0;
  const gastosOp = vivienda + comida + transporte + salud + personal + pagosDeuda + otrosGastos;

  // 5CT allocations
  const seguridad = Number(data.seguridad) || 0;
  const libertad = Number(data.libertad) || 0;
  const juego = Number(data.juego) || 0;
  const legado = Number(data.legado) || 0;
  const segurosVida = Number(data.segurosVida) || 0;
  const gastos5CT = seguridad + libertad + juego + legado + segurosVida;

  const gastosTotal = gastosOp + gastos5CT;
  // Gasto real: lo que sale de verdad. El aporte al fondo de emergencia y la inversión no son gasto.
  const gastoReal = gastosTotal - seguridad - libertad;
  const flujoCaja = ingresoTotal - gastosTotal;

  // Patrimonio
  const liquidos = Number(data.activos_liquidos) || 0;
  const inversion = Number(data.activos_inversion) || 0;
  const deudas = Number(data.deudas_total) || 0;
  const activosTotal = liquidos + inversion;
  const valorNeto = activosTotal - deudas;

  // Las 5 Cubetas Tácticas
  const cubetas = [
    {
      key: 'op',
      name: 'OPERACIONES',
      subtitle: 'Sostiene la vida actual',
      actual: gastosOp,
      target: ingresoTotal * 0.60,
      targetPct: 60,
      inverse: true,
    },
    {
      key: 'seg',
      name: 'SEGURIDAD',
      subtitle: 'Fondo de emergencia',
      actual: seguridad + segurosVida,
      target: ingresoTotal * 0.10,
      targetPct: 10,
      inverse: false,
    },
    {
      key: 'lib',
      name: 'LIBERTAD',
      subtitle: 'Compra tiempo futuro',
      actual: libertad,
      target: ingresoTotal * 0.10,
      targetPct: 10,
      inverse: false,
    },
    {
      key: 'jgo',
      name: 'JUEGO',
      subtitle: 'Diversión sin culpa',
      actual: juego,
      target: ingresoTotal * 0.10,
      targetPct: 10,
      inverse: false,
    },
    {
      key: 'leg',
      name: 'LEGADO',
      subtitle: 'Lo que dejas y das',
      actual: legado,
      target: ingresoTotal * 0.10,
      targetPct: 10,
      inverse: false,
    },
  ];

  cubetas.forEach((c) => {
    if (ingresoTotal === 0) {
      c.status = 'empty';
      c.statusLabel = 'Sin datos';
      c.pct = 0;
    } else if (c.inverse) {
      if (c.actual <= c.target) {
        c.status = 'good';
        c.statusLabel = 'En el blanco';
      } else if (c.actual <= c.target * 1.05) {
        c.status = 'watch';
        c.statusLabel = 'Ajustar';
      } else {
        c.status = 'alert';
        c.statusLabel = 'Filtrando';
      }
      c.pct = c.actual / ingresoTotal;
    } else {
      if (c.actual === 0) {
        c.status = 'alert';
        c.statusLabel = 'Abandonado';
      } else if (c.actual >= c.target) {
        c.status = 'good';
        c.statusLabel = 'Cumple meta';
      } else if (c.actual >= c.target * 0.5) {
        c.status = 'watch';
        c.statusLabel = 'Por debajo';
      } else {
        c.status = 'alert';
        c.statusLabel = 'Abandonado';
      }
      c.pct = c.actual / ingresoTotal;
    }
  });

  // Métricas del Arquitecto
  const metricas = [
    {
      label: 'Tasa de Ahorro',
      value: ingresoTotal > 0 ? (seguridad + libertad + legado) / ingresoTotal : 0,
      format: 'percent',
      target: '≥ 20%',
      thresholds: [0.20, 0.10],
      gtMode: true,
      description: 'Seguridad + Libertad + Legado sobre ingreso',
    },
    {
      label: 'Tasa de Inversión',
      value: ingresoTotal > 0 ? libertad / ingresoTotal : 0,
      format: 'percent',
      target: '≥ 15%',
      thresholds: [0.15, 0.10],
      gtMode: true,
      description: 'Solo Libertad sobre ingreso',
    },
    {
      label: 'DTI (Deuda/Ingreso)',
      value: ingresoTotal > 0 ? pagosDeuda / ingresoTotal : 0,
      format: 'percent',
      target: '≤ 33%',
      thresholds: [0.33, 0.43],
      gtMode: false,
      description: 'Pagos de deuda sobre ingreso',
    },
    {
      label: 'Tasa de Vivienda',
      value: ingresoTotal > 0 ? vivienda / ingresoTotal : 0,
      format: 'percent',
      target: '≤ 28%',
      thresholds: [0.28, 0.35],
      gtMode: false,
      description: 'Vivienda total sobre ingreso',
    },
    {
      label: 'Tasa de Quemar',
      value: ingresoTotal > 0 ? (gastoReal - pagosDeuda) / ingresoTotal : 0,
      format: 'percent',
      target: '≤ 50%',
      thresholds: [0.50, 0.65],
      gtMode: false,
      description: 'Gastos sin deuda, ahorro ni inversión, sobre ingreso',
    },
    {
      label: 'Liquidez de Emergencia',
      value: gastoReal > 0 ? liquidos / gastoReal : 0,
      format: 'months',
      target: '≥ 3 meses',
      thresholds: [3, 1],
      gtMode: true,
      description: 'Meses de gasto real cubiertos por líquidos',
    },
    {
      label: 'Cobertura de Retiro',
      value: gastoReal > 0 ? inversion / (gastoReal * 12) : 0,
      format: 'multiples',
      target: '≥ 15x',
      thresholds: [15, 5],
      gtMode: true,
      description: 'Inversiones sobre gasto real anual',
    },
    {
      label: 'Ingreso Pasivo',
      value: ingresoTotal > 0 ? ingresoPasivo / ingresoTotal : 0,
      format: 'percent',
      target: 'Hacia 25%',
      thresholds: [0.25, 0.10],
      gtMode: true,
      description: 'Pasivo y cartera sobre ingreso total',
    },
  ];

  metricas.forEach((m) => {
    if (ingresoTotal === 0) {
      m.status = 'empty';
      return;
    }
    if (gastoReal === 0 && (m.label.includes('Liquidez') || m.label.includes('Cobertura'))) {
      m.status = 'empty';
      return;
    }
    if (m.gtMode) {
      if (m.value >= m.thresholds[0]) m.status = 'good';
      else if (m.value >= m.thresholds[1]) m.status = 'watch';
      else m.status = 'alert';
    } else {
      if (m.value <= m.thresholds[0]) m.status = 'good';
      else if (m.value <= m.thresholds[1]) m.status = 'watch';
      else m.status = 'alert';
    }
  });

  return {
    ingresoTotal,
    ingresoPasivo,
    gastosTotal,
    flujoCaja,
    activosTotal,
    valorNeto,
    vivienda,
    comida,
    transporte,
    pagosDeuda,
    cubetas,
    metricas,
  };
}

// ============================================================
// CORE COMPONENT: Working Input Field
// ============================================================
const NumInput = ({ value, onChange, placeholder = '0', readOnly = false, large = false }) => {
  const [localValue, setLocalValue] = useState(value === 0 ? '' : String(value));

  // Sync from outside if value changes (e.g. reset, or computed read-only)
  useEffect(() => {
    setLocalValue(value === 0 ? '' : String(value));
  }, [value]);

  const handleChange = (e) => {
    const v = e.target.value;
    // Allow empty or valid number patterns (including partial like "12.")
    if (v === '' || /^[0-9]*\.?[0-9]*$/.test(v)) {
      setLocalValue(v);
      const parsed = v === '' || v === '.' ? 0 : parseFloat(v);
      onChange(isNaN(parsed) ? 0 : parsed);
    }
  };

  return (
    <div className="relative flex items-center w-full">
      <span
        className="absolute left-3 pointer-events-none select-none"
        style={{
          color: readOnly ? C.textMuted : C.textSecondary,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: large ? '15px' : '13px',
        }}
      >
        $
      </span>
      <input
        type="text"
        inputMode="decimal"
        value={localValue}
        onChange={handleChange}
        placeholder={placeholder}
        readOnly={readOnly}
        className={`w-full pl-7 pr-3 ${large ? 'py-2.5 text-base' : 'py-2 text-sm'} bg-transparent transition-all outline-none`}
        style={{
          color: readOnly ? C.gold : C.textPrimary,
          fontFamily: "'JetBrains Mono', monospace",
          backgroundColor: readOnly ? 'transparent' : C.bgInput,
          border: `1px solid ${readOnly ? 'transparent' : C.borderInput}`,
          borderRadius: '2px',
          fontVariantNumeric: 'tabular-nums',
          cursor: readOnly ? 'default' : 'text',
        }}
        onFocus={(e) => {
          if (!readOnly) {
            e.target.style.borderColor = C.borderInputFocus;
            e.target.select();
          }
        }}
        onBlur={(e) => {
          e.target.style.borderColor = C.borderInput;
        }}
      />
    </div>
  );
};

// ============================================================
// CATEGORY ROW — handles simple and expandable categories
// ============================================================
const CategoryRow = ({ field, data, updateField, categoryKey }) => {
  const fullKey = categoryKey ? `${categoryKey}_${field.key}` : field.key;

  if (field.simple) {
    return (
      <div className="grid grid-cols-12 gap-2 items-center py-1.5">
        <div className="col-span-7 md:col-span-7">
          <div
            className="text-sm leading-tight"
            style={{ color: C.textPrimary, fontFamily: 'Inter, sans-serif' }}
          >
            {field.label}
          </div>
          {field.hint && (
            <div
              className="text-[10px] leading-tight mt-0.5"
              style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif' }}
            >
              {field.hint}
            </div>
          )}
        </div>
        <div className="col-span-5 md:col-span-5">
          <NumInput
            value={Number(data[fullKey]) || 0}
            onChange={(v) => updateField(fullKey, v)}
          />
        </div>
      </div>
    );
  }

  // Expandable category
  const baseKey = categoryKey ? `${categoryKey}_${field.key}` : field.key;
  const expandedKey = `${baseKey}_expanded`;
  const totalKey = `${baseKey}_total`;
  const expanded = data[expandedKey];
  const computedTotal = expanded
    ? field.breakdown.reduce((sum, b) => sum + (Number(data[`${baseKey}_${b.key}`]) || 0), 0)
    : Number(data[totalKey]) || 0;

  return (
    <div className="py-1.5">
      <div className="grid grid-cols-12 gap-2 items-center">
        <div className="col-span-7 md:col-span-7">
          <div className="flex items-center gap-2">
            <div
              className="text-sm leading-tight"
              style={{ color: C.textPrimary, fontFamily: 'Inter, sans-serif' }}
            >
              {field.label}
            </div>
            <button
              onClick={() => updateField(expandedKey, !expanded)}
              className="text-[10px] tracking-wider uppercase flex items-center gap-1 transition-colors"
              style={{
                color: expanded ? C.gold : C.goldSoft,
                fontFamily: 'Inter, sans-serif',
                letterSpacing: '0.05em',
              }}
            >
              {expanded ? <Minus size={10} /> : <Plus size={10} />}
              {expanded ? 'cerrar' : 'desglose'}
            </button>
          </div>
          {field.hint && !expanded && (
            <div
              className="text-[10px] leading-tight mt-0.5"
              style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif' }}
            >
              {field.hint}
            </div>
          )}
        </div>
        <div className="col-span-5 md:col-span-5">
          {expanded ? (
            <NumInput value={computedTotal} onChange={() => {}} readOnly />
          ) : (
            <NumInput
              value={Number(data[totalKey]) || 0}
              onChange={(v) => updateField(totalKey, v)}
            />
          )}
        </div>
      </div>

      {/* Expanded breakdown */}
      {expanded && (
        <div
          className="mt-2 pl-3 ml-1 py-2"
          style={{ borderLeft: `1px dashed ${C.borderStrong}` }}
        >
          {field.breakdown.map((b) => (
            <div key={b.key} className="grid grid-cols-12 gap-2 items-center py-1">
              <div className="col-span-7">
                <div
                  className="text-xs"
                  style={{ color: C.textSecondary, fontFamily: 'Inter, sans-serif' }}
                >
                  {b.label}
                </div>
              </div>
              <div className="col-span-5">
                <NumInput
                  value={Number(data[`${baseKey}_${b.key}`]) || 0}
                  onChange={(v) => updateField(`${baseKey}_${b.key}`, v)}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================
// CUBETA SECTION — sub-section inside the 5CT card
// ============================================================
const CubetaSection = ({ name, targetPct, total, isFirst, children }) => (
  <div
    className={`${isFirst ? '' : 'mt-5 pt-5'}`}
    style={isFirst ? {} : { borderTop: `1px solid ${C.border}` }}
  >
    <div className="flex items-baseline justify-between mb-2.5">
      <div className="flex items-baseline gap-2 flex-wrap">
        <span
          className="text-[11px] font-bold tracking-[0.12em] uppercase"
          style={{ color: C.gold, fontFamily: 'Inter, sans-serif' }}
        >
          {name}
        </span>
        <span
          className="text-[10px] tracking-wider uppercase"
          style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif', letterSpacing: '0.05em' }}
        >
          meta {targetPct}%
        </span>
      </div>
      <span
        className="text-sm"
        style={{
          color: C.textPrimary,
          fontFamily: "'JetBrains Mono', monospace",
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '-0.02em',
        }}
      >
        {formatCurrencyFull(total)}
      </span>
    </div>
    <div className="space-y-0">{children}</div>
  </div>
);

// ============================================================
// SECTION CARD
// ============================================================
const SectionCard = ({ title, badge, total, children }) => (
  <div
    className="rounded p-4 md:p-5"
    style={{
      backgroundColor: C.bgCard,
      border: `1px solid ${C.border}`,
      borderRadius: '4px',
    }}
  >
    <div className="flex items-baseline justify-between mb-3 pb-2.5" style={{ borderBottom: `1px solid ${C.border}` }}>
      <div>
        <div
          className="text-[10px] tracking-[0.15em] uppercase"
          style={{ color: C.gold, fontFamily: 'Inter, sans-serif' }}
        >
          {badge}
        </div>
        <div
          className="text-lg md:text-xl mt-0.5"
          style={{ color: C.textPrimary, fontFamily: "'Instrument Serif', serif" }}
        >
          {title}
        </div>
      </div>
      {total !== undefined && (
        <div
          className="text-lg md:text-xl"
          style={{
            color: C.gold,
            fontFamily: "'JetBrains Mono', monospace",
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.02em',
          }}
        >
          {formatCurrencyFull(total)}
        </div>
      )}
    </div>
    <div className="space-y-0">{children}</div>
  </div>
);

// ============================================================
// STATUS BADGE
// ============================================================
const StatusBadge = ({ status, label }) => {
  const conf = {
    good: { color: C.green, bg: C.greenBg },
    watch: { color: C.yellow, bg: C.yellowBg },
    alert: { color: C.red, bg: C.redBg },
    empty: { color: C.textMuted, bg: 'rgba(91, 107, 133, 0.10)' },
  }[status] || { color: C.textMuted, bg: 'rgba(91, 107, 133, 0.10)' };

  return (
    <span
      className="inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 tracking-wider uppercase font-semibold"
      style={{
        color: conf.color,
        backgroundColor: conf.bg,
        borderRadius: '2px',
        letterSpacing: '0.08em',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <span style={{ fontSize: '6px' }}>●</span>
      {label}
    </span>
  );
};

// ============================================================
// KPI CARD
// ============================================================
const KPICard = ({ label, value, sublabel, accent = false }) => (
  <div
    className="p-4 md:p-5"
    style={{
      backgroundColor: accent ? C.bgCard : C.bgCardSubtle,
      border: `1px solid ${accent ? C.borderStrong : C.border}`,
      borderRadius: '4px',
    }}
  >
    <div
      className="text-[9px] md:text-[10px] tracking-[0.15em] uppercase mb-2 md:mb-3"
      style={{ color: C.textSecondary, fontFamily: 'Inter, sans-serif' }}
    >
      {label}
    </div>
    <div
      className="text-2xl md:text-3xl mb-1.5"
      style={{
        color: accent ? C.gold : C.textPrimary,
        fontFamily: "'JetBrains Mono', monospace",
        fontWeight: 500,
        letterSpacing: '-0.02em',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {value}
    </div>
    {sublabel && (
      <div
        className="text-[10px] md:text-xs"
        style={{ color: C.textMuted, fontFamily: "'JetBrains Mono', monospace" }}
      >
        {sublabel}
      </div>
    )}
  </div>
);

// ============================================================
// CUBETA SILO — signature visualization
// ============================================================
const CubetaSilo = ({ cubeta, visualScale }) => {
  const fillHeight = Math.min((cubeta.pct / visualScale) * 100, 100);
  const targetHeight = Math.min((cubeta.targetPct / 100 / visualScale) * 100, 100);
  const statusColor = {
    good: C.green,
    watch: C.yellow,
    alert: C.red,
    empty: C.textMuted,
  }[cubeta.status];

  return (
    <div
      className="flex flex-col p-2 md:p-4"
      style={{
        backgroundColor: C.bgCard,
        border: `1px solid ${C.border}`,
        borderRadius: '4px',
      }}
    >
      <div className="mb-2 md:mb-3">
        <div
          className="text-[9px] md:text-[11px] font-bold tracking-wider"
          style={{ color: C.gold, fontFamily: 'Inter, sans-serif', letterSpacing: '0.1em' }}
        >
          {cubeta.name}
        </div>
        <div
          className="text-[9px] mt-0.5 hidden md:block"
          style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif' }}
        >
          {cubeta.subtitle}
        </div>
      </div>

      {/* Silo container */}
      <div
        className="relative w-full mb-2 md:mb-3"
        style={{
          height: '160px',
          backgroundColor: 'rgba(10, 23, 41, 0.5)',
          border: `1px solid ${C.border}`,
          borderRadius: '2px',
          overflow: 'hidden',
        }}
      >
        {/* Fill */}
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-500"
          style={{
            height: `${fillHeight}%`,
            background: `linear-gradient(to top, ${statusColor}30, ${statusColor}60)`,
            borderTop: `1px solid ${statusColor}`,
          }}
        />

        {/* Target line */}
        {cubeta.target > 0 && (
          <div
            className="absolute left-0 right-0"
            style={{
              bottom: `${targetHeight}%`,
              height: '1px',
              borderTop: `1px dashed ${C.gold}`,
            }}
          >
            <div
              className="absolute -right-0.5 -top-2 px-1 text-[8px] font-bold"
              style={{
                color: C.gold,
                backgroundColor: C.bg,
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              {cubeta.targetPct}%
            </div>
          </div>
        )}

        {/* Subtle grid lines */}
        {[25, 50, 75].map((y) => (
          <div
            key={y}
            className="absolute left-0 right-0"
            style={{
              bottom: `${y}%`,
              height: '1px',
              backgroundColor: 'rgba(139, 157, 195, 0.05)',
            }}
          />
        ))}
      </div>

      {/* Amount */}
      <div
        className="text-sm md:text-base mb-0.5"
        style={{
          color: C.textPrimary,
          fontFamily: "'JetBrains Mono', monospace",
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '-0.02em',
        }}
      >
        {formatCurrency(cubeta.actual)}
      </div>
      <div
        className="text-[9px] mb-2"
        style={{ color: C.textMuted, fontFamily: "'JetBrains Mono', monospace" }}
      >
        meta {formatCurrency(cubeta.target)}
      </div>

      <StatusBadge status={cubeta.status} label={cubeta.statusLabel} />
    </div>
  );
};

// ============================================================
// METRIC ROW
// ============================================================
const MetricRow = ({ m }) => {
  const statusColor = {
    good: C.green,
    watch: C.yellow,
    alert: C.red,
    empty: C.textMuted,
  }[m.status];

  const formatValue = () => {
    if (m.status === 'empty') return '—';
    if (m.format === 'percent') return formatPct(m.value);
    if (m.format === 'months') return `${formatNum(m.value)} mes`;
    if (m.format === 'multiples') return `${formatNum(m.value)}x`;
    return formatNum(m.value);
  };

  return (
    <div
      className="flex items-center justify-between p-3 md:p-4"
      style={{
        backgroundColor: C.bgCard,
        border: `1px solid ${C.border}`,
        borderLeft: `3px solid ${statusColor}`,
        borderRadius: '4px',
      }}
    >
      <div className="flex-1 min-w-0">
        <div
          className="text-xs md:text-sm font-medium"
          style={{ color: C.textPrimary, fontFamily: 'Inter, sans-serif' }}
        >
          {m.label}
        </div>
        <div
          className="text-[10px] mt-0.5 hidden md:block"
          style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif' }}
        >
          {m.description}
        </div>
      </div>
      <div className="flex items-center gap-3 md:gap-5">
        <div
          className="text-[10px] tracking-wider uppercase hidden md:block"
          style={{
            color: C.textMuted,
            fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: '0.08em',
          }}
        >
          {m.target}
        </div>
        <div
          className="text-lg md:text-xl text-right min-w-[60px] md:min-w-[80px]"
          style={{
            color: statusColor,
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 500,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.02em',
          }}
        >
          {formatValue()}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [data, setData] = useState(DEFAULT_STATE);
  const [loading, setLoading] = useState(true);
  const dashboardRef = useRef(null);

  // Load fonts and styles
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap';
    document.head.appendChild(link);
    document.body.style.backgroundColor = C.bg;
    document.body.style.fontFamily = 'Inter, sans-serif';
    document.body.style.margin = '0';
    return () => {
      try { document.head.removeChild(link); } catch {}
    };
  }, []);

  // Load from storage
  useEffect(() => {
    async function load() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        const result = stored ? { value: stored } : null;
        if (result && result.value) {
          let parsed = JSON.parse(result.value);

          // Migration: old format had ingresos_otros_* nested. Flatten it.
          if (
            parsed.ingresos_otros_pasivo !== undefined ||
            parsed.ingresos_otros_total !== undefined ||
            parsed.ingresos_otros_expanded !== undefined
          ) {
            const wasExpanded = parsed.ingresos_otros_expanded;
            parsed.ingresos_secundario = wasExpanded
              ? (parsed.ingresos_otros_secundario || 0)
              : (parsed.ingresos_otros_total || 0); // fallback: dump aggregated total here
            parsed.ingresos_pasivo = parsed.ingresos_otros_pasivo || 0;
            parsed.ingresos_cartera = parsed.ingresos_otros_cartera || 0;
            delete parsed.ingresos_otros_total;
            delete parsed.ingresos_otros_expanded;
            delete parsed.ingresos_otros_secundario;
            delete parsed.ingresos_otros_pasivo;
            delete parsed.ingresos_otros_cartera;
          }

          // Migration: ensure month and year exist
          if (!parsed.month) parsed.month = getCurrentMonth();
          if (!parsed.year) parsed.year = getCurrentYear();
          // Old data may have month like "abril 2026" - extract year if so
          if (typeof parsed.month === 'string' && parsed.month.includes(' ')) {
            const parts = parsed.month.split(' ');
            const possibleMonth = parts[0].toLowerCase();
            const possibleYear = parseInt(parts[1]);
            if (MESES.includes(possibleMonth)) {
              parsed.month = possibleMonth;
            }
            if (!isNaN(possibleYear)) {
              parsed.year = possibleYear;
            }
          }

          setData({ ...DEFAULT_STATE, ...parsed });
        }
      } catch {
        // No data yet
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Auto-save (debounced via simple ref)
  const saveTimerRef = useRef(null);
  const updateField = (key, value) => {
    setData((prev) => {
      const next = { ...prev, [key]: value };
      // Debounced save
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch (err) {
          console.error('Save failed:', err);
        }
      }, 300);
      return next;
    });
  };

  const handleReset = async () => {
    if (!confirm('¿Borrar todos los datos del Centro de Comando? Esta acción no se puede deshacer.')) return;
    setData(DEFAULT_STATE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const scrollToDashboard = () => {
    dashboardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const computed = useMemo(() => compute(data), [data]);
  const hasData = computed.ingresoTotal > 0;

  // Subtotals for section headers (live, per cubeta)
  const totalIngresos = computed.ingresoTotal;
  const subtotalOperaciones = computed.gastosTotal -
    ((Number(data.seguridad) || 0) + (Number(data.libertad) || 0) +
     (Number(data.juego) || 0) + (Number(data.legado) || 0) +
     (Number(data.segurosVida) || 0));
  const subtotalSeguridad = (Number(data.seguridad) || 0) + (Number(data.segurosVida) || 0);
  const subtotalLibertad = Number(data.libertad) || 0;
  const subtotalJuego = Number(data.juego) || 0;
  const subtotalLegado = Number(data.legado) || 0;
  const total5CT = subtotalOperaciones + subtotalSeguridad + subtotalLibertad + subtotalJuego + subtotalLegado;
  const totalActivos = (Number(data.activos_liquidos) || 0) + (Number(data.activos_inversion) || 0);

  // Visual scale for silos (consistent across all 5)
  const visualScale = useMemo(() => {
    return Math.max(0.7, ...computed.cubetas.map((c) => c.pct || 0));
  }, [computed.cubetas]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: C.bg }}>
        <div
          className="text-xs tracking-[0.15em] uppercase"
          style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif' }}
        >
          Cargando...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: C.bg, color: C.textPrimary }}>
      {/* HEADER */}
      <header
        className="sticky top-0 z-30 px-4 md:px-8 py-3.5"
        style={{
          backgroundColor: 'rgba(10, 23, 41, 0.92)',
          backdropFilter: 'blur(12px)',
          borderBottom: `1px solid ${C.border}`,
        }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 flex items-center justify-center"
              style={{
                border: `1.5px solid ${C.gold}`,
                borderRadius: '2px',
              }}
            >
              <span
                className="text-sm font-bold italic"
                style={{ color: C.gold, fontFamily: "'Instrument Serif', serif" }}
              >
                A
              </span>
            </div>
            <div>
              <div
                className="text-[9px] md:text-[10px] tracking-[0.2em] uppercase"
                style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif' }}
              >
                ALF · Sistema
              </div>
              <div
                className="text-sm font-semibold"
                style={{ color: C.textPrimary, fontFamily: 'Inter, sans-serif' }}
              >
                Centro de Comando
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasData && (
              <>
                <button
                  onClick={scrollToDashboard}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-medium tracking-wider uppercase transition-all"
                  style={{
                    color: C.gold,
                    fontFamily: 'Inter, sans-serif',
                    letterSpacing: '0.1em',
                    border: `1px solid ${C.borderStrong}`,
                    borderRadius: '2px',
                  }}
                >
                  Ver diagnóstico
                  <ChevronDown size={12} />
                </button>
                <button
                  onClick={handleReset}
                  className="p-2"
                  style={{ color: C.textMuted }}
                  title="Resetear datos"
                >
                  <RotateCcw size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-10">
        {/* WELCOME (only when no data) */}
        {!hasData && (
          <section className="mb-8 md:mb-10">
            <div
              className="text-[10px] tracking-[0.25em] uppercase mb-3"
              style={{ color: C.gold, fontFamily: 'Inter, sans-serif' }}
            >
              Bienvenido · {data.month} {data.year}
            </div>
            <h1
              className="text-2xl md:text-4xl leading-tight mb-3 md:mb-4"
              style={{
                color: C.textPrimary,
                fontFamily: "'Instrument Serif', serif",
                letterSpacing: '-0.01em',
                lineHeight: 1.15,
              }}
            >
              Llena tus números abajo.<br />
              <span style={{ fontStyle: 'italic', color: C.gold }}>
                El sistema calcula el resto.
              </span>
            </h1>
            <p
              className="max-w-2xl text-sm md:text-base"
              style={{ color: C.textSecondary, fontFamily: 'Inter, sans-serif', lineHeight: 1.6 }}
            >
              Empieza con lo básico. Si quieres más precisión, abre el desglose en cualquier categoría. Todo se guarda solo en tu navegador mientras tecleas.
            </p>
          </section>
        )}

        {/* INPUT SECTIONS — 2 col grid on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 mb-8 md:mb-12">
          {/* Left column: Ingresos + Patrimonio */}
          <div className="space-y-4 md:space-y-6">
            <SectionCard title="Ingresos" badge="Mensual · entradas" total={totalIngresos}>
              {INGRESOS_FIELDS.map((f) => (
                <CategoryRow
                  key={f.key}
                  field={f}
                  data={data}
                  updateField={updateField}
                  categoryKey="ingresos"
                />
              ))}
            </SectionCard>

            <SectionCard title="Patrimonio" badge="Activos y deudas" total={totalActivos - (Number(data.deudas_total) || 0)}>
              {PATRIMONIO_FIELDS.map((f) => (
                <CategoryRow key={f.key} field={f} data={data} updateField={updateField} />
              ))}
            </SectionCard>
          </div>

          {/* Right column: 5 Cubetas Tácticas (all 5 inside) */}
          <div>
            <SectionCard
              title="5 Cubetas Tácticas"
              badge="Cómo se reparte cada dólar"
              total={total5CT}
            >
              <CubetaSection
                name="OPERACIONES"
                targetPct={60}
                total={subtotalOperaciones}
                isFirst
              >
                {OPERACIONES_FIELDS.map((f) => (
                  <CategoryRow key={f.key} field={f} data={data} updateField={updateField} />
                ))}
              </CubetaSection>

              <CubetaSection
                name="SEGURIDAD"
                targetPct={10}
                total={subtotalSeguridad}
              >
                {SEGURIDAD_FIELDS.map((f) => (
                  <CategoryRow key={f.key} field={f} data={data} updateField={updateField} />
                ))}
              </CubetaSection>

              <CubetaSection
                name="LIBERTAD"
                targetPct={10}
                total={subtotalLibertad}
              >
                {LIBERTAD_FIELDS.map((f) => (
                  <CategoryRow key={f.key} field={f} data={data} updateField={updateField} />
                ))}
              </CubetaSection>

              <CubetaSection
                name="JUEGO"
                targetPct={10}
                total={subtotalJuego}
              >
                {JUEGO_FIELDS.map((f) => (
                  <CategoryRow key={f.key} field={f} data={data} updateField={updateField} />
                ))}
              </CubetaSection>

              <CubetaSection
                name="LEGADO"
                targetPct={10}
                total={subtotalLegado}
              >
                {LEGADO_FIELDS.map((f) => (
                  <CategoryRow key={f.key} field={f} data={data} updateField={updateField} />
                ))}
              </CubetaSection>
            </SectionCard>
          </div>
        </div>

        {/* DASHBOARD — appears when data exists */}
        {hasData && (
          <div ref={dashboardRef}>
            {/* Big Domino */}
            <section className="mb-8 md:mb-12 pt-4 md:pt-8" style={{ borderTop: `1px solid ${C.border}` }}>
              <div className="flex items-center gap-1.5 mb-3 mt-6">
                <span
                  className="text-[10px] tracking-[0.25em] uppercase"
                  style={{ color: C.gold, fontFamily: 'Inter, sans-serif' }}
                >
                  Diagnóstico ·
                </span>
                <select
                  value={data.month}
                  onChange={(e) => updateField('month', e.target.value)}
                  className="text-[10px] tracking-[0.25em] uppercase bg-transparent border-none outline-none cursor-pointer appearance-none pr-1"
                  style={{
                    color: C.gold,
                    fontFamily: 'Inter, sans-serif',
                    letterSpacing: '0.25em',
                  }}
                >
                  {MESES.map((m) => (
                    <option key={m} value={m} style={{ backgroundColor: C.bg, color: C.textPrimary, letterSpacing: 'normal' }}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={data.year}
                  onChange={(e) => updateField('year', Number(e.target.value))}
                  className="text-[10px] tracking-[0.25em] uppercase bg-transparent border-none outline-none cursor-pointer appearance-none"
                  style={{
                    color: C.gold,
                    fontFamily: 'Inter, sans-serif',
                    letterSpacing: '0.25em',
                  }}
                >
                  {[getCurrentYear() - 2, getCurrentYear() - 1, getCurrentYear(), getCurrentYear() + 1].map((y) => (
                    <option key={y} value={y} style={{ backgroundColor: C.bg, color: C.textPrimary, letterSpacing: 'normal' }}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <h2
                className="text-2xl md:text-4xl lg:text-5xl leading-tight max-w-4xl"
                style={{
                  color: C.textPrimary,
                  fontFamily: "'Instrument Serif', serif",
                  letterSpacing: '-0.01em',
                  lineHeight: 1.15,
                }}
              >
                Tu problema no es de disciplina.{' '}
                <span style={{ fontStyle: 'italic', color: C.gold }}>
                  Es de diseño.
                </span>
              </h2>
              <p
                className="mt-3 md:mt-4 max-w-2xl text-sm md:text-base"
                style={{ color: C.textSecondary, fontFamily: 'Inter, sans-serif', lineHeight: 1.6 }}
              >
                Verde es saludable. Amarillo es señal. Rojo es donde el dinero se filtra.
              </p>
            </section>

            {/* KPI CARDS */}
            <section className="mb-8 md:mb-12">
              <div
                className="text-[10px] tracking-[0.2em] uppercase mb-3 md:mb-4"
                style={{ color: C.textSecondary, fontFamily: 'Inter, sans-serif' }}
              >
                ── Resumen del mes
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-3">
                <KPICard
                  label="Ingreso"
                  value={formatCurrencyFull(computed.ingresoTotal)}
                  sublabel="entradas mensuales"
                />
                <KPICard
                  label="Gastos"
                  value={formatCurrencyFull(computed.gastosTotal)}
                  sublabel={computed.ingresoTotal > 0 ? `${((computed.gastosTotal / computed.ingresoTotal) * 100).toFixed(0)}% del ingreso` : ''}
                />
                <KPICard
                  label="Flujo de Caja"
                  value={formatCurrencyFull(computed.flujoCaja)}
                  sublabel={computed.flujoCaja >= 0 ? 'superávit' : 'déficit'}
                  accent
                />
                <KPICard
                  label="Valor Neto"
                  value={formatCurrencyFull(computed.valorNeto)}
                  sublabel="activos − deudas"
                />
              </div>
            </section>

            {/* 5 CUBETAS TÁCTICAS — Signature */}
            <section className="mb-8 md:mb-12">
              <div className="flex items-baseline justify-between mb-3 md:mb-4 flex-wrap gap-2">
                <div>
                  <div
                    className="text-[10px] tracking-[0.2em] uppercase mb-1"
                    style={{ color: C.textSecondary, fontFamily: 'Inter, sans-serif' }}
                  >
                    ── Arquitectura del dinero
                  </div>
                  <h2
                    className="text-xl md:text-2xl"
                    style={{ color: C.textPrimary, fontFamily: "'Instrument Serif', serif" }}
                  >
                    Las 5 Cubetas Tácticas
                  </h2>
                </div>
                <div
                  className="text-[10px] hidden md:flex items-center gap-2"
                  style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif' }}
                >
                  <span style={{ color: C.gold }}>━ ━ ━</span>
                  <span className="tracking-wider uppercase">línea de meta</span>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-1.5 md:gap-3">
                {computed.cubetas.map((cubeta) => (
                  <CubetaSilo key={cubeta.key} cubeta={cubeta} visualScale={visualScale} />
                ))}
              </div>
            </section>

            {/* MÉTRICAS DEL ARQUITECTO */}
            <section className="mb-8 md:mb-12">
              <div className="mb-3 md:mb-4">
                <div
                  className="text-[10px] tracking-[0.2em] uppercase mb-1"
                  style={{ color: C.textSecondary, fontFamily: 'Inter, sans-serif' }}
                >
                  ── Ratios de salud
                </div>
                <h2
                  className="text-xl md:text-2xl"
                  style={{ color: C.textPrimary, fontFamily: "'Instrument Serif', serif" }}
                >
                  Métricas del Arquitecto
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-3">
                {computed.metricas.map((m, i) => (
                  <MetricRow key={i} m={m} />
                ))}
              </div>
            </section>

            {/* CTA / BRIDGE */}
            <section
              className="p-5 md:p-8 mb-8"
              style={{
                border: `1px solid ${C.borderStrong}`,
                borderRadius: '4px',
                backgroundColor: C.bgCard,
              }}
            >
              <div
                className="text-[10px] tracking-[0.25em] uppercase mb-3"
                style={{ color: C.gold, fontFamily: 'Inter, sans-serif' }}
              >
                Próximo paso
              </div>
              <h3
                className="text-xl md:text-2xl mb-3 leading-tight"
                style={{ color: C.textPrimary, fontFamily: "'Instrument Serif', serif" }}
              >
                El diagnóstico muestra el daño.{' '}
                <span style={{ fontStyle: 'italic', color: C.gold }}>
                  El próximo paso es el diseño.
                </span>
              </h3>
              <p
                className="mb-5 max-w-2xl text-sm md:text-base"
                style={{ color: C.textSecondary, fontFamily: 'Inter, sans-serif', lineHeight: 1.6 }}
              >
                Suscríbete gratis y recibe en tu correo pasos prácticos, en español, para arreglar tu cubeta más débil.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <button
                  onClick={() => window.open('https://angelmoralesbh.substack.com/subscribe', '_blank', 'noopener,noreferrer')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold tracking-wider uppercase transition-all cursor-pointer hover:opacity-90"
                  style={{
                    backgroundColor: C.gold,
                    color: C.bg,
                    border: 'none',
                    fontFamily: 'Inter, sans-serif',
                    letterSpacing: '0.12em',
                    borderRadius: '2px',
                  }}
                >
                  Suscribirme gratis
                  <ExternalLink size={13} />
                </button>
                <span
                  className="text-xs"
                  style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif' }}
                >
                  Gratis · en Substack · cancela cuando quieras
                </span>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer
        className="px-4 md:px-8 py-6 mt-4"
        style={{ borderTop: `1px solid ${C.border}` }}
      >
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-2">
          <div
            className="text-[10px] tracking-wider uppercase"
            style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif', letterSpacing: '0.1em' }}
          >
            ALF · Arquitecto de Liderazgo Financiero
          </div>
          <div
            className="text-[10px]"
            style={{ color: C.textMuted, fontFamily: 'Inter, sans-serif' }}
          >
            Datos solo en tu navegador. Cero servidores externos.
          </div>
        </div>
      </footer>
    </div>
  );
}
