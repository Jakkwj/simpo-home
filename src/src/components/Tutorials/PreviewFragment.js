import {useEffect} from 'react';

export default function PreviewFragment() {
  useEffect(() => {
    // The dev server inserts the article after the browser resolves the initial fragment.
    const hash = window.location.hash.slice(1);
    if (process.env.NODE_ENV !== 'development' || !hash || window.scrollY !== 0) return;

    const target = Array.from(document.querySelectorAll('article [id]')).find(
      element => encodeURIComponent(element.id) === hash,
    );
    if (target) (target.closest('h2, h3, h4') ?? target).scrollIntoView();
  }, []);

  return null;
}
