import { useEffect } from 'react';

const SITE_URL = 'https://zadex-puce.vercel.app';

const setMetaTag = (attr, key, content) => {
    if (!content) return;
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
    }
    el.setAttribute('content', content);
};

const usePageMeta = ({ title, description, path = '/' }) => {
    useEffect(() => {
        if (title) {
            document.title = title;
            setMetaTag('property', 'og:title', title);
            setMetaTag('name', 'twitter:title', title);
        }
        if (description) {
            setMetaTag('name', 'description', description);
            setMetaTag('property', 'og:description', description);
            setMetaTag('name', 'twitter:description', description);
        }

        const canonicalUrl = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
        setMetaTag('property', 'og:url', canonicalUrl);

        let canonical = document.head.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.setAttribute('rel', 'canonical');
            document.head.appendChild(canonical);
        }
        canonical.setAttribute('href', canonicalUrl);
    }, [title, description, path]);
};

export default usePageMeta;
