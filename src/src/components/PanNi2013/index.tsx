import React, {useId, useMemo, useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import CurveMetrics from '@site/src/components/CurveMetrics';
import metrics from '@site/src/components/CurveMetrics/styles.module.css';
import weightedNse from '@site/src/data/panNi2013WeightedNse.json';
import PublicResultLink from '@site/src/components/PublicResultLink';
import base from '@site/src/components/NiYu2008/styles.module.css';
import cases from '@site/src/data/panNi2013.json';
import styles from './styles.module.css';

type Curve = {
  reference: number[][];
  simulation: number[][];
  nse: number;
};
type Panel = {
  x0: number;
  curves: Record<string, Curve>;
  projectUrl?: string;
  projectId?: number;
  dataSetUrl?: string;
  dataSetId?: number;
};

const panels: Record<string, Panel> = cases;
const doses = [['1', ''], ['S2', '1.1'], ['S3', '6.3'], ['S4', '3.9'], ['S5', '0.7']];
const compounds: Record<string, string> = {S_NO3: 'NO₃⁻', S_NO2: 'NO₂⁻', S_N2O: 'N₂O'};
const additions: Record<string, string> = {
  a: 'NO₃⁻', b: 'NO₂⁻', c: 'N₂O', d: 'NO₃⁻ + NO₂⁻', e: 'NO₃⁻ + N₂O',
  f: 'NO₂⁻ + N₂O', g: 'NO₃⁻ + NO₂⁻ + N₂O',
};

function minimum(panel: Panel) {
  return Object.keys(panel.curves)
    .filter(key => Number.isFinite(panel.curves[key].nse))
    .sort((a, b) => panel.curves[a].nse! - panel.curves[b].nse!)[0];
}

function band(nse: number | null) {
  if (nse == null) return 'missing';
  return nse >= .9 ? 'high' : nse >= 0 ? 'middle' : 'negative';
}

const score = (nse: number | null) => nse == null ? '—' : nse.toFixed(5);
const format = (value: number, digits = 5) => String(Number(value.toFixed(digits)));

// The text, heatmap and plots all refer to the same project and target.
export function Nse({panel, target}: {panel: string; target?: string}) {
  const p = panels[panel];
  if (!p) return <>—</>;
  const key = target ?? minimum(p);
  const value = p.curves[key]?.nse;
  if (value == null) return <>—</>;
  return <span className={metrics.reportedNse}>
    {p.projectUrl
      ? <PublicResultLink project={p.projectUrl} target={key} panel={panel + ' · ' + compounds[key] + ' NSE'} label={score(value)}/>
      : score(value)}
  </span>;
}

// The public report has a project-wide score as well as one per target.
const weighted: Record<string, number> = weightedNse;
const figureAnchor = (row: string) => '#fig' + row.toLowerCase();

function curveMetrics(curve: Curve) {
  // Extra SIM output times have no reference value. Compare only exact pairs.
  const simulation = new Map(curve.simulation.map(([time, value]) => [time, value] as const));
  const values = curve.reference.map(([, y]) => y);
  const sse = curve.reference.reduce((sum, [t, y]) => sum + (simulation.get(t)! - y) ** 2, 0);
  const rmse = Math.sqrt(sse / values.length);
  const range = Math.max(...values) - Math.min(...values);
  return {rmse, fraction: rmse / range};
}

const results = Object.entries(panels).map(([id, panel]) => {
  const curves = Object.entries(panel.curves).map(([target, curve]) => ({
    id, target, ...curveMetrics(curve),
  }));
  return curves.sort((a, b) => b.fraction - a.fraction)[0];
});

export function SummaryTable() {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const [figure, setFigure] = useState('');
  const group = zh ? '图 ' : 'Fig. ';
  const byFigure = (row: string) => results.filter(r => r.id.slice(0, -1) === row);
  const rows = figure ? byFigure(figure)
    : doses.map(([row]) => byFigure(row).sort((a, b) => b.fraction - a.fraction)[0]);
  return <>
    <label className={styles.filter}>
      {zh ? '比较范围' : 'Show'}
      <select value={figure} onChange={e => setFigure(e.target.value)}>
        <option value="">{zh ? '每幅图中相对误差最大的工况' : 'Largest RMSE / range per figure'}</option>
        {doses.map(([row]) => <option key={row} value={row}>{group}{row} · a–g</option>)}
      </select>
    </label>
    <table aria-label={zh ? '各工况的全程误差与 NSE' : 'Full-run errors and NSE by test'}>
      <thead><tr>
        <th scope="col">{zh ? '工况' : 'Test'}</th>
        <th scope="col">{zh ? '加权 NSE' : 'Weighted NSE'}</th>
        <th scope="col">{zh ? '指标' : 'Target'}</th>
        <th scope="col">{zh ? '全程 RMSE' : 'Full-run RMSE'}</th>
        <th scope="col">{zh ? 'RMSE / 极差' : 'RMSE / range'}</th>
        <th scope="col">{zh ? '单项 NSE' : 'Target NSE'}</th>
      </tr></thead>
      <tbody>{rows.map(({id, target, rmse, fraction}) => <tr key={id}>
        <th scope="row"><a href={figureAnchor(id.slice(0, -1))}>{group}{id}</a></th>
        <td>{score(weighted[id])}</td>
        <td>{compounds[target]}</td>
        <td>{rmse.toFixed(5)} mmol/L</td>
        <td>{(100 * fraction).toFixed(2)}%</td>
        <td><Nse panel={id} target={target}/></td>
      </tr>)}</tbody>
    </table>
  </>;
}

export function ProjectTable() {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const group = zh ? '图 ' : 'Fig. ';
  return <table className={styles.projects} aria-label={zh ? '公开项目与参考数据集' : 'Public Projects and reference DataSets'}>
    <thead><tr>
      <th scope="col">{zh ? '原图' : 'Figure'}</th>
      <th scope="col">{zh ? '公开项目' : 'Public Projects'}</th>
      <th scope="col">{zh ? '参考数据集' : 'Reference DataSets'}</th>
    </tr></thead>
    <tbody>{doses.map(([row]) => <tr key={row}>
      <th scope="row"><a href={figureAnchor(row)}>{group}{row}</a></th>
      {['project', 'dataSet'].map(kind => <td key={kind}><div>
        {Object.keys(additions).map(col => {
          const id = row + col;
          const panel = panels[id];
          const project = kind === 'project';
          const label = project ? (zh ? '项目' : 'Project') : (zh ? '数据集' : 'DataSet');
          const number = project ? panel.projectId : panel.dataSetId;
          return <a key={id} href={project ? panel.projectUrl : panel.dataSetUrl}
            aria-label={group + id + ' · ' + label + ' #' + number}>
            {id} · #{number}
          </a>;
        })}
      </div></td>)}
    </tr>)}</tbody>
  </table>;
}

function Matrix({zh, selected, select}: {zh: boolean; selected: string; select: (k: string) => void}) {
  const caption = zh ? '每格显示该工况各曲线中最低的 NSE' : 'Lowest curve NSE in each test';
  const group = zh ? '图 ' : 'Fig. ';
  return <div className={styles.matrix}>
    <div className={styles.caption}>
      <strong>{caption}</strong>
      <span>
        <span className={styles.hint}>{zh ? '左右滑动查看各列，' : 'Scroll sideways. '}</span>
        {zh ? '点击色块查看各条曲线' : 'Select a cell to explore its curves'}
      </span>
    </div>
    <div className={styles.scroll}>
      <table className={styles.heatmap} aria-label={caption}>
        <thead><tr>
          <th scope="col">{zh ? '甲醇' : 'Methanol'}</th>
          {Object.entries(additions).map(([key, oxides]) =>
            <th key={key} scope="col">
              <b>{key}</b>
              {key === 'g' ? (zh ? '三者' : 'All three') : oxides}
            </th>)}
        </tr></thead>
        <tbody>{doses.map(([row, load]) => <tr key={row}>
          <th scope="row">{group}{row}<span>{load || (zh ? '脉冲' : 'Pulse')}</span></th>
          {Object.keys(additions).map(column => {
            const id = row + column;
            const panel = panels[id];
            if (!panel) return <td key={id}>—</td>;
            const target = minimum(panel);
            const nse = panel.curves[target]?.nse ?? null;
            const lowest = Object.keys(panel.curves).length > 1 && target
              ? (zh ? '最低项 ' : 'Lowest ') + compounds[target] : '';
            const title = [group + id, additions[column], lowest, 'NSE ' + score(nse)].filter(Boolean).join(' · ');
            return <td key={id}>
              <button type="button" className={styles.cell} data-band={band(nse)}
                aria-label={title} title={title} aria-pressed={id === selected} onClick={() => select(id)}>
                {score(nse)}
              </button>
            </td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    <div className={styles.key}>
      <span><i data-band="high"/>NSE ≥ 0.90</span>
      <span><i data-band="middle"/>0 ≤ NSE &lt; 0.90</span>
      <span><i data-band="negative"/>NSE &lt; 0</span>
    </div>
    <div className={styles.note}>
      {zh ? '首行脉冲投加 6.25 mmol/L 甲醇，其他行标注连续负荷，单位为 mmol/(gVSS·h)。颜色仅用于分档。NSE 为负时，直接用原模拟线的均值预测，平方误差更小。'
        : 'The first row uses a 6.25 mmol/L methanol pulse. The others show continuous loads in mmol/(gVSS·h). Colors group the scores for display. A negative NSE means the mean of the published curve would give a smaller squared error.'}
    </div>
  </div>;
}

const width = 306, height = 164, left = 43, right = 291, top = 11, bottom = 137;
function geometry(curve: Curve, end: number) {
  const values = [...curve.reference, ...curve.simulation].map(p => p[1]);
  const low = Math.min(...values), high = Math.max(...values);
  const rough = (high - low || Math.max(1, high)) / 4;
  const baseStep = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find(n => n * baseStep >= rough)! * baseStep;
  const first = Math.floor(low / step);
  const last = Math.max(first + 1, Math.ceil(high / step));
  const ticks = Array.from({length: last - first + 1}, (_, i) => (first + i) * step);
  const x = (t: number) => left + t / end * (right - left);
  const y = (value: number) => bottom - (value / step - first) / (last - first) * (bottom - top);
  const path = curve.simulation.map(([t, v], i) =>
    (i ? 'L' : 'M') + x(t).toFixed(2) + ',' + y(v).toFixed(2)).join('');
  return {x, y, path, ticks};
}

function nearest(points: number[][], t: number) {
  let lo = 0, hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (points[mid][0] < t) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 && t - points[lo - 1][0] <= points[lo][0] - t ? points[lo - 1] : points[lo];
}

type PlotProps = {
  zh: boolean;
  id: string;
  target: string;
  time: number;
  end: number;
  select: (time: number) => void;
};
function Plot({zh, id, target, time, end, select}: PlotProps) {
  const panel = panels[id], curve = panel.curves[target];
  const g = useMemo(() => geometry(curve, end), [curve, end]);
  const {rmse} = useMemo(() => curveMetrics(curve), [curve]);
  const title = id + ' · ' + compounds[target];
  // Dot and dash patterns give different sampling times for each species.
  // Inspect an actual published reading and the SIMPO result at that same time.
  const [t, ref] = nearest(curve.reference, time);
  const [ts, value] = nearest(curve.simulation, t);
  const paired = Math.abs(t - ts) < 1e-6;
  function point(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width * width;
    select(end * Math.max(0, Math.min(1, (px - left) / (right - left))));
  }
  return <section className={base.panel} aria-label={title}>
    <div className={base.panelTitle}><span className={base.panelId}>{id}</span><strong>{compounds[target]}</strong></div>
    <div className={base.units}>mmol/L</div>
    <svg className={base.plot} viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={title + (zh ? ' 浓度随时间变化，分钟' : ' concentration over time in minutes')}
      onPointerDown={point} onPointerMove={e => {if (e.pointerType !== 'touch' || e.buttons) point(e);}}>
      {g.ticks.map(v => <g key={v}>
        <line className={base.gridline} x1={left} x2={right} y1={g.y(v)} y2={g.y(v)}/>
        <text x={left - 6} y={g.y(v)} textAnchor="end" dy=".34em">{format(v)}</text>
      </g>)}
      {[0, .5, 1].map(p => <text key={p} x={g.x(p * end)} y={bottom + 17}
        textAnchor={p === 0 ? 'start' : p === 1 ? 'end' : 'middle'}>
        {format(p * end, 2)}{p === 1 && ' min'}
      </text>)}
      <path className={`${base.line} ${base.simpo}`} d={g.path}/>
      {curve.reference.map(([minute, v]) =>
        <circle key={minute} className={styles.dot} cx={g.x(minute)} cy={g.y(v)} r={2.1}/>)}
      <line className={base.cursor} x1={g.x(t)} x2={g.x(t)} y1={top} y2={bottom}/>
      <circle className={styles.dot} cx={g.x(t)} cy={g.y(ref)} r={4.2}/>
      {paired && <circle className={styles.marker} cx={g.x(t)} cy={g.y(value)} r={2.8}/>}
    </svg>
    <div className={base.time}>{zh ? '读数时刻' : 'Sample time'}<b>{format(t, 4)} min</b></div>
    <dl className={base.readout}>
      <dt><i className={styles.ring}/>{zh ? '原模拟线' : 'Paper'}</dt>
      <dd>{ref.toFixed(5)}</dd>
      <dt><i className={`${base.sample} ${base.simpo}`}/>
        {panel.projectUrl
          ? <PublicResultLink project={panel.projectUrl} target={target} panel={title} label="SIMPO"/>
          : 'SIMPO'}
      </dt>
      <dd>{paired ? value.toFixed(5) : '—'}</dd>
    </dl>
    <CurveMetrics unit="mmol/L" rmse={rmse.toFixed(5)} nse={curve.nse}/>
  </section>;
}

function Comparison({id, zh, overview}: {id: string; zh: boolean; overview: boolean}) {
  const slider = useId();
  const panel = panels[id];
  const keys = Object.keys(compounds).filter(key => panel.curves[key]?.reference.length && panel.curves[key].simulation.length);
  const end = Math.max(...keys.map(key => {
    const p = panel.curves[key].simulation;
    return p[p.length - 1][0];
  }));
  const [time, select] = useState(overview ? end / 2 : end);
  if (!keys.length) return null;
  const label = (zh ? '图 ' : 'Fig. ') + id;
  return <>
    {overview && <div className={styles.heading}>
      <strong>{label} · {additions[id.slice(-1)]}</strong>
      <span>X₀ = {format(panel.x0, 6)} gVSS/L</span>
      <div className={styles.links}>
        {panel.projectUrl && <a target="_blank" rel="noopener noreferrer" href={panel.projectUrl}>
          {zh ? '项目' : 'Project'}{panel.projectId && ' #' + panel.projectId} ↗
        </a>}
        {panel.dataSetUrl && <a target="_blank" rel="noopener noreferrer" href={panel.dataSetUrl}>
          {zh ? '数据集' : 'DataSet'}{panel.dataSetId && ' #' + panel.dataSetId} ↗
        </a>}
      </div>
    </div>}
    <div className={base.legend}>
      <span><i className={styles.ring}/>{zh ? '作者模拟线读数' : 'Published simulation readings'}</span>
      <span><i className={`${base.sample} ${base.simpo}`}/>SIMPO</span>
    </div>
    <div className={`${base.panels} ${styles.plots}`} data-count={keys.length}>
      {keys.map(target => <Plot key={target} {...{zh, id, target, time, select, end}}/>)}
    </div>
    <div className={base.controls}>
      <label htmlFor={slider}>{zh ? '时间游标' : 'Time cursor'}</label>
      <input id={slider} type="range" min={0} max={end} step={end / 1000} value={time}
        aria-valuetext={format(time, 2) + ' min'} onChange={e => select(Number(e.target.value))}/>
      <output htmlFor={slider}>{time.toFixed(2)} min</output>
    </div>
  </>;
}

export default function CurveComparison({panel, initialPanel = 'S3e'}: {panel?: string; initialPanel?: string}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const [selected, select] = useState(initialPanel);
  const id = panel ?? selected;
  if (!panels[id]) return null;
  return <div className={base.comparison} role="group"
    aria-label={panel ? (zh ? '图 ' + id + ' 模拟曲线对照' : 'Figure ' + id + ' simulation comparison')
      : (zh ? '35 个工况的 NSE 与模拟曲线' : 'NSE and simulation curves for 35 tests')}>
    {!panel && <Matrix zh={zh} selected={selected} select={select}/>}
    <Comparison key={id} id={id} zh={zh} overview={!panel}/>
  </div>;
}
