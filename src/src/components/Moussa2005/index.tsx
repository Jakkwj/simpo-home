import React, {useId, useMemo, useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import CurveMetrics from '@site/src/components/CurveMetrics';
import metrics from '@site/src/components/CurveMetrics/styles.module.css';
import PublicResultLink from '@site/src/components/PublicResultLink';
import styles from '@site/src/components/NiYu2008/styles.module.css';
import curves from '@site/src/data/moussa2005.json';
import projects from '@site/src/data/moussa2005ProjectLinks.json';
import reports from '@site/src/data/moussa2005PublicNse.json';

type Series = typeof curves[number];
type Trace = 'reference' | 'simpo' | 'base';
type Project = keyof typeof reports;
type Target = keyof (typeof reports)[Project];
const targets: Record<Target, string> = {
  S_NH4: 'NH₄–N', S_NO2: 'NO₂–N', S_NO3: 'NO₃–N', OUR: 'OUR',
};
const traceStyle = {reference: styles.reference, simpo: styles.simpo, base: styles.shared};
const width = 300, height = 158, left = 36, right = 286, top = 12, bottom = 132;
const end = 240;
const x = (minute: number) => left + (right - left) * minute / end;
const format = (v: number) => String(Number(v.toPrecision(4)));

export function Nse({project, target}: {project: Project; target: Target}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const [srt, base] = project.split('_');
  const run = base ? (zh ? '表 3 菌量' : 'Table 3 biomass') : (zh ? '估计菌量' : 'Estimated biomass');
  return <span className={metrics.reportedNse}>
    <PublicResultLink project={projects[project]} target={target}
      panel={`SRT ${srt} d · ${run} · ${targets[target]} NSE`} label={reports[project][target].toFixed(5)}/>
  </span>;
}

function geometry(s: Series) {
  // Fixed across the Table 3 toggle. The short nitrite peak at 100 d has its own scale.
  const all = [...s.reference, ...s.simpo, ...s.base];
  const lo = Math.min(...all, 0), hi = Math.max(...all);
  const rough = (hi - lo || 1) / 4;
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find(n => n * base >= rough)! * base;
  const floor = Math.floor(lo / step) * step;
  const ceil = Math.max(floor + step, Math.ceil(hi / step) * step);
  const y = (v: number) => bottom - ((v - floor) / (ceil - floor)) * (bottom - top);
  const ticks = Array.from({length: Math.round((ceil - floor) / step) + 1}, (_, i) => floor + step * i);
  // The OUR series starts at minute one. Never shift it left to fill the missing intercept.
  const path = (values: number[]) => values.map((v, i) =>
    `${i ? 'L' : 'M'}${x(i + s.start).toFixed(2)},${y(v).toFixed(2)}`).join(' ');
  return {y, ticks, paths: {reference: path(s.reference), simpo: path(s.simpo), base: path(s.base)}};
}

function Plot({s, minute, select, showBase, zh}: {
  s: Series; minute: number; select: (v: number) => void; showBase: boolean;
  zh: boolean;
}) {
  const g = useMemo(() => geometry(s), [s]);
  const key = s.srt === 30 ? '30' : '100';
  const baseKey = `${key}_base` as const;
  const index = minute - s.start;
  const target = s.target as Target;
  const title = targets[target];
  const panel = `SRT ${s.srt} d · ${title}`;
  const traces: Trace[] = showBase ? ['reference', 'simpo', 'base'] : ['reference', 'simpo'];
  const labels = {reference: zh ? '原文' : 'Paper', simpo: 'SIMPO', base: zh ? '表 3 菌量' : 'Table 3'};
  const clock = zh ? '反应时间 (min)' : 'Time (min)';
  const missing = zh ? '原图起点有多个读数，OUR 从第 1 分钟开始对照。' :
    'The published OUR line has multiple initial values. Comparison starts at minute 1.';

  function point(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const cursor = width * (e.clientX - rect.left) / rect.width;
    select(Math.min(end, Math.max(0, Math.round(end * (cursor - left) / (right - left)))));
  }
  return <section className={styles.panel} aria-label={panel}>
    <div className={styles.panelTitle}>
      <span className={styles.panelId}>SRT {s.srt} d</span><strong>{title}</strong>
    </div>
    <div className={styles.units}>{s.unit}</div>
    <svg className={styles.plot} viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={`${panel}, ${s.unit}, ${clock}`} onPointerDown={point}
      onPointerMove={e => {if (e.pointerType !== 'touch' || e.buttons) point(e);}}>
      {g.ticks.map(t => <g key={t}>
        <line className={styles.gridline} x1={left} x2={right} y1={g.y(t)} y2={g.y(t)}/>
        <text x={left - 6} y={g.y(t)} textAnchor="end" dy=".34em">{format(t)}</text>
      </g>)}
      {[0, 60, 120, 180, end].map(t => <text key={t} x={x(t)} y={bottom + 16}
        textAnchor={t === 0 ? 'start' : t === end ? 'end' : 'middle'}>{t}</text>)}
      {traces.map(k => <path key={k} className={`${styles.line} ${traceStyle[k]}`} d={g.paths[k]}/>)}
      <line className={styles.cursor} x1={x(minute)} x2={x(minute)} y1={top} y2={bottom}/>
      {index >= 0 && traces.map(k => <circle key={k} className={`${styles.dot} ${traceStyle[k]}`}
        cx={x(minute)} cy={g.y(s[k][index])} r={k === 'reference' ? 3.6 : 2.3}/>)}
    </svg>
    <div className={styles.time}>{clock}<b>{minute}</b></div>
    <dl className={styles.readout}>{traces.map(k => {
      const project = k === 'reference' ? undefined : projects[k === 'base' ? baseKey : key];
      return <React.Fragment key={k}>
        <dt><i className={`${styles.sample} ${traceStyle[k]}`} aria-hidden="true"/>
          {project ? <PublicResultLink project={project} target={s.target} panel={panel} label={labels[k]}/> : labels[k]}
        </dt>
        <dd>{index >= 0 ? format(s[k][index]) : <span title={missing} aria-label={missing}>—</span>}</dd>
      </React.Fragment>;
    })}</dl>
    <CurveMetrics unit={s.unit} rmse={s.rmse.toFixed(2)} nse={reports[key][target]}
      comparison={showBase ? {label: labels.base, rmse: s.baseRmse.toFixed(2), nse: reports[baseKey][target]} : undefined}/>
  </section>;
}

export default function CurveComparison({figure}: {figure: '5_30' | '5_100'}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const sliderId = useId();
  const srt = figure === '5_30' ? 30 : 100;
  const [showBase, setBase] = useState(false);
  const [minute, select] = useState(srt === 30 ? 110 : 105);
  const title = zh ? '图 5 原模拟线与 SIMPO 对照' : 'Figure 5 published simulation and SIMPO';
  return <div className={styles.comparison} role="group" data-figure={figure} aria-label={`${title} · SRT ${srt} d`}>
    <div className={styles.legend}>
      <span><i className={`${styles.sample} ${styles.reference}`} aria-hidden="true"/>
        {zh ? '作者模拟' : 'Published simulation'}</span>
      <span><i className={`${styles.sample} ${styles.simpo}`} aria-hidden="true"/>
        {zh ? 'SIMPO · 估计初始菌量' : 'SIMPO · estimated biomass'}</span>
      <label><input type="checkbox" checked={showBase} onChange={e => setBase(e.target.checked)}/>
        <i className={`${styles.sample} ${styles.shared}`} aria-hidden="true"/>
        {zh ? 'SIMPO · 直接用表 3 菌量' : 'SIMPO · Table 3 biomass'}</label>
    </div>
    <div className={styles.panels} data-count="4">
      {curves.filter(s => s.srt === srt).map(s => <Plot key={s.target} s={s} minute={minute} select={select}
        showBase={showBase} zh={zh}/>)}
    </div>
    <div className={styles.controls}>
      <label htmlFor={sliderId}>{zh ? '时间游标' : 'Time cursor'}</label>
      <input id={sliderId} type="range" min="0" max={end} step="1" value={minute}
        aria-valuetext={zh ? `${minute} 分钟` : `${minute} min`} onChange={e => select(Number(e.target.value))}/>
      <output htmlFor={sliderId}>{minute} min</output>
    </div>
  </div>;
}
