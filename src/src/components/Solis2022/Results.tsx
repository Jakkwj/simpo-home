import React from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from '@site/src/components/Loaiza2007/styles.module.css';
import local from './styles.module.css';
import TargetLink from './TargetLink';
import {download, emissions, fitScores, format, title, water} from './data';

const measured = [...emissions, ...water];
const pairs = measured.reduce((n, plot) => n + plot.obs.length, 0);

export default function Results() {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const runs = zh ? ['校准前', '校准 A', '校准 B'] : ['Original', 'Fit A', 'Fit B'];

  return <>
    <table className={styles.results + ' ' + local.summary}
      aria-label={zh ? '各池实测点数与全期 NSE' : 'Sample counts and full-period NSE by tank'}>
      <thead>
        <tr>
          <th scope="col" rowSpan={2}>{zh ? '图号与指标' : 'Figure and target'}</th>
          <th scope="col" rowSpan={2}>{zh ? '点数' : 'Samples'}</th>
          <th scope="colgroup" colSpan={3}>{zh ? 'SIMPO 对实测 NSE' : 'SIMPO vs measured NSE'}</th>
          <th scope="colgroup" colSpan={3}>{zh ? 'SIMPO 对作者 NSE' : 'SIMPO vs paper NSE'}</th>
          <th scope="col" rowSpan={2}>{zh ? '作者对实测 NSE' : 'Paper vs measured NSE'}</th>
        </tr>
        <tr>{[...runs, ...runs].map((run, i) => <th key={i} scope="col">{run}</th>)}</tr>
      </thead>
      <tbody>{measured.map(d => {
        const fig = (zh ? '图 ' : 'Fig. ') + d.fig;
        const a = fitScores(d, 'A'), b = fitScores(d, 'B');
        const [paper, observed, author] = d.scores;
        const scores = [observed, a.measured, b.measured, paper, a.paper, b.paper, author];
        return <tr key={d.tank + d.indicator}>
          <th scope="row">{fig} · <TargetLink tank={d.tank} indicator={d.indicator}
            panel={fig} label={title(d, zh)}/></th>
          <td>{d.obs.length}</td>
          {scores.map((score, i) => <td key={i}>{format(score)}</td>)}
        </tr>;
      })}</tbody>
    </table>
    <div><small>{zh
      ? 'ANA1 的硝酸盐氮实测值均为零，无法计算对实测的 NSE，表中以「—」表示。'
      : 'All ANA1 nitrate readings are zero. A dash marks the undefined NSE against these readings.'}</small></div>
    <button type="button" className={styles.download} onClick={() => download('paired', measured, true)}>
      ↓ {zh ? '下载全部 ' + pairs + ' 组配对数据' : 'Download all ' + pairs + ' paired samples'} (CSV)
    </button>
  </>;
}
