import React, {useId, useMemo, useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import CurveMetrics from '@site/src/components/CurveMetrics';
import metrics from '@site/src/components/CurveMetrics/styles.module.css';
import PublicResultLink from '@site/src/components/PublicResultLink';
import base from '@site/src/components/NiYu2008/styles.module.css';
import curves from '@site/src/data/niFang2008.json';
import projectLinks from '@site/src/data/niFang2008ProjectLinks.json';
import publicNse from '@site/src/data/niFang2008PublicNse.json';
import styles from './styles.module.css';

type Version = 'H' | 'M';
type Trace = 'ref' | Version;
type Series = {
  panel: string;
  batch: string;
  target: string;
  n: number;
  ref: (number | null)[];
  H: number[];
  M: number[];
  scores?: Record<Version, {rmse: number; nse: number}>;
};
const figures: Record<string, Series[]> = curves;
const projects: Record<string, string> = projectLinks;
const reports: Record<string, Record<string, number>> = publicNse;
const versions: Version[] = ['H', 'M'];
const lineStyle = {ref: base.reference, H: base.simpo, M: base.shared};
const labels: Record<string, [string, string, string]> = {
  S_NO2: ['NO₂–N', 'NO₂–N', 'mg N/L'],
  S_NO3: ['NO₃–N', 'NO₃–N', 'mg N/L'],
  S_OUR: ['OUR', '耗氧速率 OUR', 'mg O₂/(L·h)'],
  X_N: ['Active NOB', '活性 NOB', 'mg COD/L'],
  X_EPS: ['EPS', 'EPS', 'mg COD/L'],
  SMP: ['Total SMP', '总 SMP', 'mg COD/L'],
  S_UAP: ['UAP', 'UAP', 'mg COD/L'],
  S_BAP: ['BAP', 'BAP', 'mg COD/L'],
  X_sum: ['Change from start', '相对初值的变化', '%'],
};
const doses: Record<string, number> = {'4A': 99, '4B': 204, '4C': 410};
const format = (value: number, digits = 4) => String(Number(value.toPrecision(digits)));
const formatRmse = (value: number) => value.toFixed(value < 1 ? 3 : 2);
const projectId = (s: Series, version: Version) => s.batch + '_' + version;
const reported = (s: Series, version: Version) => reports[projectId(s, version)]?.[s.target];

function Score({s, version}: {s: Series; version: Version}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const score = reported(s, version);
  if (score != null) return <>{score.toFixed(5)}</>;
  const title = zh ? '按原模拟线的有效读数计算' : 'Calculated from available readings of the published curve';
  return <abbr title={title}>{s.scores?.[version].nse.toFixed(5)}*</abbr>;
}

// The summary and plots use the same figure, release and target identifiers.
export function Nse({project, target}: {project: string; target: string}) {
  const [batch, version] = project.split('_');
  const s = figures[batch[0]]?.find(row => row.batch === batch && row.target === target);
  if (!s?.scores || (version !== 'H' && version !== 'M')) return <>—</>;
  const score = reported(s, version);
  return <span className={metrics.reportedNse}>
    {projects[project] && score != null
      ? <PublicResultLink project={projects[project]} target={target}
          panel={s.panel + ' · ' + version + ' · ' + target + ' NSE'} label={score.toFixed(5)}/>
      : <Score s={s} version={version}/>}
  </span>;
}

function Metrics({s, unit, zh}: {s: Series; unit: string; zh: boolean}) {
  if (!s.scores) return <p className={styles.note}>{zh
    ? '原图为 VSS，试算为颗粒 COD。缺少换算系数，仅比较各自的变化百分比。'
    : 'The paper shows VSS and SIMPO tracks particulate COD. Without a conversion factor, only percentage changes are shown.'}</p>;
  const {H, M} = s.scores;
  const h = reported(s, 'H'), m = reported(s, 'M');
  if (h != null && m != null) return <CurveMetrics label="H" unit={unit} rmse={formatRmse(H.rmse)} nse={h}
    comparison={{label: 'M', rmse: formatRmse(M.rmse), nse: m}}/>;
  return <table className={metrics.compare} aria-label={zh ? '全程拟合指标' : 'Full-run fit metrics'}>
    <thead><tr>
      <th scope="col">{zh ? '曲线' : 'Curve'}</th><th scope="col">RMSE <span>({unit})</span></th>
      <th scope="col">NSE</th>
    </tr></thead>
    <tbody>{versions.map(v => <tr key={v}>
      <th scope="row">{v}</th><td>{formatRmse(s.scores![v].rmse)}</td>
      <td><Score s={s} version={v}/></td>
    </tr>)}</tbody>
  </table>;
}

const width = 300, height = 158, left = 38, right = 285, top = 12, bottom = 132;
const ticksPerHour = 100;
function geometry(s: Series) {
  const all = [...s.ref.filter((v): v is number => v !== null), ...s.H, ...s.M];
  const low = Math.min(...all), high = Math.max(...all);
  const rough = (high - low || 1) / 4;
  const scale = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 1.5, 2, 2.5, 5, 10].find(n => n * scale >= rough)! * scale;
  const yMin = Math.floor(low / step) * step;
  const yMax = Math.max(yMin + step, Math.ceil(high / step) * step);
  const ticks = Array.from({length: Math.round((yMax - yMin) / step) + 1}, (_, i) => yMin + i * step);
  const end = s.ref.length - 1;
  const x = (i: number) => left + i / end * (right - left);
  const y = (value: number) => bottom - (value - yMin) / (yMax - yMin) * (bottom - top);
  // A missing sample breaks the path. A round zero-length line keeps isolated
  // dots in the printed dash-dot UAP trace visible without filling any gaps.
  const path = (values: Series['ref']) => values.map((value, i) => {
    if (value == null) return '';
    const start = values[i - 1] == null;
    const dot = start && values[i + 1] == null;
    return (start ? 'M' : 'L') + x(i).toFixed(2) + ',' + y(value).toFixed(2) + (dot ? 'h0' : '');
  }).join('');
  return {x, y, ticks, end, paths: {ref: path(s.ref), H: path(s.H), M: path(s.M)}};
}

function Plot({s, index, select, active, zh}: {
  s: Series; index: number; select: (i: number) => void; active: Trace[]; zh: boolean;
}) {
  const g = useMemo(() => geometry(s), [s]);
  const [english, chinese, unit] = labels[s.target];
  const title = zh ? chinese : english;
  const panel = s.panel + ' · ' + title;
  const time = zh ? '时间' : 'Time';
  const isRelative = s.panel === '5D';
  const dose = doses[s.panel];
  const pastEnd = index > g.end;
  const missing = pastEnd ? (zh ? '超出图示时段' : 'Outside the plotted interval') :
    (zh ? '原模拟线在此处无读数' : 'No reading on the published curve');
  function point(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) * width / rect.width;
    select(Math.round(g.end * Math.max(0, Math.min(1, (px - left) / (right - left)))));
  }
  return <section className={base.panel} aria-label={panel}>
    <div className={base.panelTitle}><span className={base.panelId}>{s.panel}</span><strong>{title}</strong></div>
    <div className={base.units}>{unit}
      {dose && <span> · {zh ? '投加量' : 'Dose'} {dose} mg N/L</span>}
      {!dose && !isRelative && <span> · {s.n} {zh ? '个对照点' : 'paired points'}</span>}
    </div>
    <svg className={base.plot} viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={`${panel} (${unit}), ${time} (h)`} onPointerDown={point}
      onPointerMove={e => {if (e.pointerType !== 'touch' || e.buttons) point(e);}}>
      {g.ticks.map(v => <g key={v}>
        <line className={base.gridline} x1={left} x2={right} y1={g.y(v)} y2={g.y(v)}/>
        <text x={left - 6} y={g.y(v)} textAnchor="end" dy=".34em">{format(v)}</text>
      </g>)}
      {[0, .5, 1].map(p => <text key={p} x={g.x(g.end * p)} y={bottom + 16}
        textAnchor={p === 0 ? 'start' : p === 1 ? 'end' : 'middle'}>
        {g.end * p / ticksPerHour}{p === 1 && ' h'}
      </text>)}
      {active.map(k => <path key={k} className={`${base.line} ${lineStyle[k]}`} d={g.paths[k]}/>)}
      {!pastEnd && <line className={base.cursor} x1={g.x(index)} x2={g.x(index)} y1={top} y2={bottom}/>}
      {active.map(k => {
        const v = s[k][index];
        return v == null ? null : <circle key={k} className={`${base.dot} ${lineStyle[k]}`} cx={g.x(index)}
          cy={g.y(v)} r={k === 'ref' ? 4 : k === 'H' ? 3 : 2}/>;
      })}
    </svg>
    <div className={base.time}>{time}<b>{pastEnd ? missing : (index / ticksPerHour).toFixed(2) + ' h'}</b></div>
    <dl className={base.readout}>{active.map(k => {
      const v = s[k][index];
      const project = k === 'ref' ? undefined : projects[projectId(s, k)];
      const label = k === 'ref' ? (zh ? '原文' : 'Paper') + (isRelative ? ' · VSS' : '') :
        isRelative ? k + (zh ? ' · 颗粒 COD' : ' · Particulate COD') : 'SIMPO · ' + k;
      return <React.Fragment key={k}>
        <dt><i className={`${base.sample} ${lineStyle[k]}`} aria-hidden="true"/>
          {project ? <PublicResultLink project={project} target={s.target} panel={panel} label={label}/> : label}
        </dt>
        <dd>{v == null ? <span title={missing} aria-label={missing}>—</span> : format(v, 5)}</dd>
      </React.Fragment>;
    })}</dl>
    <Metrics s={s} unit={unit} zh={zh}/>
  </section>;
}

export default function CurveComparison({figure}: {figure: string | number}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const slider = useId();
  const id = String(figure);
  const panels = figures[id];
  // Open at the nitrite half-time in Fig. 3 and at populated times in the other figures.
  const [index, select] = useState(id === '3' ? 371 : id === '4' ? 300 : 238);
  const [visible, setVisible] = useState({H: true, M: true});
  if (!panels?.length) return null;
  const active: Trace[] = ['ref', ...versions.filter(v => visible[v])];
  const end = Math.max(...panels.map(s => s.ref.length - 1));
  const clock = (index / ticksPerHour).toFixed(2) + ' h';
  const calculated = panels.some(s => s.scores && versions.some(v => reported(s, v) == null));
  const maintenance = zh ? '维持项' : 'maintenance';
  return <div className={base.comparison} role="group" data-figure={id}
    aria-label={zh ? `图 ${id} 模拟曲线对照` : `Figure ${id} simulation comparison`}>
    <div className={base.legend}>
      <span><i className={`${base.sample} ${base.reference}`} aria-hidden="true"/>
        {zh ? '作者模拟' : 'Published simulation'}</span>
      {versions.map(v => <label key={v}>
        <input type="checkbox" checked={visible[v]} onChange={e => setVisible({...visible, [v]: e.target.checked})}/>
        <i className={`${base.sample} ${lineStyle[v]}`} aria-hidden="true"/>
        {v} · {v === 'H' ? 'Haldane' : 'Monod'} {maintenance}
      </label>)}
    </div>
    <div className={`${base.controls} ${styles.clock}`}>
      <label htmlFor={slider}>{zh ? '时间游标' : 'Time cursor'}</label>
      <input id={slider} type="range" min="0" max={end} step="1" value={index} aria-valuetext={clock}
        onChange={e => select(Number(e.target.value))}/>
      <output htmlFor={slider}>{clock}</output>
    </div>
    <div className={`${base.panels} ${styles.plots}`} data-count={panels.length}>
      {panels.map(s => <Plot key={s.panel + s.target} s={s} index={index} select={select} zh={zh} active={active}/>)}
    </div>
    {calculated && <div className={styles.footnote}>{zh
      ? '* 此项 NSE 按原模拟线有读数的时刻自行计算。'
      : '* This NSE was calculated from available samples of the published simulation.'}</div>}
  </div>;
}
