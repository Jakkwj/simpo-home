import React, {useId, useMemo, useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import CurveMetrics from '@site/src/components/CurveMetrics';
import PublicResultLink from '@site/src/components/PublicResultLink';
import projectLinks from '@site/src/data/niYu2008ProjectLinks.json';
import curves from '@site/src/data/niYu2008.json';
import publicNse from '@site/src/data/niYu2008PublicNse.json';
import styles from './styles.module.css';

type Series = {
  panel: string;
  key: string;
  unit: string;
  times: number[];
  reference: number[];
  simpo: number[];
  shared?: number[];
  acetateFit?: number[];
  acetateFitRmse?: number;
  localState?: string;
  rmse: number;
};
type Alternative = 'shared' | 'acetateFit';
type Trace = 'reference' | 'simpo' | Alternative;
const labels: Record<string, [string, string]> = {
  NO3_N: ['NO₃–N', 'NO₃–N'], NO2_N: ['NO₂–N', 'NO₂–N'], NOx_N: ['NOₓ–N', 'NOₓ–N'],
  NO3_plus_0p6_NO2_N: ['NO₃–N + 0.6 NO₂–N', 'NO₃–N + 0.6 NO₂–N'],
  acetate: ['Acetate', '乙酸'], acetate_C: ['Acetate carbon', '乙酸碳'], PHB: ['PHB', 'PHB'],
  N2: ['Cumulative N₂', '累计 N₂'],
};
// Keys in the digitized curves differ from the target names saved in Dash.
const targets: Record<string, string> = {
  NO3_N: 'Nitrate', NO2_N: 'Nitrite', NOx_N: 'NOx', NO3_plus_0p6_NO2_N: 'CorrectedN',
  acetate: 'Acetate_C', acetate_C: 'Acetate_C', PHB: 'PHB_C', N2: 'GasN2',
};
const projects: Record<string, string> = projectLinks;
// Saved NSE.Batch scores use the same project and target keys as the public links.
const scores: Record<string, Record<string, number>> = publicNse;
const ions: Record<string, string> = {NO3_N: 'NO₃⁻', NO2_N: 'NO₂⁻'};
const format = (value: number, digits = 3) => String(Number(value.toPrecision(digits)));
const width = 300, height = 158;
const left = 38, right = 285, top = 12, bottom = 132;

function geometry(s: Series) {
  const all = [...s.reference, ...s.simpo, ...(s.shared ?? s.acetateFit ?? [])];
  const low = Math.min(...all), high = Math.max(...all);
  const roughStep = (high - low || Math.max(Math.abs(high), 1)) / 3;
  const base = 10 ** Math.floor(Math.log10(roughStep));
  const step = [1, 2, 2.5, 5, 10].find(n => n * base >= roughStep)! * base;
  const yMin = Math.floor(low / step) * step;
  const yMax = Math.max(yMin + step, Math.ceil(high / step) * step);
  const first = s.times[0], last = s.times[s.times.length - 1];
  const x = (t: number) => left + ((t - first) / (last - first)) * (right - left);
  const y = (v: number) => bottom - ((v - yMin) / (yMax - yMin)) * (bottom - top);
  const ticks = Array.from({length: Math.round((yMax - yMin) / step) + 1}, (_, i) => yMin + i * step);
  const path = (values?: number[]) => values?.map((v, i) =>
    `${i ? 'L' : 'M'}${x(s.times[i]).toFixed(2)},${y(v).toFixed(2)}`).join(' ');
  const paths = {reference: path(s.reference), simpo: path(s.simpo), shared: path(s.shared), acetateFit: path(s.acetateFit)};
  return {x, y, ticks, first, last, paths};
}

function Plot({s, figure, position, select, alternative, zh, timeLabel}: {
  s: Series; figure: string; position: number; select: (p: number) => void; alternative?: Alternative; zh: boolean; timeLabel: string;
}) {
  const g = useMemo(() => geometry(s), [s]);
  const sharedRmse = useMemo(() => {
    if (!s.shared) return undefined;
    const sum = s.shared.reduce((total, v, i) => total + (v - s.reference[i]) ** 2, 0);
    return Math.sqrt(sum / s.shared.length);
  }, [s]);
  const index = Math.round(position * (s.times.length - 1));
  const t = s.times[index];
  const active: Trace[] = ['reference', 'simpo'];
  if (alternative && s[alternative]) active.push(alternative);
  const drawingOrder = s.acetateFit ? [active[1], active[0], ...active.slice(2)] : active;
  const nitrogenProxy = s.localState === 'S_NOx';
  const project = figure === '9' ? s.panel : figure;
  const target = nitrogenProxy ? 'NOx_proxy' : targets[s.key];
  const ion = s.panel === '7B' && ions[s.key];
  const title = nitrogenProxy ? 'NO₃⁻ / NOₓ' : ion || labels[s.key]?.[zh ? 1 : 0] || s.key;
  const dose = s.panel === '9A' ? 100 : s.panel === '9B' ? 1000 : undefined;
  const paper = zh ? '原文' : 'Paper';
  const proxy = zh ? 'NOₓ 代理' : 'NOₓ proxy';
  const readoutNames = {
    reference: nitrogenProxy ? `${paper} · NO₃⁻` : paper,
    simpo: nitrogenProxy ? `SIMPO · ${proxy}` : 'SIMPO',
    shared: zh ? '共用菌量' : 'Shared biomass',
    acetateFit: nitrogenProxy ? `LSODA · ${proxy}` : 'LSODA',
  };
  function point(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const cursorX = (e.clientX - rect.left) * width / rect.width;
    select(Math.max(0, Math.min(1, (cursorX - left) / (right - left))));
  }
  return <section className={styles.panel} aria-label={`${s.panel} ${title}`}>
    <div className={styles.panelTitle}><span className={styles.panelId}>{s.panel}</span><strong>{title}</strong></div>
    <div className={styles.units}>{s.unit}{dose && <span> · {dose} mg N/L {zh ? '投加量' : 'dose'}</span>}
      {nitrogenProxy && <span> · NOₓ = NO₃⁻ + NO₂⁻</span>}
    </div>
    <svg className={styles.plot} viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={`${s.panel} ${title} (${s.unit}), ${timeLabel}`}
      onPointerDown={point} onPointerMove={e => {if (e.pointerType !== 'touch' || e.buttons) point(e);}}>
      {g.ticks.map(v => <g key={v}>
        <line className={styles.gridline} x1={left} x2={right} y1={g.y(v)} y2={g.y(v)}/>
        <text x={left - 6} y={g.y(v)} textAnchor="end" dy=".34em">{format(v)}</text>
      </g>)}
      {[0, 0.5, 1].map(p => <text key={p} x={left + p * (right - left)} y={bottom + 16}
        textAnchor={p === 0 ? 'start' : p === 1 ? 'end' : 'middle'}>{format(g.first + p * (g.last - g.first))}</text>)}
      {drawingOrder.map(k => <path key={k} className={`${styles.line} ${styles[k]}`} d={g.paths[k]}/>)}
      <line className={styles.cursor} x1={g.x(t)} x2={g.x(t)} y1={top} y2={bottom}/>
      {active.map(k => <circle key={k} className={`${styles.dot} ${styles[k]}`} cx={g.x(t)}
        cy={g.y(s[k]![index])} r={k === 'reference' ? 3.6 : 2.3}/>)}
    </svg>
    <div className={styles.time}>{timeLabel} <b>{format(t, 4)}</b></div>
    <dl className={styles.readout}>{active.map(k => <React.Fragment key={k}>
      <dt><i className={`${styles.sample} ${styles[k]}`} aria-hidden="true"/>
        {k === 'simpo' || k === 'shared'
          ? <PublicResultLink project={projects[k === 'shared' ? project + '_shared' : project]}
              target={target} panel={s.panel + ' ' + title} label={readoutNames[k]}/>
          : readoutNames[k]}
      </dt>
      <dd>{format(s[k]![index], 4)}</dd>
    </React.Fragment>)}</dl>
    <CurveMetrics unit={s.unit} rmse={s.shared ? s.rmse.toFixed(2) : format(s.rmse)}
      nse={scores[project][target]}
      comparison={alternative === 'shared' && sharedRmse !== undefined
        ? {label: zh ? '共用菌量' : 'Shared', rmse: sharedRmse.toFixed(2), nse: scores[project + '_shared'][target]}
        : alternative === 'acetateFit' && s.acetateFitRmse !== undefined
          ? {label: 'LSODA', rmse: format(s.acetateFitRmse), nse: null}
          : undefined}/>
  </section>;
}

export default function CurveComparison({figure}: {figure: string | number}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const sliderId = useId();
  const figureId = String(figure);
  const asm3 = figureId === '7_ASM3';
  const panels = (curves as Record<string, Series[]>)[figureId];
  // In classic ASM3 the discussion compares the grid point closest to cycle hour 1.
  const [position, setPosition] = useState(asm3 ? 83 / 400 : figureId === '7' ? 23 / 400 : 0);
  const [showAlternative, setShowAlternative] = useState(false);
  if (!panels?.length) return null;
  const alternative: Alternative | undefined = asm3 ? 'acetateFit' : panels.some(s => s.shared?.length) ? 'shared' : undefined;
  const figureLabel = asm3 ? (zh ? '图 7 · 经典 ASM3' : 'Figure 7 · classic ASM3') : (zh ? `图 ${figure}` : `Figure ${figure}`);
  const referenceLabel = asm3 ? (zh ? '原文 ASM3' : 'Published ASM3') : (zh ? '作者模拟' : 'Published simulation');
  const simpoLabel = asm3 ? 'SIMPO ASM3' : alternative === 'shared' ? (zh ? 'SIMPO · 分组菌量' : 'SIMPO · dose-specific biomass') : 'SIMPO';
  const altLabel = asm3 ? (zh ? 'LSODA · 仅按乙酸重估菌量' : 'LSODA · biomass fitted to acetate alone') :
    (zh ? 'SIMPO · 共用菌量' : 'SIMPO · shared biomass');
  const cycle = figureId === '7' || asm3;
  const timeUnit = cycle || figureId === '9' ? 'h' : 'min';
  const clock = cycle ? (zh ? '周期时间' : 'Cycle time') : (zh ? '时间' : 'Time');
  const timeLabel = `${clock} (${timeUnit})`;
  const steps = Math.max(...panels.map(s => s.times.length - 1));
  const percent = `${format(100 * position)}%`;
  const panelTime = (s: Series) => format(s.times[Math.round(position * (s.times.length - 1))], 4);
  const spokenTime = figureId === '9' ? panels.map(s => `${s.panel} ${panelTime(s)} ${timeUnit}`).join(', ') :
    `${panelTime(panels[0])} ${timeUnit}`;
  const select = (p: number) => setPosition(Math.round(p * steps) / steps);
  return <div className={styles.comparison} data-model={asm3 ? 'ASM3' : undefined} role="group" aria-label={`${figureLabel} ${zh ? '曲线对照' : 'curve comparison'}`}>
    <div className={styles.legend}>
      <span><i className={`${styles.sample} ${styles.reference}`} aria-hidden="true"/>{referenceLabel}</span>
      <span><i className={`${styles.sample} ${styles.simpo}`} aria-hidden="true"/>{simpoLabel}</span>
      {alternative && <label><input type="checkbox" checked={showAlternative} onChange={e => setShowAlternative(e.target.checked)}/>
        <i className={`${styles.sample} ${styles[alternative]}`} aria-hidden="true"/>{altLabel}</label>}
    </div>
    <div className={styles.panels} data-count={panels.length}>
      {panels.map(s => <Plot key={`${s.panel}-${s.key}`} s={s} figure={figureId} position={position} select={select}
        alternative={showAlternative ? alternative : undefined} zh={zh} timeLabel={timeLabel}/>)}
    </div>
    <div className={styles.controls}>
      <label htmlFor={sliderId}>{zh ? '时间游标' : 'Time cursor'}</label>
      <input id={sliderId} type="range" min="0" max={steps} step="1" value={Math.round(position * steps)}
        aria-valuetext={`${percent}, ${spokenTime}`} onChange={e => select(Number(e.target.value) / steps)}/>
      <output htmlFor={sliderId}>{percent}</output>
    </div>
  </div>;
}
