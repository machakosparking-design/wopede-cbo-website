import { useEffect } from 'react';

const SITE_URL = 'https://www.wopedecbo.org';
const DEFAULT_IMAGE = `${SITE_URL}/assets/logo.png`;

function setMetaTag(selector, attrName, attrValue, content) {
  let tag = document.querySelector(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export default function SeoHead({
  title,
  description,
  keywords,
  path = '/',
  image = '/assets/logo.png',
  type = 'website',
  noIndex = false,
  exactTitle = false,
  jsonLd = null,
}) {
  useEffect(() => {
    const fullTitle = exactTitle || title.includes('WOPEDE') ? title : `${title} | WOPEDE CBO`;
    const canonicalUrl = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
    const absoluteImage = image.startsWith('http')
      ? image
      : `${SITE_URL}${image.startsWith('/') ? image : `/${image}`}`;

    document.title = fullTitle;

    let robotsTag = document.querySelector('meta[name="robots"]');
    if (noIndex) {
      setMetaTag('meta[name="robots"]', 'name', 'robots', 'noindex, nofollow');
    } else if (robotsTag) {
      robotsTag.remove();
    }

    if (description) {
      setMetaTag('meta[name="description"]', 'name', 'description', description);
      setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
      setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    }

    if (keywords) {
      setMetaTag('meta[name="keywords"]', 'name', 'keywords', keywords);
    }

    setMetaTag('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', type);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', absoluteImage || DEFAULT_IMAGE);
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', absoluteImage || DEFAULT_IMAGE);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    const existingLd = document.getElementById('wopede-jsonld');
    if (jsonLd) {
      const script = existingLd || document.createElement('script');
      script.id = 'wopede-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      if (!existingLd) {
        document.head.appendChild(script);
      }
    } else if (existingLd) {
      existingLd.remove();
    }
  }, [title, description, keywords, path, image, type, noIndex, exactTitle, jsonLd]);

  return null;
}
