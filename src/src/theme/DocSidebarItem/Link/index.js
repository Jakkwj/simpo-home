import React from 'react';
import DocSidebarItemLink from '@theme-original/DocSidebarItem/Link';

export default function DocSidebarItemLinkWrapper({item, ...props}) {
  // Paper IDs end in the publication year, e.g. CaseStudy/NiYu2008.
  const year = item.docId?.match(/^CaseStudy\/[^/]+(\d{4})$/)?.[1];
  const link = year ? {...item, label: `${item.label} (${year})`} : item;
  return <DocSidebarItemLink {...props} item={link} />;
}
