import React, {useId, useMemo, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from '@site/src/components/NiYu2008/styles.module.css';
import caseStyles from '@site/src/components/Loaiza2007/styles.module.css';
import local from './styles.module.css';
import TargetLink from './TargetLink';

type Panel = 'hydraulic' | 'effluent' | 'field' | 'influent';
type Chart = {
  id: string;
  fig: string;
  unit: string;
  series: Record<string, number[][]>;
  metrics: Record<string, number>;
};

const traces: Record<Panel, Chart[]> = require('@site/src/data/petersen2002.json');
const labels: Record<string, [string, string]> = {
  hydraulic: ['Lithium tracer', '锂示踪'],
  effluent: ['ASM1 effluent curves', 'ASM1 出水曲线'],
  field: ['Effluent samples', '出水实测对照'],
  influent: ['Operating conditions', '运行条件与进水'],
  li: ['Lithium tracer', '锂示踪'],
  tail: ['Return flow, 5–10 h', '回流段放大 · 5–10 h'],
  nh4: ['Ammonia N', '氨氮'],
  ss: ['Readily biodegradable Sₛ', '易降解底物 Sₛ'],
  nox: ['Oxidized N (NOₓ–N)', '氧化态氮 NOₓ–N'],
  cod: ['Total COD', '总 COD'],
  scod: ['Soluble COD', '溶解 COD'],
  tn: ['Total nitrogen', '总氮'],
  flow: ['Flow rates', '进水、底流与排泥'],
  organic: ['Influent COD', '进水有机物'],
  nitrogen: ['Influent nitrogen', '进水氮'],
  solids: ['Influent suspended solids', '进水悬浮物'],
  qin: ['Influent', '进水'],
  underflow: ['Settler underflow', '二沉池底流'],
  waste: ['Waste sludge', '排泥'],
  shortCod: ['Short-term biodegradable COD', '短期可降解 COD'],
  tkn: ['TKN', '凯氏氮 TKN'],
  tss: ['TSS', '悬浮物 TSS'],
  author: ['WEST++', 'WEST++'],
  simpo: ['SIMPO', 'SIMPO'],
  noBuffer: ['Buffer bypass', '绕过缓冲池'],
  noRecycle: ['No recycle', '无回流'],
  observed: ['Measured', '实测'],
  inferred: ['Inferred', '推算'],
};
const lineStyles: Record<string, string> = {
  author: styles.reference, simpo: styles.simpo, noBuffer: local.bypass, noRecycle: local.open,
  qin: styles.reference, underflow: styles.simpo, waste: styles.shared,
  cod: styles.reference, scod: styles.simpo, shortCod: styles.shared,
  tkn: styles.reference, nh4: styles.simpo, tss: styles.reference,
};
const width = 300, right = 286, top = 12, bottom = 132;
const hours = (v: number) => Number(v.toFixed(2)) + ' h';
const sampleKey = (s: Chart) => s.id === 'ss' ? 'inferred' : 'observed';
const format = (n: number) => n.toFixed(3).replace('-', '−');

// All model lines within a panel use the same grid, including the original sample times.
// The Li grid includes irregular readings in addition to each whole minute.
const grid = (s: Chart) => s.series.simpo ?? Object.values(s.series)[0];
function nearest(points: number[][], time: number) {
  return points.reduce((best, [t], i) => Math.abs(t - time) < Math.abs(points[best][0] - time) ? i : best, 0);
}

function geometry(s: Chart, tail: boolean, step: boolean) {
  const li = s.id === 'li';
  const left = s.id === 'flow' ? 49 : 36;
  const start = tail ? 5 : 0;
  const end = tail ? 10 : li ? 12 : 144;
  const within = (t: number) => t >= start && t <= end;
  const markers = (s.series.observed ?? []).filter(([t]) => within(t));
  const pointsByTime = new Map(markers.map(([t, v]) => [t, v]));
  const keys = Object.keys(s.series).filter(k => k !== 'observed');
  const high = Math.max(...Object.values(s.series).flatMap(values =>
    values.filter(([t]) => within(t)).map(([, v]) => v)));
  const scale = 10 ** Math.floor(Math.log10(high / 4));
  const interval = li ? (tail ? .05 : .25) : [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(n => n * scale >= high / 4)! * scale;
  const ticks = Array.from({length: Math.ceil(high / interval) + 1}, (_, i) => interval * i);
  const x = (t: number) => left + (t - start) * (right - left) / (end - start);
  const y = (v: number) => bottom - v * (bottom - top) / ticks[ticks.length - 1];
  const paths = keys.map(key => {
    const d = s.series[key].filter(([t]) => within(t)).map(([t, v], i) => {
      const tx = x(t).toFixed(2), ty = y(v).toFixed(2);
      if (step && i) return 'H' + tx + 'V' + ty;
      return (i ? 'L' : 'M') + tx + ',' + ty;
    }).join('');
    return {key, d};
  });
  const times = tail ? [5, 6, 7, 8, 9, 10] : li ? [0, 2, 4, 6, 8, 10, 12] : [0, 24, 48, 72, 96, 120, 144];
  return {left, start, end, x, y, within, times, ticks, markers, pointsByTime, paths};
}

function Scores({s, tail, zh}: {s: Chart; tail: boolean; zh: boolean}) {
  const scores = s.metrics;
  const sample = labels[sampleKey(s)][zh ? 1 : 0];
  const vs = zh ? ' 对 ' : ' vs ';
  const fields: [string, number][] = [
    ['SIMPO' + vs + 'WEST++', scores.vsAuthor],
    ['SIMPO' + vs + sample, tail ? scores.tailVsObserved : scores.vsObserved],
    ['WEST++' + vs + sample, tail ? scores.tailAuthorVsObserved : scores.authorVsObserved],
  ];
  return <div className={caseStyles.scores}>
    {fields.filter(([, score]) => Number.isFinite(score)).map(([text, score]) =>
      <React.Fragment key={text}>
        <span>{text}</span><strong>NSE {format(score)}</strong>
      </React.Fragment>)}
  </div>;
}

function Plot({s, tail, step, index, select, showSamples, controls, zh}: {
  s: Chart; tail: boolean; step: boolean; index: number; select: (index: number) => void;
  showSamples: boolean; controls: boolean; zh: boolean;
}) {
  const g = useMemo(() => geometry(s, tail, step), [s, tail, step]);
  const li = s.id === 'li';
  const label = (k: string) => labels[k][zh ? 1 : 0];
  const fig = (zh ? '图 ' : 'Fig. ') + s.fig;
  const title = label(tail ? 'tail' : s.id);
  const unit = li ? (zh ? '锂浓度 / 各自峰值' : 'Li concentration / own peak') : s.unit;
  const lines = g.paths.filter(({key}) => controls || !['noBuffer', 'noRecycle'].includes(key));
  // Draw the dashed SIMPO series last so the author curve is visible in its gaps.
  const paths = step ? lines : [...lines].reverse();
  const t = grid(s)[index][0], inRange = g.within(t);
  const value = (v?: number) => {
    if (!inRange || v == null) return '—';
    if (li) return (v * 100).toFixed(2) + '%';
    return v.toFixed(s.id === 'flow' && v >= 1 ? 0 : 2);
  };

  function point(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = width * (e.clientX - box.left) / box.width;
    const ratio = Math.max(0, Math.min(1, (px - g.left) / (right - g.left)));
    let time = g.start + ratio * (g.end - g.start);
    if (showSamples && g.markers.length) {
      const sample = g.markers[nearest(g.markers, time)][0];
      if (Math.abs(g.x(sample) - px) < 2.5) time = sample;
    }
    // Read step inputs at their left boundary, never in the following interval.
    select(step ? Math.floor(time / 2) : nearest(grid(s), time));
  }
  return <section className={styles.panel} aria-label={fig + ' · ' + title}>
    <div className={styles.panelTitle}>
      <span className={styles.panelId}>{fig}</span><strong>{title}</strong>
    </div>
    <div className={styles.units}>{unit}</div>
    <svg className={styles.plot} viewBox="0 0 300 158" role="img" aria-label={fig + ' · ' + title + ', ' + unit}
      onPointerDown={e => {e.currentTarget.setPointerCapture(e.pointerId); point(e);}}
      onPointerMove={e => {if (e.pointerType !== 'touch' || e.buttons) point(e);}}>
      {g.ticks.map(v => <g key={v}>
        <line className={styles.gridline} x1={g.left} x2={right} y1={g.y(v)} y2={g.y(v)}/>
        <text x={g.left - 6} y={g.y(v)} textAnchor="end" dy=".34em">
          {li ? Math.round(v * 100) + '%' : v}
        </text>
      </g>)}
      {g.times.map(v => <text key={v} x={g.x(v) + (v === g.end ? 11 : 0)} y={bottom + 16}
        textAnchor={v === g.start ? 'start' : v === g.end ? 'end' : 'middle'}>
        {v === g.end ? hours(v) : v}
      </text>)}
      {paths.map(({key, d}) => <path key={key} d={d} className={styles.line + ' ' + lineStyles[key]}/>)}
      {inRange && <line className={styles.cursor} x1={g.x(t)} x2={g.x(t)} y1={top} y2={bottom}/>}
      {showSamples && g.markers.map(([time, v]) => <circle key={time}
        className={styles.dot + ' ' + styles.shared} cx={g.x(time)} cy={g.y(v)} r={t === time ? 4 : 2.6}/>)}
      {inRange && paths.map(({key}, i) => <circle key={key} cx={g.x(t)} cy={g.y(s.series[key][index][1])}
        r={i === 0 ? 3.3 : 2.5} className={styles.dot + ' ' + lineStyles[key]}/>)}
    </svg>
    <div className={styles.time}>
      {step && t < g.end ? (zh ? '时段起点' : 'Interval start') : (zh ? '时刻' : 'Time')}
      <b>{!inRange ? (zh ? '游标在放大区间外' : 'Outside 5–10 h') : hours(t)}</b>
    </div>
    <dl className={styles.readout}>
      {lines.map(({key}) => <React.Fragment key={key}>
        <dt><i className={styles.sample + ' ' + lineStyles[key]} aria-hidden="true"/>
          {key === 'simpo'
            ? <TargetLink id={s.id} label="SIMPO" panel={fig + ' · ' + title}/>
            : label(key)}
        </dt>
        <dd>{value(s.series[key][index][1])}</dd>
      </React.Fragment>)}
      {showSamples && !step && <>
        <dt><i className={caseStyles.observed} aria-hidden="true"/>{label(sampleKey(s))} (n={g.markers.length})</dt>
        <dd>{value(g.pointsByTime.get(t))}</dd>
      </>}
    </dl>
    {!step && <Scores s={s} tail={tail} zh={zh}/>}
  </section>;
}

// Export the exact figure data in the browser. A blank sample cell is never a zero.
function download(panel: Panel, charts: Chart[]) {
  const rows: string[] = [];
  if (panel === 'influent') {
    const columns = charts.flatMap(s => Object.entries(s.series).map(([key, data]) =>
      ({name: 'fig' + s.fig + '_' + key + ' [' + s.unit + ']', data})));
    rows.push(['time_h', ...columns.map(c => c.name)].join(','));
    grid(charts[0]).forEach(([t], i) => rows.push([t, ...columns.map(c => c.data[i][1])].join(',')));
  } else {
    const keys = Object.keys(charts[0].series).filter(k => k !== 'observed');
    rows.push(['figure', 'indicator', 'unit', 'time_h', ...keys, 'paper_marker', 'marker_type'].join(','));
    charts.forEach(s => {
      const points = new Map(s.series.observed.map(([t, v]) => [t, v]));
      const indicator = s.id === 'li' ? 'Li_over_peak' : s.id === 'ss' ? 'S_S' : s.id;
      grid(s).forEach(([t], i) => rows.push([s.fig, indicator, s.unit, t,
        ...keys.map(k => s.series[k][i][1]), points.get(t), points.has(t) ? sampleKey(s) : ''].join(',')));
    });
  }
  const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.join('\r\n')], {type: 'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Zele-2002-' + panel + '.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Flowsheet({tracer = false, alt}: {tracer?: boolean; alt: string}) {
  const url = useBaseUrl(tracer ? '/img/zele/tracer.png' : '/img/zele/flowsheet.png');
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  return <p className={caseStyles.flowsheet}>
    <img src={url} width={3144} height={1424} alt={alt} loading={tracer ? 'lazy' : 'eager'} />
    <a href={url} target="_blank" rel="noopener noreferrer"
      aria-label={zh ? '在新标签页打开流程图原图' : 'Open full-size flowsheet in a new tab'} />
  </p>;
}

export default function Comparison({panel}: {panel: Panel}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const id = useId();
  const charts = traces[panel];
  const step = panel === 'influent', li = panel === 'hydraulic';
  const points = grid(charts[0]);
  const [index, select] = useState(() => nearest(points, li ? 7.0836 : 28));
  const [showSamples, setSamples] = useState(true);
  const [controls, setControls] = useState(true);
  const time = hours(points[index][0]);
  const plots = li ? [charts[0], charts[0]] : charts;
  const title = labels[panel][zh ? 1 : 0];

  return <div className={styles.comparison} role="group" aria-label={title} data-panel={panel}>
    <div className={styles.legend}>
      {step ? <span>{zh ? '每两小时更新，时段内保持不变' : 'Constant within each two-hour interval'}</span> : <>
        {panel !== 'field' && <span><i className={styles.sample + ' ' + styles.reference} aria-hidden="true"/>WEST++</span>}
        <span><i className={styles.sample + ' ' + styles.simpo} aria-hidden="true"/>SIMPO</span>
        <label><input type="checkbox" checked={showSamples} onChange={e => setSamples(e.target.checked)}/>
          <i className={caseStyles.observed} aria-hidden="true"/>{zh ? '原图数据点' : 'Paper data points'}</label>
        {li && <label><input type="checkbox" checked={controls} onChange={e => setControls(e.target.checked)}/>
          {zh ? '无回流与绕过缓冲池' : 'No recycle and buffer bypass'}</label>}
      </>}
    </div>
    <div className={styles.panels} data-count={plots.length === 3 ? 3 : 2}>
      {plots.map((s, i) => <Plot key={i} s={s} tail={li && i === 1} step={step} index={index}
        select={select} showSamples={showSamples} controls={controls} zh={zh}/>)}
    </div>
    <div className={styles.controls}>
      <label htmlFor={id}>{zh ? '时间游标' : 'Time cursor'}</label>
      <input id={id} type="range" min={0} max={points.length - 1} step="1" value={index}
        aria-valuetext={time} onChange={e => select(Number(e.target.value))}/>
      <output htmlFor={id}>{time}</output>
    </div>
    <div className={local.footer}>
      {!step && <span>{zh ? '未采样的时刻用「—」表示。' : 'A dash means no sample at this time.'}</span>}
      <button type="button" className={caseStyles.download} onClick={() => download(panel, charts)}>
        ↓ {zh ? '下载本组数据' : 'Download chart data'} (CSV)
      </button>
    </div>
  </div>;
}
