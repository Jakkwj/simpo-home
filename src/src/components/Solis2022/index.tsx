import React, {useId, useMemo, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from '@site/src/components/NiYu2008/styles.module.css';
import caseStyles from '@site/src/components/Loaiza2007/styles.module.css';
import local from './styles.module.css';
import TargetLink from './TargetLink';
import {aerobic, charts, download, fitScores, format, grid, samples, tanks, title, values} from './data';
import type {Basis, Chart, Fit, Panel, Split} from './data';

const labels = {
  emissions: ['Aerobic tank emissions', '好氧池排放'],
  water: ['Water quality', '池内水质'],
  split: ['Influent split scenarios', '进水分流情景'],
  pathways: ['N₂O production pathways', 'N₂O 生成途径'],
};
const left = 34, right = 286, top = 12, bottom = 132;
const x = (t: number) => left + t / 72 * (right - left);
const hours = (t: number) => Number(t.toFixed(2)) + ' h';

const peak = (d: Chart) => Math.max(...d.a, ...d.s, ...d.fit.A, ...d.fit.B);

function geometry(d: Chart, sharedMax?: number) {
  const markers = samples(d);
  const high = sharedMax ?? Math.max(peak(d), ...markers.map(([, v]) => v));
  const scale = 10 ** Math.floor(Math.log10(high / 4));
  const interval = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * scale >= high / 4)! * scale;
  const ticks = Array.from({length: Math.ceil(high / interval) + 1}, (_, i) => interval * i);
  const y = (v: number) => bottom - v * (bottom - top) / ticks[ticks.length - 1];
  // Draw all curves on their common five-minute grid. The cursor and the
  // measured markers retain each tank's exact sampling times.
  const path = (series: number[]) => series.map((value, i) =>
    (i ? 'L' : 'M') + x(grid[i]).toFixed(2) + ',' + y(value).toFixed(2)).join('');
  return {markers, ticks, y, author: path(d.a), simpo: path(d.s), A: path(d.fit.A), B: path(d.fit.B)};
}

function Scores({d, fit, zh}: {d: Chart; fit: Fit; zh: boolean}) {
  const scores = useMemo(() => fitScores(d, fit), [d, fit]);
  const [paper, second, third] = d.scores;
  const suffix = d.unit === '%' ? '%' : '';
  return <div className={local.scores}>
    <span>SIMPO</span>
    <b className={styles.simpo}>{zh ? '校准前' : 'Original'}</b>
    <b className={local.calibrated}>{zh ? '校准 ' : 'Fit '}{fit}</b>
    <span>{zh ? '对作者 NSE' : 'Paper NSE'}</span>
    <strong>{format(paper)}</strong><strong>{format(scores.paper)}</strong>
    {'obs' in d ? <>
      <span>{zh ? '对实测 NSE' : 'Measured NSE'}</span>
      <strong>{format(second)}</strong><strong>{format(scores.measured)}</strong>
      {scores.training && <>
        <span>{zh ? '前 48 h' : 'First 48 h'}</span>
        {scores.training.map((n, i) => <strong key={i}>{format(n)}</strong>)}
        <span>{zh ? '后 24 h' : 'Last 24 h'}</span>
        {scores.holdout.map((n, i) => <strong key={i}>{format(n)}</strong>)}
      </>}
      <span className={local.note}>{zh ? '作者对实测 NSE' : 'Paper vs measured NSE'} {format(third)}</span>
    </> : <>
      <span>{zh ? '时间均值' : 'Time mean'}</span>
      <strong>{format(third)}{suffix}</strong><strong>{format(scores.mean)}{suffix}</strong>
      <span className={local.note}>{zh ? '作者均值' : 'Paper mean'} {format(second)}{suffix}</span>
    </>}
  </div>;
}

function Plot({d, time, select, show, paper, fit, zh, sharedMax}: {
  d: Chart; time: number; select: (t: number) => void; show: boolean; paper: boolean;
  fit: Fit; zh: boolean; sharedMax?: number;
}) {
  const g = useMemo(() => geometry(d, sharedMax), [d, sharedMax]);
  const fig = (zh ? '图 ' : 'Fig. ') + d.fig;
  const label = title(d, zh);
  const v = values(d, time);
  const before = zh ? '校准前' : 'Original';
  const delta = v[fit] - v.s;
  const change = Math.abs(delta) < 0.0005 ? '0.000' : (delta > 0 ? '+' : '') + format(delta);

  function point(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - box.left) / box.width * 300;
    if (show && g.markers.length) {
      const [sample] = g.markers.reduce((a, b) => Math.abs(x(a[0]) - px) < Math.abs(x(b[0]) - px) ? a : b);
      if (Math.abs(x(sample) - px) < 2.5) return select(sample);
    }
    const ratio = Math.max(0, Math.min(1, (px - left) / (right - left)));
    select(grid[Math.round(ratio * (grid.length - 1))]);
  }

  return <section className={styles.panel} aria-label={fig + ' · ' + label}>
    <div className={styles.panelTitle}>
      <span className={styles.panelId}>{fig}</span><strong>{label}</strong>
    </div>
    <div className={styles.units}>{d.unit}</div>
    <svg className={styles.plot} viewBox="0 0 300 158" role="img" aria-label={fig + ' · ' + label + ', ' + d.unit}
      onPointerDown={e => {e.currentTarget.setPointerCapture(e.pointerId); point(e);}}
      onPointerMove={e => {if (e.pointerType !== 'touch' || e.buttons) point(e);}}>
      {d.fig === '6' && <rect className={local.band} x={x(24)} y={top} width={x(36) - x(24)} height={bottom - top}/>}
      {g.ticks.map(tick => <g key={tick}>
        <line className={styles.gridline} x1={left} x2={right} y1={g.y(tick)} y2={g.y(tick)}/>
        <text x={left - 5} y={g.y(tick)} textAnchor="end" dy=".34em">{Number(tick.toPrecision(4))}</text>
      </g>)}
      {[0, 12, 24, 36, 48, 60, 72].map(t => <text key={t} x={x(t) + (t === 72 ? 11 : 0)} y={bottom + 16}
        textAnchor={t === 0 ? 'start' : t === 72 ? 'end' : 'middle'}>{t === 72 ? hours(t) : t}</text>)}
      {d.fig === '6' && <line className={local.boundary} x1={x(48)} x2={x(48)} y1={top} y2={bottom}/>}
      {paper && <path className={styles.line + ' ' + styles.reference} d={g.author}/>}
      <path className={styles.line + ' ' + local.calibrated} d={g[fit]}/>
      <path className={styles.line + ' ' + styles.simpo} d={g.simpo}/>
      <line className={styles.cursor} x1={x(time)} x2={x(time)} y1={top} y2={bottom}/>
      {show && g.markers.map(([t, value]) => <circle key={t} className={styles.dot + ' ' + styles.shared}
        cx={x(t)} cy={g.y(value)} r={t === time ? 4 : 2.6}/>)}
      {paper && <circle className={styles.dot + ' ' + styles.reference} cx={x(time)} cy={g.y(v.a)} r="3.3"/>}
      <circle className={styles.dot + ' ' + local.calibrated} cx={x(time)} cy={g.y(v[fit])} r="3.6"/>
      <circle className={styles.dot + ' ' + styles.simpo} cx={x(time)} cy={g.y(v.s)} r="2.5"/>
    </svg>
    <div className={styles.time}>{zh ? '时刻' : 'Time'}<b>{hours(time)}</b></div>
    <dl className={styles.readout}>
      {paper && <>
        <dt><i className={styles.sample + ' ' + styles.reference} aria-hidden="true"/>{zh ? '作者模拟' : 'Paper model'}</dt>
        <dd>{format(v.a)}</dd>
      </>}
      <dt><i className={styles.sample + ' ' + styles.simpo} aria-hidden="true"/>
        {'obs' in d
          ? <TargetLink tank={d.tank} indicator={d.indicator} label={before} panel={fig + ' · ' + label}/>
          : before}
      </dt>
      <dd>{format(v.s)}</dd>
      <dt><i className={styles.sample + ' ' + local.calibrated} aria-hidden="true"/>{zh ? '校准 ' : 'Fit '}{fit}</dt>
      <dd className={local.calibrated}>{format(v[fit])}</dd>
      <dt>{d.unit === '%' ? (zh ? '变化（百分点）' : 'Change (pp)') : (zh ? '变化量' : 'Change')}</dt>
      <dd>{change}</dd>
      {show && 'obs' in d && <>
        <dt><i className={caseStyles.observed} aria-hidden="true"/>{zh ? '实测' : 'Measured'} (n={d.obs.length})</dt>
        <dd>{format(v.observed)}</dd>
      </>}
    </dl>
    <Scores d={d} fit={fit} zh={zh}/>
  </section>;
}

// Figure 7 combines multiple tanks and sometimes two different projects.
// Only the individual source rates have corresponding SIMPO result pages.
function Sources({basis, zh}: {basis: Basis; zh: boolean}) {
  const sources = basis === 4 ? [...aerobic, 'AER4'] : aerobic;
  return <details className={local.sources}>
    <summary>{zh ? '查看各工况的单池排放速率' : 'Open tank emission rates for each flow split'}</summary>
    {(['q40', 'q50', 'q60'] as const).map(split => <div key={split}>
      <strong>{split.slice(1)}%</strong>
      {sources.map(tank => <TargetLink key={tank} tank={tank} indicator="N2O" split={split}
        label={tank} panel={split.slice(1) + '% · E_N2O'}/>)}
    </div>)}
  </details>;
}

export function Flowsheet({alt}: {alt: string}) {
  const url = useBaseUrl('/img/girona/flowsheet.png');
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  return <p className={caseStyles.flowsheet}>
    <img src={url} width={3712} height={1360} alt={alt} loading="eager"/>
    <a href={url} target="_blank" rel="noopener noreferrer"
      aria-label={zh ? '在新标签页打开流程图原图' : 'Open full-size flowsheet in a new tab'}/>
  </p>;
}

export default function Comparison({panel}: {panel: Panel}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const id = useId();
  const [tank, setTank] = useState('AER1');
  const [split, setSplit] = useState<Split>('total');
  const [basis, setBasis] = useState<Basis>(4);
  const [show, setShow] = useState(true);
  const [paper, setPaper] = useState(true);
  const [fit, setFit] = useState<Fit>('B');
  const plots = useMemo(() => charts(panel, tank, split, basis), [panel, tank, split, basis]);
  // A small difference between the two flow splits should be visible on the same scale.
  const sharedMax = useMemo(() => panel === 'split'
    ? Math.max(...plots.map(peak)) : undefined, [panel, plots]);
  const times = useMemo(() => Array.from(new Set([...grid, ...plots.flatMap(d =>
    samples(d).map(([t]) => t))])).sort((a, b) => a - b), [plots]);
  const [time, select] = useState(() => panel === 'emissions'
    ? samples(plots[0]).find(([t]) => t >= 24)![0] : 24);
  const measured = panel === 'emissions' || panel === 'water';
  const file = panel === 'split' ? split + '-' + basis + 'tanks' : panel === 'emissions' ? panel : panel + '-' + tank;
  return <div className={styles.comparison} role="group" aria-label={labels[panel][zh ? 1 : 0]} data-panel={panel}>
    <div className={styles.legend}>
      {(panel === 'water' || panel === 'pathways') && <label>{zh ? '池体' : 'Tank'}
        <select className={local.choice} value={tank} onChange={e => setTank(e.target.value)}>
          {(panel === 'water' ? tanks : aerobic).map(name => <option key={name}>{name}</option>)}
        </select>
      </label>}
      {panel === 'split' && <>
        <label>{zh ? '分流工况' : 'Scenario'}
          <select className={local.choice} value={split} onChange={e => setSplit(e.target.value as Split)}>
            <option value="single">{zh ? '单线排放' : 'Single train'}</option>
            <option value="total">{zh ? '双线合计' : 'Two-train total'}</option>
            <option value="factor">{zh ? '双线排放因子' : 'Emission factor'}</option>
          </select>
        </label>
        <label>{zh ? 'SIMPO 汇总范围' : 'SIMPO tanks'}
          <select className={local.choice} value={basis} onChange={e => setBasis(Number(e.target.value) as Basis)}>
            <option value="3">AER1–3</option><option value="4">AER1–4</option>
          </select>
        </label>
      </>}
      <span><i className={styles.sample + ' ' + styles.simpo} aria-hidden="true"/>{zh ? 'SIMPO 校准前' : 'Original SIMPO'}</span>
      <div className={local.switcher} role="group" aria-label={zh ? '校准方案' : 'Calibration'}>
        <i className={styles.sample + ' ' + local.calibrated} aria-hidden="true"/>
        {zh ? '校准' : 'Fit'}
        {(['A', 'B'] as const).map(key => <button type="button" key={key} aria-pressed={fit === key}
          onClick={() => setFit(key)}>{key}</button>)}
      </div>
      <label><input type="checkbox" checked={paper} onChange={e => setPaper(e.target.checked)}/>
        <i className={styles.sample + ' ' + styles.reference} aria-hidden="true"/>{zh ? '作者模拟' : 'Paper model'}</label>
      {measured && <label><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)}/>
        <i className={caseStyles.observed} aria-hidden="true"/>{zh ? '论文实测点' : 'Paper measurements'}</label>}
      {panel === 'emissions' && <>
        <span><i className={local.band} aria-hidden="true"/>24–36 h</span>
        <span><i className={local.boundary} aria-hidden="true"/>{zh ? '48 h 后检验' : 'Test after 48 h'}</span>
      </>}
    </div>
    <div className={styles.panels} data-count={plots.length}>
      {plots.map(d => <Plot key={d.tank + d.indicator} d={d} time={time} select={select}
        show={show} paper={paper} fit={fit} zh={zh} sharedMax={sharedMax}/>)}
    </div>
    <div className={styles.controls}>
      <label htmlFor={id}>{zh ? '时间游标' : 'Time cursor'}</label>
      <input id={id} type="range" min={0} max={times.length - 1} step="1" value={times.indexOf(time)}
        aria-valuetext={hours(time)} onChange={e => select(times[Number(e.target.value)])}/>
      <output htmlFor={id}>{hours(time)}</output>
    </div>
    {panel === 'split' && <Sources basis={basis} zh={zh}/>}
    <div className={local.footer}>
      {measured && <span>{zh ? '未采样的时刻用「—」表示。' : 'A dash means no sample at this time.'}</span>}
      {panel === 'pathways' && <span>{zh ? '生成途径占比由反应速率计算。' : 'Production shares are derived from reaction rates.'}</span>}
      <button type="button" className={caseStyles.download} onClick={() => download(file, plots)}>
        ↓ {zh ? '下载本组数据' : 'Download chart data'} (CSV)
      </button>
    </div>
  </div>;
}
