import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { cachedFetchJson } from '../../common/apiCache';
import { articleHref, formatBlogDate } from '../Blog-Page/data/blogData';
import { useBlogPhotos } from '../Blog-Page/components/useBlogPhotos';

function VisitPhoto({ images }) {
  const { photos, onPhotoError } = useBlogPhotos(images);
  return photos.length > 0 && (
    <img src={photos[0]} alt="" width="1672" height="941" loading="lazy" decoding="async" onError={onPhotoError} />
  );
}

export default function DelegationVisitsSection() {
  const [visits, setVisits] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      cachedFetchJson('/api/settings/content/home-delegation-visits').catch(() => null),
      cachedFetchJson('/api/blogs?category=Delegation%20Visit', { bustCache: true }).catch(() => null),
    ])
      .then(([settings, result]) => {
        if (!active) return;
        const { externalVisit, articles = [] } = settings?.data || {};
        const blogs = result?.success && Array.isArray(result.data) ? result.data : [];
        const visible = new Map(blogs.filter(blog => blog.showOnHome !== false).map(blog => [blog.slug, blog]));
        const cards = externalVisit ? [externalVisit] : [];

        // Preserve the Home order independently of the blog's date and featured sorting.
        for (const { slug, label } of articles) {
          const blog = visible.get(slug);
          if (!blog) continue;
          cards.push({ ...blog, label, href: articleHref(blog) });
          visible.delete(slug);
        }
        for (const blog of visible.values()) {
          cards.push({ ...blog, label: blog.title, href: articleHref(blog) });
        }
        setVisits(cards.slice(0, 6));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (!visits.length) return null;

  return (
    <section className="home-delegation-visits" aria-labelledby="delegation-visits-title">
      <div className="wrap">
        <div className="head">
          <h2 id="delegation-visits-title">Delegation Visits at Expert City</h2>
        </div>

        <div className="home-photo-grid">
          {visits.map(({ label, title, images, publishedDate, href, photoCredit, photoSource }) => (
            <article className="home-photo-card delegation-visit-card" key={href}>
              <VisitPhoto images={images} />
              <div className="home-photo-card-body">
                <div>
                  {publishedDate && <time dateTime={publishedDate}>{formatBlogDate(publishedDate)}</time>}
                  <h3>{label}</h3>
                  {title !== label && <p>{title}</p>}
                  {photoSource && <a className="visit-photo-credit" href={photoSource}>Event photo by {photoCredit}</a>}
                </div>
                <a className="btn p" href={href} aria-label={`Read about the ${label}`}>
                  Read Article <ArrowRight size={17} aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
