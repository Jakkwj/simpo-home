import React, {useId, useMemo, useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import CurveMetrics from '@site/src/components/CurveMetrics';
import PublicResultLink from '@site/src/components/PublicResultLink';
import links from '@site/src/data/deng2021Links.json';
import data from '@site/src/data/deng2021.json';
import publicNse from '@site/src/data/deng2021PublicNse.json';
import styles from './styles.module.css';

type Series = {
  panel: string;
  key: string;
  unit: string;
  reference: (number | null)[];
  sim: number[];
  rmse: number;
  peak: number;
  estimate?: number[];
  fitRmse?: number;
};
type Batch = keyof typeof data;
// Each value comes from NSE.Batch in the public simulation or estimation report.
const simulationNse: Record<Batch, Record<string, number>> = publicNse.simulation;
const estimationNse: Partial<Record<Batch, Record<string, number>>> = publicNse.estimation;
const labels: Record<string, string> = {
  S_S2O3: 'S₂O₃²⁻', S_SO4: 'SO₄²⁻', S_S0: 'S⁰', S_NO3: 'NO₃⁻', S_NO2: 'NO₂⁻',
  S_NH4: 'NH₄⁺', S_N2: 'N₂', S_N2A: 'N₂ · AMX', S_N2D: 'N₂ · DEN',
};
const width = 300, height = 158, left = 38, right = 286, top = 10, bottom = 131;
const early = 18 * 60;
const format = (n: number, digits = 3) => String(Number(n.toFixed(digits)));

// Irregular output times share a real-time axis, including the slider.
function closestTime(seconds: number[], time: number, end: number, candidates?: number[]) {
  let nearest = 0;
  const consider = (i: number) => {
    if (Math.abs(seconds[i] - time) < Math.abs(seconds[nearest] - time)) nearest = i;
  };
  if (candidates?.length) candidates.forEach(consider);
  else seconds.forEach((t, i) => {if (t <= end) consider(i);});
  return nearest;
}

function geometry(s: Series, seconds: number[], end: number) {
  // Include the first SIMPO point past the viewport so the polyline reaches its edge.
  const beyond = seconds.findIndex(t => t > end);
  const stop = beyond < 0 ? seconds.length : beyond + 1;
  const points: number[] = [];
  let high = 0;
  for (let i = 0; i < stop; i++) {
    const ref = s.reference[i];
    high = Math.max(high, s.sim[i], s.estimate?.[i] ?? 0);
    if (i > 0 && seconds[i] <= end && ref !== null) {
      points.push(i);
      high = Math.max(high, ref);
    }
  }
  const rough = (high || 1) / 4;
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * base >= rough)! * base;
  const ticks = [0, step, 2 * step, 3 * step, 4 * step];
  const x = (i: number) => left + seconds[i] / end * (right - left);
  const y = (value: number) => bottom - value / (4 * step) * (bottom - top);
  const path = (values?: number[]) => values?.slice(0, stop).map((v, i) =>
    (i ? 'L' : 'M') + x(i).toFixed(2) + ',' + y(v).toFixed(2)).join(' ');
  return {x, y, ticks, points, sim: path(s.sim), estimate: path(s.estimate)};
}

function Plot({s, batch, seconds, index, select, end, showFit, zh}: {
  s: Series; batch: Batch; seconds: number[]; index: number; select: (i: number) => void;
  end: number; showFit: boolean; zh: boolean;
}) {
  const clip = useId();
  const g = useMemo(() => geometry(s, seconds, end), [s, seconds, end]);
  const title = s.key === 'S_N2' ? (zh ? '累计 N₂' : 'Total N₂') : labels[s.key];
  const panel = batch + ' · ' + s.panel + ' ' + title;
  const ref = s.reference[index];
  const estimate = showFit ? s.estimate : undefined;
  const fitNse = estimationNse[batch]?.[s.key];
  const minutes = end === early;
  const divisor = minutes ? 60 : 3600;
  const unit = minutes ? 'min' : 'h';
  function point(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - box.left) * width / box.width;
    const t = Math.max(0, Math.min(1, (px - left) / (right - left))) * end;
    // Each panel has its own digitized times. Snap to one of its real readings,
    // or to a saved output if this window has no readings for this variable.
    const mark = (e.target as SVGElement).dataset.reading;
    select(mark !== undefined ? Number(mark) : closestTime(seconds, t, end, g.points));
  }
  return <section className={styles.panel} aria-label={s.panel + ' ' + title}>
    <div className={styles.title}>
      <span>{s.panel}</span><strong>{title}</strong><span>{s.unit}</span>
    </div>
    <svg className={styles.plot} viewBox={'0 0 ' + width + ' ' + height} role="img"
      aria-label={s.panel + ' ' + title + ' (' + s.unit + '), ' + (zh ? '时间' : 'Time') + ' (' + unit + ')'}
      onPointerDown={point} onPointerMove={e => {if (e.pointerType !== 'touch' || e.buttons) point(e);}}>
      <defs><clipPath id={clip}><rect x={left - 1} y="0" width={right - left + 2} height={bottom + 2}/></clipPath></defs>
      {g.ticks.map(v => <g key={v}>
        <line className={styles.gridline} x1={left} x2={right} y1={g.y(v)} y2={g.y(v)}/>
        <text x={left - 6} y={g.y(v)} textAnchor="end" dy=".34em">{format(v)}</text>
      </g>)}
      {[0, .5, 1].map(p => <text key={p} x={left + p * (right - left)} y={bottom + 17}
        textAnchor={p === 0 ? 'start' : p === 1 ? 'end' : 'middle'}>
        {format(p * end / divisor)}{p === 1 ? ' ' + unit : ''}
      </text>)}
      <g clipPath={'url(#' + clip + ')'}>
        <path className={styles.sim} d={g.sim}/>
        {estimate && <path className={styles.fit} d={g.estimate}/>}
      </g>
      {g.points.map(i => <circle key={i} data-reading={i} cx={g.x(i)} cy={g.y(s.reference[i]!)} r="2.8"/>)}
      <line className={styles.cursor} x1={g.x(index)} x2={g.x(index)} y1={top} y2={bottom}/>
      <circle className={styles.sim} cx={g.x(index)} cy={g.y(s.sim[index])} r="3.2"/>
      {estimate && <circle className={styles.fit} cx={g.x(index)} cy={g.y(estimate[index])} r="2.4"/>}
      {index > 0 && ref !== null &&
        <circle className={styles.selected} cx={g.x(index)} cy={g.y(ref)} r="4.3"/>}
    </svg>
    <div className={styles.time}>{zh ? '时间' : 'Time'}<b>{format(seconds[index] / divisor, 5)} {unit}</b></div>
    <dl className={styles.readout}>
      <dt><i className={styles.ref}/>{index === 0 ? (zh ? '重建起点' : 'Initial value') : (zh ? '原文' : 'Paper')}</dt>
      <dd>{ref === null ? '—' : format(ref, 4)}</dd>
      <dt><i className={styles.sim}/>
        <PublicResultLink project={links[batch].project} target={s.key} panel={panel} label="SIMPO"/>
      </dt>
      <dd>{format(s.sim[index], 4)}</dd>
      {estimate && <>
        <dt><i className={styles.fit}/>
          <PublicResultLink project={links[batch].estimation} target={s.key} panel={panel}
            label={zh ? '分批重估' : 'Refit'}/>
        </dt>
        <dd>{format(estimate[index], 4)}</dd>
      </>}
    </dl>
    <CurveMetrics unit={s.unit} rmse={format(s.rmse)} nse={simulationNse[batch][s.key]}
      comparison={estimate && s.fitRmse !== undefined && fitNse !== undefined
        ? {label: zh ? '分批重估' : 'Refit', rmse: format(s.fitRmse), nse: fitNse}
        : undefined}/>
    <button type="button" className={styles.peak} onClick={() => select(s.peak)}
      aria-label={title + (zh ? ' 跳至全程最大绝对偏差' : ' Go to maximum absolute error over the full run')}>
      {zh ? '最大偏差' : 'Max. error'} · {format(Math.abs(s.sim[s.peak] - s.reference[s.peak]!))}
    </button>
  </section>;
}

export default function CurveComparison({batch}: {batch: Batch}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const slider = useId();
  const {series, seconds} = data[batch];
  const canZoom = batch === 'A1' || batch === 'B1';
  const [zoom, setZoom] = useState(false);
  const [showFit, setShowFit] = useState(false);
  const initial = series.find(s => s.key === 'S_S2O3') ?? series[0];
  const [index, setIndex] = useState(initial.peak);
  const end = zoom ? early : seconds[seconds.length - 1];
  const last = zoom ? seconds.findIndex(t => t > end) - 1 : seconds.length - 1;
  const time = zoom ? format(seconds[index] / 60, 4) + ' min' : format(seconds[index] / 3600, 5) + ' h';
  function select(i: number) {
    if (seconds[i] > end) setZoom(false);
    setIndex(i);
  }
  return <div className={styles.comparison} role="group" data-batch={batch}
    aria-label={batch + (zh ? ' 曲线对照' : ' curve comparison')}>
    <div className={styles.legend}>
      <span><i className={styles.ref}/>{zh ? '作者模拟线读数' : 'Published simulation'}</span>
      <span><i className={styles.sim}/>SIMPO</span>
      {batch.startsWith('B') && <label>
        <input type="checkbox" checked={showFit} onChange={e => setShowFit(e.target.checked)}/>
        <i className={styles.fit}/>{zh ? '分批重估菌量' : 'Refit biomass per batch'}
      </label>}
      {canZoom && <button className={styles.zoom} type="button" aria-pressed={zoom}
        onClick={() => {
          if (!zoom && seconds[index] > early) setIndex(initial.peak);
          setZoom(!zoom);
        }}>
        {zoom ? (zh ? '恢复完整时段' : 'Show full run') : (zh ? '放大前 18 分钟' : 'Zoom to first 18 min')}
      </button>}
    </div>
    <div className={styles.controls}>
      <label htmlFor={slider}>{zh ? '时间游标' : 'Time cursor'}</label>
      <input id={slider} type="range" min="0" max={end} step="1" value={seconds[index]} aria-valuetext={time}
        onChange={e => select(closestTime(seconds, Number(e.target.value), end))}
        onKeyDown={e => {
          if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            const move = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1;
            select(Math.max(0, Math.min(last, index + move)));
          }
        }}/>
      <output htmlFor={slider}>{time}</output>
    </div>
    <div className={styles.panels} data-count={series.length}>
      {series.map(s => <Plot key={s.key} s={s} batch={batch} seconds={seconds} index={index}
        select={select} end={end} showFit={showFit} zh={zh}/>)}
    </div>
    <div className={styles.note}>
      {zh ? '空心圆为原模拟线读数，— 表示该时刻没有读数。全程 RMSE 不含重建起点，SIMPO 报告的单项 NSE 包含起点。'
        : 'Open circles mark readings from the published curves. A dash means no reading at this time. Full-run RMSE excludes the reconstructed start. SIMPO includes it in each curve’s NSE.'}
    </div>
  </div>;
}
