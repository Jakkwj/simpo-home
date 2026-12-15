import React from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from './styles.module.css';

type Props = {
  project: string;
  target: string;
  panel: string;
  label: string;
};

export default function PublicResultLink({project, target, panel, label}: Props) {
  const zh = useDocusaurusContext().i18n.currentLocale.startsWith('zh');
  const url = new URL(project);
  // Keep the published release, engine, tank and (for Estimation) optimum view.
  url.searchParams.set('target', target);
  url.searchParams.set('lang', zh ? 'zh-CN' : 'en-US');
  const description = zh
    ? `${label} · ${panel}，在新标签页查看 SIMPO 公开结果`
    : `${label} · ${panel}, view the public SIMPO result in a new tab`;

  return <a className={styles.link} href={url.href} target="_blank" rel="noopener noreferrer"
    aria-label={description} title={description}>
    {label}<span aria-hidden="true">↗</span>
  </a>;
}
