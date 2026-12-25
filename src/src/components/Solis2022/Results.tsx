import React from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from '@site/src/components/Loaiza2007/styles.module.css';
import TargetLink from './TargetLink';
import {download, emissions, format, title, water} from './data';

const measured = [...emissions, ...water];
const pairs = measured.reduce((n, plot) => n + plot.obs.length, 0);

export default function Results() {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const headers = zh
    ? ['图号与指标', '实测点数', 'SIMPO 对作者', 'SIMPO 对实测', '作者对实测']
    : ['Figure and target', 'Samples', 'SIMPO vs paper', 'SIMPO vs measurements', 'Paper vs measurements'];

  return <>
    <table className={styles.results} aria-label={zh ? '各池实测点数与 NSE' : 'Sample counts and NSE by tank'}>
      <thead><tr>{headers.map(text => <th key={text} scope="col">{text}</th>)}</tr></thead>
      <tbody>{measured.map(d => {
        const fig = (zh ? '图 ' : 'Fig. ') + d.fig;
        return <tr key={d.tank + d.indicator}>
          <th scope="row">{fig} · <TargetLink tank={d.tank} indicator={d.indicator}
            panel={fig} label={title(d, zh)}/></th>
          <td>{d.obs.length}</td>
          {d.scores.map((score, i) => <td key={i}>{format(score)}</td>)}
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
