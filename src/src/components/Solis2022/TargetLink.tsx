import React from 'react';
import PublicResultLink from '@site/src/components/PublicResultLink';
import projects from '@site/src/data/solis2022ProjectLinks.json';
import type {Species} from './data';

const targets: Record<Species, string> = {
  N2O: 'E_N2O', NH4: 'S_NH4', NO3: 'S_NO3', NO2: 'S_NO2',
};
type Props = {
  tank: string; indicator: Species; label: string; panel: string; split?: keyof typeof projects;
};

export default function TargetLink({tank, indicator, label, panel, split = 'q50'}: Props) {
  const project = projects[split];
  if (!project) return <>{label}</>;
  const url = new URL(project);
  url.searchParams.set('result', 'simulation');
  url.searchParams.set('tank', tank);
  return <PublicResultLink project={url.href} target={targets[indicator]} label={label} panel={panel}/>;
}
