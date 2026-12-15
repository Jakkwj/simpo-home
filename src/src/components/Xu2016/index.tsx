import React, {useId, useState} from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import CurveMetrics from '@site/src/components/CurveMetrics';
import metrics from '@site/src/components/CurveMetrics/styles.module.css';
import PublicResultLink from '@site/src/components/PublicResultLink';
import data from '@site/src/data/xu2016.json';
import links from '@site/src/data/xu2016Links.json';
import styles from './styles.module.css';

const {hours, measured, runs, sensitivity} = data;
type Target = keyof typeof measured;
type Run = keyof typeof runs;
type Alternative = Exclude<Run, 'switched'>;
const figures: Record<'5A' | '5B', Target[]> = {
  '5A': ['S_NO3', 'S_NO2'],
  '5B': ['S_S2', 'S_S0', 'S_SO4'],
};
// Keep each scale fixed across runs, including the negative S⁰ in the original equations.
const axes = {
  S_NO3: ['NO₃⁻–N', [0, 30, 60, 90, 120, 150]],
  S_NO2: ['NO₂⁻–N', [0, 3, 6, 9, 12]],
  S_S2: ['S²⁻', [0, 50, 100, 150, 200, 250]],
  S_S0: ['S⁰', [-30, 0, 50, 100, 150, 200]],
  S_SO4: ['SO₄²⁻–S', [0, 60, 120, 180, 240, 300]],
} as const;
const runLabels = {
  original: ['Original', '原式'], switched: ['Switch', '加开关'],
  lhs: ['LHS best', 'LHS 最优'], ga: ['GA best', 'GA 最优'],
};
const fmt = (v: number) => String(Number(v.toFixed(3)));
const width = 320, left = 34, right = 306, top = 12, bottom = 146;
const end = hours[hours.length - 1];
const x = (i: number) => left + hours[i] / end * (right - left);

// These 19 times are shared by both data sets and all four public results.
function nearest(hour: number) {
  return hours.reduce((best, t, i) =>
    Math.abs(t - hour) < Math.abs(hours[best] - hour) ? i : best, 0);
}

function errors(run: Run, target: Target) {
  const residuals = runs[run].predicted[target].map((v, i) => Math.abs(v - measured[target][i]));
  const rmse = Math.sqrt(residuals.reduce((sum, v) => sum + v * v, 0) / residuals.length);
  const max = Math.max(...residuals);
  return {rmse: fmt(rmse), nse: runs[run].nse[target], max, peak: residuals.indexOf(max)};
}

export function Nse({run, target}: {run: Run; target: Target}) {
  return <span className={metrics.reportedNse}>
    <PublicResultLink project={links[run]} target={target} panel={target + ' · NSE'}
      label={runs[run].nse[target].toFixed(5)}/>
  </span>;
}

function Plot({figure, target, comparison, index, select, zh}: {
  figure: keyof typeof figures; target: Target; comparison: Alternative; index: number;
  select: (index: number) => void; zh: boolean;
}) {
  const [name, ticks] = axes[target];
  const unit = figure === '5A' ? 'mg N/L' : 'mg S/L';
  const panel = figure + ' · ' + name;
  const y = (v: number) => bottom - (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0]) * (bottom - top);
  const label = (run: Run) => runLabels[run][zh ? 1 : 0];
  const baseline = errors('switched', target);
  const alternate = errors(comparison, target);
  const lines: Run[] = ['switched', comparison];
  function point(event: React.PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - box.left) * width / box.width;
    select(nearest((px - left) / (right - left) * end));
  }
  return <section className={styles.panel} aria-label={panel}>
    <header><span>{figure}</span><strong>{name}</strong><span>{unit}</span></header>
    <svg viewBox="0 0 320 171" role="img" aria-label={panel + ' (' + unit + '), 0–18 h'}
      onPointerDown={point} onPointerMove={e => {if (e.pointerType !== 'touch' || e.buttons) point(e);}}>
      {ticks.map(v => <g key={v}>
        <line className={v === 0 ? styles.zero : undefined} x1={left} x2={right} y1={y(v)} y2={y(v)}/>
        <text x={left - 6} y={y(v)} dy=".34em" textAnchor="end">{v}</text>
      </g>)}
      {[0, 3, 6, 9, 12, 15, 18].map(t => <text key={t} textAnchor="middle"
        x={left + t / end * (right - left)} y={bottom + 19}>{t}{t === end ? ' h' : ''}</text>)}
      {lines.map(run => <polyline key={run} className={run === 'switched' ? styles.base : styles.alt}
        points={runs[run].predicted[target].map((v, i) => x(i) + ',' + y(v)).join(' ')}/>)}
      <line className={styles.cursor} x1={x(index)} x2={x(index)} y1={top} y2={bottom}/>
      {measured[target].map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={i === index ? 5 : 3}/>)}
      {lines.map((run, i) => <circle key={run} className={i ? styles.alt : styles.base}
        cx={x(index)} cy={y(runs[run].predicted[target][index])} r={i ? 2.5 : 4}/>)}
    </svg>
    <div className={styles.time}>{zh ? '时间' : 'Time'}<b>{hours[index]} h</b></div>
    <dl>
      <dt><i className={styles.ref}/>{zh ? '实验读数' : 'Observed'}</dt>
      <dd>{measured[target][index]}</dd>
      {lines.map(run => <React.Fragment key={run}>
        <dt><i className={run === 'switched' ? styles.base : styles.alt}/>
          <PublicResultLink project={links[run]} target={target} panel={panel} label={label(run)}/>
        </dt>
        <dd>{fmt(runs[run].predicted[target][index])}</dd>
      </React.Fragment>)}
    </dl>
    <CurveMetrics label={label('switched')} unit={unit} rmse={baseline.rmse} nse={baseline.nse}
      comparison={{label: label(comparison), rmse: alternate.rmse, nse: alternate.nse}}/>
    <button type="button" onClick={() => select(baseline.peak)}
      aria-label={name + (zh ? ' 跳至加开关后最大绝对偏差' : ' Go to largest absolute error with switch')}>
      {zh ? '加开关后最大偏差' : 'Max. error with switch'} · {fmt(baseline.max)}
    </button>
  </section>;
}

export default function CurveComparison({figure}: {figure: keyof typeof figures}) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const slider = useId();
  const [index, select] = useState(hours.length - 1);
  const [comparison, compare] = useState<Alternative>('original');
  const time = hours[index] + ' h';
  return <div className={styles.frame} role="group" aria-label={figure + (zh ? ' 曲线对照' : ' curves')}>
    <div className={styles.legend}>
      <span><i className={styles.ref}/>{zh ? '图 5 实验读数' : 'Fig. 5 observations'}</span>
      <span><i className={styles.base}/>{zh ? '加开关' : 'With switch'}</span>
      <label><i className={styles.alt}/>{zh ? '对照' : 'Compare'}
        <select value={comparison} onChange={e => compare(e.target.value as Alternative)}>
          <option value="original">{zh ? '原式' : 'Original'}</option>
          <option value="lhs">{zh ? '加开关 · LHS 最优' : 'Switch · LHS best'}</option>
          <option value="ga">{zh ? '加开关 · GA 最优' : 'Switch · GA best'}</option>
        </select>
      </label>
    </div>
    <div className={styles.controls}>
      <label htmlFor={slider}>{zh ? '时间游标' : 'Time cursor'}</label>
      <input id={slider} type="range" min={0} max={end} step={0.1} value={hours[index]} aria-valuetext={time}
        onChange={e => select(nearest(Number(e.target.value)))}
        onKeyDown={e => {
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
          e.preventDefault();
          const step = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1;
          select(Math.max(0, Math.min(hours.length - 1, index + step)));
        }}/>
      <output htmlFor={slider}>{time}</output>
    </div>
    <div className={styles.panels}>
      {figures[figure].map(target => <Plot key={target} {...{figure, target, comparison, index, select, zh}}/>)}
    </div>
    <div className={styles.note}>
      {zh ? '折线按 Dash 保存的 19 个时刻绘制。点击曲线名称查看该指标的公开结果。'
        : 'Lines connect 19 saved times. Select a curve name to open its public result.'}
    </div>
  </div>;
}

export function Sensitivity() {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const [nitrite, setNitrite] = useState(false);
  const data = nitrite ? sensitivity.nitrite : sensitivity.weighted;
  const sorted = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const total = sorted.reduce((sum, [, v]) => sum + v, 0);
  return <div className={styles.frame} role="group" aria-label={zh ? '灵敏度排名' : 'Sensitivity ranking'}>
    <div className={styles.legend}>
      <strong>{zh ? 'OAT 积分占比' : 'Share of integrated OAT sensitivity'}</strong>
      <label><input type="checkbox" checked={nitrite} onChange={e => setNitrite(e.target.checked)}/>
        {zh ? '只看亚硝酸盐氮' : 'Nitrite only'}</label>
    </div>
    <ol className={styles.ranking}>
      {sorted.map(([key, v]) => <li key={key}>
        <code>{key}</code>
        <span><span style={{width: v / total / .30 * 100 + '%'}}/></span>
        <b>{(v / total * 100).toFixed(2)}%</b>
      </li>)}
    </ol>
    <div className={styles.note}>
      <a href={nitrite ? links.nitriteRank : links.sensitivity}>
        {nitrite ? (zh ? 'Dash · 亚硝酸盐氮排名' : 'Dash · Nitrite ranking')
          : (zh ? 'Dash · 加权排名' : 'Dash · Weighted ranking')}
      </a>
      <span>{zh ? '前五项合计' : 'Top five'} {(sorted.slice(0, 5).reduce((sum, [, v]) => sum + v, 0) / total * 100).toFixed(2)}%</span>
    </div>
  </div>;
}
