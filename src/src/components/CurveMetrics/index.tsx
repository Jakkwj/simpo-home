import React from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from './styles.module.css';

type Props = {
  label?: string;
  unit: string;
  rmse: string;
  nse: number;
  comparison?: {label: string; rmse: string; nse: number | null};
};

export default function CurveMetrics({label = 'SIMPO', unit, rmse, nse, comparison}: Props) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const rmseLabel = <abbr title={zh ? '均方根误差' : 'Root mean square error'}>RMSE</abbr>;
  const nseLabel = <abbr title={zh ? 'SIMPO 报告中该指标的纳什效率系数' :
    'Nash–Sutcliffe efficiency for this target in the SIMPO report'}>NSE</abbr>;

  if (!comparison) return <div className={styles.metrics}>
    <span>{rmseLabel} <strong>{rmse}</strong> {unit}</span>
    <span>{nseLabel} <strong>{nse.toFixed(5)}</strong></span>
  </div>;

  const unavailable = zh ? '独立计算，无 SIMPO 报告' : 'Independent run with no SIMPO report';
  return <table className={styles.compare} aria-label={zh ? '全程拟合指标' : 'Full-run fit metrics'}>
    <thead><tr>
      <th scope="col">{zh ? '曲线' : 'Curve'}</th>
      <th scope="col">{rmseLabel} <span>({unit})</span></th>
      <th scope="col">{nseLabel}</th>
    </tr></thead>
    <tbody>
      <tr><th scope="row">{label}</th><td>{rmse}</td><td>{nse.toFixed(5)}</td></tr>
      <tr><th scope="row">{comparison.label}</th><td>{comparison.rmse}</td>
        <td>{comparison.nse === null
          ? <span title={unavailable} aria-label={unavailable}>—</span>
          : comparison.nse.toFixed(5)}</td></tr>
    </tbody>
  </table>;
}
