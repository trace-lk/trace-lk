import React, { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import { ArrowLeft, Calendar, Check, Facebook, Linkedin, MapPin, Share2, User } from 'lucide-react';
import { resolveApiUrl } from '../../../common/apiCache';
import { articleHref, formatBlogDate } from '../data/blogData';
import { useBlogPhotos } from './useBlogPhotos';
import './ArticlePage.css';

function ShareLinks({ blog }) {
  const [status, setStatus] = useState('');
  const url = new URL(articleHref(blog), window.location.origin).href;
  const encoded = encodeURIComponent(url);

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: blog.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setStatus('Link copied');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setStatus(url);
    }
  };

  return (
    <div className="article-share">
      <span>Share</span>
      <button type="button" onClick={share} aria-label="Share or copy article link">
        {status === 'Link copied' ? <Check /> : <Share2 />}
      </button>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encoded}`} target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook">
        <Facebook />
      </a>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn">
        <Linkedin />
      </a>
      <small role="status">{status}</small>
    </div>
  );
}

function InlinePhoto({ src, alt }) {
  const { photos, onPhotoError } = useBlogPhotos([src]);
  return photos.length > 0 && (
    <img src={photos[0]} alt={alt || ''} loading="lazy" decoding="async" onError={onPhotoError} />
  );
}

const markdownComponents = {
  img: InlinePhoto,
  h1: ({ children }) => <h2>{children}</h2>,
};

export function Article({ blog, preview = false }) {
  const { photos: [cover, ...photos], onPhotoError } = useBlogPhotos(blog.images);
  return (
    <article>
      <header className="article-cover">
        {cover && <img className="article-cover-photo" src={cover} alt="" fetchPriority="high" onError={onPhotoError} />}
        <div className="article-width">
          {!preview && <a className="article-back" href="/blog"><ArrowLeft size={18} /> All articles</a>}
          <div className="article-category">{blog.category}</div>
          <h1>{blog.title}</h1>
        </div>
      </header>
      <div className="trace-spectrum-bar" aria-hidden="true">
        <span /><span /><span /><span /><span />
      </div>
      <div className="article-width">
        <div className="article-info">
          <div className="article-meta">
            <span><User /> {blog.author || 'TRACE Sri Lanka'}</span>
            <time dateTime={blog.publishedDate}><Calendar /> {formatBlogDate(blog.publishedDate)}</time>
            {blog.location && <span><MapPin /> {blog.location}</span>}
          </div>
          {!preview && <ShareLinks blog={blog} />}
        </div>
        <div className="article-body">
          <Markdown components={markdownComponents}>{blog.content || blog.description}</Markdown>
          {photos.map(photo => <img key={photo} src={photo} alt="" loading="lazy" onError={onPhotoError} />)}
        </div>
        {!preview && <div className="article-end">
          <a className="article-back" href="/blog"><ArrowLeft size={18} /> All articles</a>
        </div>}
      </div>
    </article>
  );
}

export default function ArticlePage({ slug }) {
  const [blog, setBlog] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function loadArticle() {
      try {
        const response = await fetch(resolveApiUrl(`/api/blogs/${encodeURIComponent(slug)}`), {
          signal: controller.signal,
        });
        if (response.status === 404) {
          setError('Article not found');
          return;
        }
        const result = await response.json();
        if (!response.ok || !result.success || !result.data) throw new Error();
        setBlog(result.data);
        document.title = `${result.data.title} | TRACE Sri Lanka`;
      } catch {
        if (!controller.signal.aborted) setError('This article could not be loaded.');
      }
    }
    loadArticle();
    return () => controller.abort();
  }, [slug]);

  return (
    <main className="blog-article">
      {blog ? <Article blog={blog} /> : (
        <div className="article-message" role="status">
          <h1>{error || 'Loading article…'}</h1>
          {error && <a className="article-back" href="/blog"><ArrowLeft size={18} /> All articles</a>}
        </div>
      )}
    </main>
  );
}
