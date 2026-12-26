export type Panel = 'emissions' | 'water' | 'split' | 'pathways';
export type Basis = 3 | 4;
export type Species = 'N2O' | 'NH4' | 'NO3' | 'NO2';
export type Fit = 'A' | 'B';
type Series = Record<Fit, number[]>;
type Calibrated = Series & {Aobs: number[]; Bobs: number[]};
type Point = [time: number, measured: number, author: number, simpo: number];
type Curves = {a: number[]; s: number[]};
type Measured = Curves & {
  obs: Point[];
  scores: [vsAuthor: number, vsMeasured: number | null, authorVsMeasured: number | null];
};
type Derived = Curves & {
  scores: [vsAuthor: number, authorMean: number, simpoMean: number];
};

const splits = {
  single: ['E40', 'E50', 'E60'],
  total: ['total_5050', 'total_4060'],
  factor: ['EF_5050_pct', 'EF_4060_pct'],
} as const;
export type Split = keyof typeof splits;
type Scenario = (typeof splits)[Split][number];
const pathways = ['ND', 'NN', 'DEN'] as const;
const species: Species[] = ['NH4', 'NO3', 'NO2'];
export const aerobic = ['AER1', 'AER2', 'AER3'];
export const tanks = ['ANA1', 'ANX1', ...aerobic, 'ANX2', 'AER4'];
const rateUnit = 'kg N₂O-N/d';

// Figure 7 has one paper curve and two alternative scopes for the SIMPO sum.
const data: Record<Scenario, {a: number[]} & Record<Basis, Omit<Derived, 'a'>>> &
  Record<`${Species}_${string}`, Measured> &
  Record<`${string}_${(typeof pathways)[number]}`, Derived> = require('@site/src/data/solis2022.json');

// Five-minute trajectories for each run, plus unrounded model output in the
// same order as the original observations (including off-grid gas samples).
const fitted: Record<`${Species}_${string}`, Calibrated> & Record<string, Series> =
  require('@site/src/data/solis2022Calibrated.json');

function measured(tank: string, indicator: Species) {
  const gas = indicator === 'N2O';
  return {
    ...data[`${indicator}_${tank}`],
    fit: fitted[`${indicator}_${tank}`],
    fig: gas ? '6' : '5',
    tank, indicator, unit: gas ? rateUnit : 'mg N/L',
  };
}
export const emissions = aerobic.map(tank => measured(tank, 'N2O'));
export const water = tanks.flatMap(tank => species.map(id => measured(tank, id)));
export type SampleChart = (typeof emissions)[number];
export type Chart = SampleChart | (Derived & {
  fit: Series; fig: string; indicator: Scenario | (typeof pathways)[number]; tank: string; unit: string;
});

export function charts(panel: Panel, tank: string, split: Split, basis: Basis): Chart[] {
  if (panel === 'emissions') return emissions;
  if (panel === 'water') return water.filter(d => d.tank === tank);
  if (panel === 'pathways') return pathways.map(indicator => ({
    ...data[`${tank}_${indicator}`], fit: fitted[`${tank}_${indicator}`],
    fig: 'S8', indicator, tank, unit: '%',
  }));
  return splits[split].map(indicator => ({
    ...data[indicator][basis], a: data[indicator].a, fit: fitted[`${indicator}_${basis}`], fig: '7',
    indicator, tank: 'AER1–' + basis, unit: split === 'factor' ? '%' : rateUnit,
  }));
}

const names = {
  N2O: ['N₂O', 'N₂O'],
  NH4: ['Ammonia N', '氨氮'],
  NO3: ['Nitrate N', '硝酸盐氮'],
  NO2: ['Nitrite N', '亚硝酸盐氮'],
  ND: ['Nitrifier denitrification', '硝化菌反硝化'],
  NN: ['Nitrifier nitrification', '硝化菌硝化'],
  DEN: ['Denitrification', '反硝化'],
  E40: ['40%', '40%'],
  E50: ['50%', '50%'],
  E60: ['60%', '60%'],
  total_5050: ['50/50', '50/50'],
  total_4060: ['40/60', '40/60'],
  EF_5050_pct: ['50/50', '50/50'],
  EF_4060_pct: ['40/60', '40/60'],
};

export function title({tank, indicator}: Chart, zh: boolean) {
  return tank + ' · ' + names[indicator][zh ? 1 : 0];
}

export const format = (n: number | null) => n == null ? '—' : n.toFixed(3).replace('-', '−');

// Gas samples can fall between two five-minute outputs. Keep their original
// paired values and interpolate other tanks at that same cursor time.
export const grid = emissions[0].a.map((_, i) => i / 12);
export const samples = (d: Chart): Point[] => 'obs' in d ? d.obs : [];
export function values(d: Chart, t: number) {
  if ('obs' in d) {
    const index = d.obs.findIndex(([time]) => time === t);
    if (index >= 0) {
      const [, observed, a, s] = d.obs[index];
      return {a, s, observed, A: d.fit.Aobs[index], B: d.fit.Bobs[index]};
    }
  }
  const i = Math.floor(t * 12), f = t * 12 - i;
  const at = (v: number[]) => f ? v[i] * (1 - f) + v[i + 1] * f : v[i];
  return {a: at(d.a), s: at(d.s), A: at(d.fit.A), B: at(d.fit.B), observed: null};
}

function nse(reference: number[], prediction: number[]) {
  const mean = reference.reduce((sum, v) => sum + v, 0) / reference.length;
  const variance = reference.reduce((sum, v) => sum + (v - mean) ** 2, 0);
  if (!variance) return null;
  return 1 - reference.reduce((sum, v, i) => sum + (v - prediction[i]) ** 2, 0) / variance;
}

const hourly = (series: number[]) => series.filter((_, i) => i % 12 === 0);

export function fitScores(d: Chart, fit: Fit) {
  const curve = d.fit[fit];
  const paper = nse(hourly(d.a), hourly(curve));
  if (!('obs' in d)) {
    // Trapezoidal time average over 864 equal intervals.
    const mean = curve.slice(1).reduce((sum, v, i) => sum + (v + curve[i]) / 2, 0) / (curve.length - 1);
    return {paper, mean};
  }
  const model = fit === 'A' ? d.fit.Aobs : d.fit.Bobs;
  const measured = nse(d.obs.map(p => p[1]), model);
  if (d.indicator !== 'N2O') return {paper, measured};
  const period = (training: boolean) => {
    const indices = d.obs.map((_, i) => i).filter(i => (d.obs[i][0] <= 48) === training);
    const ref = indices.map(i => d.obs[i][1]);
    return [nse(ref, indices.map(i => d.obs[i][3])), nse(ref, indices.map(i => model[i]))];
  };
  return {paper, measured, training: period(true), holdout: period(false)};
}

export function download(file: string, plots: Chart[], pairsOnly = false) {
  const rows = ['figure,tank,indicator,unit,time_h,measured,author,simpo,calibrated_A,calibrated_B,delta_A,delta_B'];
  for (const d of plots) {
    const times = new Set(samples(d).map(([t]) => t));
    if (!pairsOnly) grid.forEach(t => times.add(t));
    Array.from(times).sort((a, b) => a - b).forEach(t => {
      const v = values(d, t);
      rows.push([d.fig, d.tank, d.indicator, d.unit, t, v.observed, v.a, v.s,
        v.A, v.B, v.A - v.s, v.B - v.s].join(','));
    });
  }
  const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.join('\r\n')], {type: 'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Girona-2022-' + file + '.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
