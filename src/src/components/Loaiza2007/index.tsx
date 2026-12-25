import React, {useId, useState} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import PublicResultLink from '@site/src/components/PublicResultLink';
import styles from '@site/src/components/NiYu2008/styles.module.css';
import traces from '@site/src/data/loaiza2007.json';
import projects from '@site/src/data/loaiza2007ProjectLinks.json';
import local from './styles.module.css';

type Key = keyof typeof traces;
type Period = 'day' | 'hour';
const daily: Key[] = ['day_COD', 'day_TSS'];
const hourly: Key[] = ['hour_TSS', 'hour_VSS', 'hour_TKN', 'hour_S_NHx', 'hour_COD'];
const order = [...daily, ...hourly];
const pairs = order.reduce((sum, key) => sum + traces[key].labels.length, 0);
const figure: Record<Key, string> = {
  day_COD: '9.8', day_TSS: '9.8', hour_TSS: '9.13', hour_VSS: '9.14',
  hour_TKN: '9.15', hour_S_NHx: '9.16', hour_COD: '9.17',
};
const axes: Record<Key, [number, number, number]> = {
  day_COD: [66, 74, 2], day_TSS: [18, 30, 3],
  hour_COD: [40, 100, 15], hour_S_NHx: [18, 26, 2], hour_TKN: [20, 32, 3],
  hour_TSS: [5, 40, 7], hour_VSS: [5, 30, 5],
};
const periodOf = (k: Key): Period => k.startsWith('day_') ? 'day' : 'hour';
const target = (k: Key) => k.slice(k.indexOf('_') + 1);
const unit = (k: Key) => k.endsWith('_TKN') || k.endsWith('_NHx') ? 'mg N/L' : 'mg/L';
const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

function name(k: Key, zh: boolean) {
  if (k === 'hour_S_NHx') return zh ? '氨氮' : 'Ammonia N';
  return k === 'hour_TKN' && zh ? '凯氏氮' : target(k);
}

function nse(ref: number[], model: number[]) {
  const avg = mean(ref);
  const sst = ref.reduce((sum, v) => sum + (v - avg) ** 2, 0);
  const sse = ref.reduce((sum, v, i) => sum + (v - model[i]) ** 2, 0);
  return sst ? (1 - sse / sst).toFixed(3).replace('-', '−') : '—';
}

// The scores use the pairs shown here. Dash stores field measurements, and
// the daily outlet values plotted here are composites of six sampling times.
function scores(k: Key) {
  const {simpo, gps, observed} = traces[k];
  return {
    mae: mean(simpo.map((v, i) => Math.abs(v - gps[i]))).toFixed(3),
    // The day_TSS range is only 0.045 mg/L, less than one pixel (0.272).
    reference: k === 'day_TSS' ? '—' : nse(gps, simpo),
    field: nse(observed, simpo),
    original: nse(observed, gps),
  };
}

function timeLabel(k: Key, i: number) {
  return traces[k].labels[i].replace(/ (\d):/, ' 0$1:');
}

function downloadPoints() {
  const lines = ['period,indicator,sample,unit,simpo,gpsx_digitized,observed'];
  for (const k of order) {
    const s = traces[k];
    s.labels.forEach((label, i) => lines.push([
      periodOf(k), target(k), label, unit(k), s.simpo[i], s.gps[i], s.observed[i],
    ].join(',')));
  }
  const url = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\r\n')], {type: 'text/csv;charset=utf-8'}));
  const el = document.createElement('a');
  el.href = url;
  el.download = 'Noreste-ASM1-GPS-X.csv';
  el.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function TargetLink({k, label, zh}: {k: Key; label: string; zh: boolean}) {
  const project = projects[periodOf(k)];
  const panel = (zh ? '图 ' : 'Figure ') + figure[k] + ' · ' + name(k, zh);
  return <PublicResultLink project={project} target={target(k)} panel={panel} label={label}/>;
}

const width = 300, left = 32, right = 285, top = 12, bottom = 132;

function Plot({k, index, select, showField, zh}: {
  k: Key; index: number; select: (i: number) => void; showField: boolean; zh: boolean;
}) {
  const s = traces[k], day = periodOf(k) === 'day', last = s.labels.length - 1;
  const [low, high, step] = axes[k];
  const x = (i: number) => left + (right - left) * i / last;
  const y = (v: number) => bottom - (v - low) * (bottom - top) / (high - low);
  const points = (values: number[]) => values.map((v, i) => x(i).toFixed(2) + ',' + y(v).toFixed(2)).join(' ');
  const ticks = day ? [0, 2, 4, 6] : [0, 5, 11, 17, 23];
  const current = scores(k);
  const fig = (zh ? '图 ' : 'Fig. ') + figure[k];
  const title = fig + ' · ' + name(k, zh);
  const time = day ? (zh ? '采样窗' : 'Window') : (zh ? '采样时刻' : 'Sample time');

  function point(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const cursor = width * (e.clientX - box.left) / box.width;
    select(Math.max(0, Math.min(last, Math.round((cursor - left) * last / (right - left)))));
  }

  return <section className={styles.panel} aria-label={title}>
    <div className={styles.panelTitle}>
      <span className={styles.panelId}>{fig}</span><strong>{name(k, zh)}</strong>
    </div>
    <div className={styles.units}>{unit(k)}</div>
    <svg className={styles.plot} viewBox="0 0 300 158" role="img" aria-label={title + ', ' + unit(k) + ', ' + time}
      onPointerDown={e => {e.currentTarget.setPointerCapture(e.pointerId); point(e);}}
      onPointerMove={e => {if (e.pointerType !== 'touch' || e.buttons) point(e);}}>
      {Array.from({length: 1 + (high - low) / step}, (_, i) => low + i * step).map(t => <g key={t}>
        <line className={styles.gridline} x1={left} x2={right} y1={y(t)} y2={y(t)}/>
        <text x={left - 6} y={y(t)} dy=".34em" textAnchor="end">{t}</text>
      </g>)}
      {ticks.map(i => <text key={i} x={x(i)} y={bottom + 16}
        textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'}>
        {day ? s.labels[i].slice(0, 5) : timeLabel(k, i).slice(-5)}
      </text>)}
      <polyline points={points(s.gps)} className={styles.line + ' ' + styles.reference}/>
      <polyline points={points(s.simpo)} className={styles.line + ' ' + styles.simpo}/>
      <line className={styles.cursor} x1={x(index)} x2={x(index)} y1={top} y2={bottom}/>
      {showField && s.observed.map((v, i) => <circle key={i}
        className={styles.dot + ' ' + styles.shared} cx={x(i)} cy={y(v)} r={i === index ? 4 : 2.6}/>)}
      <circle className={styles.dot + ' ' + styles.reference} cx={x(index)} cy={y(s.gps[index])} r="3.6"/>
      <circle className={styles.dot + ' ' + styles.simpo} cx={x(index)} cy={y(s.simpo[index])} r="2.3"/>
    </svg>
    <div className={styles.time}>{time}<b>{timeLabel(k, index)}</b></div>
    <dl className={styles.readout}>
      <dt><i className={styles.sample + ' ' + styles.reference} aria-hidden="true"/>GPS-X</dt>
      <dd>≈ {s.gps[index].toFixed(2)}</dd>
      <dt><i className={styles.sample + ' ' + styles.simpo} aria-hidden="true"/>
        <TargetLink k={k} label="SIMPO" zh={zh}/>
      </dt>
      <dd>{s.simpo[index].toFixed(2)}</dd>
      {showField && <>
        <dt><i className={local.observed} aria-hidden="true"/>{zh ? '实测' : 'Measured'}</dt>
        <dd>{s.observed[index].toFixed(2)}</dd>
      </>}
    </dl>
    <div className={local.scores}>
      <span>{zh ? 'SIMPO 对 GPS-X' : 'SIMPO vs GPS-X'}</span><strong>NSE {current.reference}</strong>
      <span>{zh ? 'SIMPO 对实测' : 'SIMPO vs data'}</span><strong>NSE {current.field}</strong>
    </div>
  </section>;
}

export function Flowsheet({alt}: {alt: string}) {
  const src = useBaseUrl('/img/noreste/flowsheet.png');
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  return (
    <p className={local.flowsheet}>
      <img src={src} alt={alt} width={2924} height={1030} />
      <a href={src} target="_blank" rel="noopener noreferrer"
        aria-label={zh ? '在新标签页打开流程图原图' : 'Open the full-size flowsheet in a new tab'} />
    </p>
  );
}

export default function Comparison({period}: {period: Period}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const id = useId();
  const day = period === 'day';
  const groups = day ? [daily] : [hourly.slice(0, 2), hourly.slice(2)];
  const key = groups[0][0];
  const [index, select] = useState(day ? 2 : 11);
  const [showField, setField] = useState(true);
  const title = day ? (zh ? '七日混合样' : 'Daily composites') : (zh ? '逐时单样' : 'Hourly samples');
  return <div className={styles.comparison} role="group" data-figure={day ? '9.8' : '9.13–9.17'}
    aria-label={title + ' · GPS-X / SIMPO'}>
    <div className={styles.legend}>
      <span><i className={styles.sample + ' ' + styles.reference} aria-hidden="true"/>
        {zh ? 'GPS-X 原文读图' : 'GPS-X from paper'}</span>
      <span><i className={styles.sample + ' ' + styles.simpo} aria-hidden="true"/>SIMPO</span>
      <label><input type="checkbox" checked={showField} onChange={e => setField(e.target.checked)}/>
        <i className={local.observed} aria-hidden="true"/>{zh ? '显示实测点' : 'Show measurements'}</label>
    </div>
    {groups.map(group => <div key={group[0]} className={styles.panels + ' ' + local.row} data-count={group.length}>
      {group.map(k => <Plot key={k} k={k} index={index} select={select} showField={showField} zh={zh}/>)}
    </div>)}
    <div className={styles.controls}>
      <label htmlFor={id}>{zh ? '时间游标' : 'Time cursor'}</label>
      <input id={id} type="range" min={0} max={traces[key].labels.length - 1} value={index} step="1"
        aria-valuetext={timeLabel(key, index)} onChange={e => select(Number(e.target.value))}/>
      <output htmlFor={id}>{timeLabel(key, index)}</output>
    </div>
  </div>;
}

export function Results() {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  return <>
    <table className={local.results}>
      <thead><tr>{(zh ? ['出水指标','两模型平均绝对差','SIMPO 对 GPS-X','SIMPO 对实测','GPS-X 对实测']
        : ['Effluent','Mean absolute difference','SIMPO vs GPS-X','SIMPO vs data','GPS-X vs data']).map(a =>
          <th scope="col" key={a}>{a}</th>)}</tr></thead>
      <tbody>{order.map(k => {
        const m = scores(k);
        const period = periodOf(k) === 'day' ? (zh ? '日样' : 'Daily') : (zh ? '小时' : 'Hourly');
        return <tr key={k}>
          <th scope="row">{period} · <TargetLink k={k} label={name(k, zh)} zh={zh}/></th>
          <td>{m.mae} {unit(k)}</td><td>{m.reference}</td><td>{m.field}</td><td>{m.original}</td>
        </tr>;
      })}</tbody>
    </table>
    <button type="button" className={local.download} onClick={downloadPoints}>
      ↓ {zh ? '下载全部 ' + pairs + ' 组配对数据' : 'Download all ' + pairs + ' comparisons'} (CSV)
    </button>
  </>;
}
