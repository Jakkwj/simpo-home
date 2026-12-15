import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from '@docusaurus/router';
import { useColorMode } from '@docusaurus/theme-common';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useIsBrowser from '@docusaurus/useIsBrowser';

type PaperCatalogProps = {
  doi?: string;
  modelPreview?: string;
};

export default function PaperCatalog({ doi: paperDoi, modelPreview }: PaperCatalogProps) {
  const { siteConfig, i18n } = useDocusaurusContext();
  const { search } = useLocation();
  const isBrowser = useIsBrowser();

  if (!isBrowser) return null;

  const zh = i18n.currentLocale === 'zh';
  const doi = paperDoi || new URLSearchParams(search).get('doi')?.trim();
  const { hostname } = window.location;
  const local = hostname === 'localhost' || hostname === '127.0.0.1';

  // Published model frames allow the Home domain. In local previews the
  // catalog links to the same release on Dash in a separate browser tab.
  const preview = local ? undefined : modelPreview;
  const url = new URL(preview || (siteConfig.customFields.paperCatalogUrl as string));

  if (siteConfig.customFields.useLocalPaperCatalog && local) {
    url.protocol = 'http:';
    url.hostname = hostname;
    url.port = '9000';
  }

  if (!preview && doi) url.searchParams.set('doi', doi);

  return (
    <CatalogFrame
      key={url.href}
      url={url}
      locale={zh ? 'zh-CN' : 'en-US'}
      title={preview ? (zh ? '公开生化模型' : 'Public BioModel') : (zh ? 'SIMPO 论文库' : 'SIMPO paper catalog')}
      height={preview ? 400 : 580}
    />
  );
}

type CatalogFrameProps = {
  url: URL;
  locale: 'zh-CN' | 'en-US';
  title: string;
  height: number;
};

function CatalogFrame({ url, locale, title, height }: CatalogFrameProps) {
  const { colorMode } = useColorMode();
  const frame = useRef<HTMLIFrameElement>(null);
  const loaded = useRef(false);
  const { origin } = url;
  // Seed the first render, then update presentation without remounting the iframe.
  const [src] = useState(() => {
    const initial = new URL(url.href);
    initial.searchParams.set('lang', locale);
    initial.searchParams.set('theme', document.documentElement.dataset.theme ?? colorMode);
    return initial.href;
  });
  const syncPresentation = useCallback(() => {
    const target = frame.current?.contentWindow;
    if (!loaded.current || !target) return;
    target.postMessage({ type: 'simpo:embed-theme', theme: colorMode }, origin);
    target.postMessage({ type: 'simpo:embed-locale', locale }, origin);
  }, [colorMode, locale, origin]);
  useEffect(syncPresentation, [syncPresentation]);

  return (
    <iframe
      ref={frame}
      title={title}
      src={src}
      onLoad={() => {
        loaded.current = true;
        syncPresentation();
      }}
      width="100%"
      height={height}
      style={{ border: 'none', marginBottom: '0.8rem', colorScheme: colorMode }}
    />
  );
}
