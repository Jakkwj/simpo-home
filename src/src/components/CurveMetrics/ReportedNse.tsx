import React from 'react';
import styles from './styles.module.css';
import PublicResultLink from '@site/src/components/PublicResultLink';
import niProjects from '@site/src/data/niYu2008ProjectLinks.json';
import niScores from '@site/src/data/niYu2008PublicNse.json';
import dengProjects from '@site/src/data/deng2021Links.json';
import dengScores from '@site/src/data/deng2021PublicNse.json';

// Use the same published runs and target keys as the interactive plots.
const scores = {...niScores, ...dengScores.simulation};
type Project = keyof typeof scores;
type Props = {
  [P in Project]: {project: P; target: keyof typeof scores[P] & string}
}[Project];

function isBatch(project: Project): project is keyof typeof dengScores.simulation {
  return project in dengScores.simulation;
}

export default function ReportedNse({project, target}: Props) {
  const url = isBatch(project) ? dengProjects[project].project : niProjects[project];
  const values: Record<string, number> = scores[project];
  return <span className={styles.reportedNse}>
    <PublicResultLink project={url} target={target} panel={project + ' · ' + target + ' NSE'}
      label={values[target].toFixed(5)}/>
  </span>;
}
