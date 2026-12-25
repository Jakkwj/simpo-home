import React from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from '@site/src/components/Loaiza2007/styles.module.css';
import TargetLink from './TargetLink';

const labels = {
  li: ['Li / peak', '锂浓度 / 峰值'],
  tail: ['Li / peak, 5–10 h', '锂浓度 / 峰值，5–10 h'],
  nh4: ['Ammonia N', '氨氮'],
  ss: ['Sₛ (inferred)', '易降解底物 Sₛ（推算）'],
  nox: ['Oxidized N', '氧化态氮'],
  cod: ['Total COD', '总 COD'],
  scod: ['Soluble COD', '溶解 COD'],
  tn: ['Total N', '总氮'],
};

type Point = [number, number];
type Trace = {
  id: Exclude<keyof typeof labels, 'tail'>;
  fig: string;
  unit: string;
  series: {observed: Point[]; simpo: Point[]; author?: Point[]};
  metrics: {
    vsAuthor?: number;
    vsObserved: number;
    authorVsObserved?: number;
    tailVsObserved?: number;
    tailAuthorVsObserved?: number;
  };
};

const {hydraulic, effluent, field}: Record<string, Trace[]> = require('@site/src/data/petersen2002.json');
const traces = [...hydraulic, ...effluent, ...field];
const pairs = traces.reduce((count, {series}) => count + series.observed.length, 0);
const nse = (value?: number) => value == null ? '—' : value.toFixed(3).replace('-', '−');

function downloadPairs() {
  const rows = ['figure,indicator,unit,time_h,paper_marker,marker_type,simpo,west_plus_plus'];
  // Look up the model values at the actual sample times. The 5–10 h subset is already in Fig. 4.
  for (const {id, fig, unit, series} of traces) {
    const simpo = new Map(series.simpo);
    const west = new Map(series.author);
    const indicator = id === 'li' ? 'Li_over_peak' : id === 'ss' ? 'S_S' : id;
    for (const [time, value] of series.observed) {
      rows.push([fig, indicator, unit, time, value, id === 'ss' ? 'inferred' : 'measured',
        simpo.get(time), west.get(time)].join(','));
    }
  }
  const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.join('\r\n')], {type: 'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Zele-2002-paired.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Results() {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const headers = zh
    ? ['图号与指标', '标记数', 'SIMPO 对 WEST++', 'SIMPO 对标记', 'WEST++ 对标记']
    : ['Figure and target', 'Markers', 'SIMPO vs WEST++', 'SIMPO vs markers', 'WEST++ vs markers'];

  function row({id, fig, series, metrics}: Trace, tail = false) {
    const key = tail ? 'tail' : id;
    const label = labels[key][zh ? 1 : 0];
    const figure = (zh ? '图 ' : 'Fig. ') + fig;
    const count = tail ? series.observed.filter(([t]) => t >= 5 && t <= 10).length : series.observed.length;
    return <tr key={key}>
      <th scope="row">{figure} · <TargetLink id={key} label={label} panel={figure}/></th>
      <td>{count}</td>
      <td>{nse(metrics.vsAuthor)}</td>
      <td>{nse(tail ? metrics.tailVsObserved : metrics.vsObserved)}</td>
      <td>{nse(tail ? metrics.tailAuthorVsObserved : metrics.authorVsObserved)}</td>
    </tr>;
  }

  return <>
    <table className={styles.results} aria-label={zh ? '各指标的 NSE 与标记数' : 'NSE and marker count by target'}>
      <thead><tr>{headers.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{traces.map(trace => <React.Fragment key={trace.id}>
        {row(trace)}
        {trace.id === 'li' && row(trace, true)}
      </React.Fragment>)}</tbody>
    </table>
    <button type="button" className={styles.download} onClick={downloadPairs}>
      ↓ {zh ? '下载全部 ' + pairs + ' 组配对数据' : 'Download all ' + pairs + ' comparisons'} (CSV)
    </button>
  </>;
}
