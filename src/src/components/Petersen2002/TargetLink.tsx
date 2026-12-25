import React from 'react';
import PublicResultLink from '@site/src/components/PublicResultLink';
import projects from '@site/src/data/petersen2002ProjectLinks.json';

const targets: Record<string, string> = {
  li: 'Li_rel', tail: 'Li_rel',
  nh4: 'S_NHx', ss: 'S_F', nox: 'S_NOx', cod: 'COD', scod: 'SCOD', tn: 'TN',
};

type Props = {id: string; label: string; panel: string};

export default function TargetLink({id, label, panel}: Props) {
  const project = id === 'li' || id === 'tail' ? projects.rtd : projects.asm;
  return <PublicResultLink project={project} target={targets[id]} label={label} panel={panel}/>;
}
