import React from 'react';
import { ArrowRight, Calendar, Clock, Images, MapPin } from 'lucide-react';
import { articleHref, formatBlogCategory, formatBlogDate, formatBlogTime } from '../data/blogData';
import { useBlogPhotos } from './useBlogPhotos';

export default function FeaturedCard({ blog }) {
  const { photos: images, onPhotoError } = useBlogPhotos(blog?.images);
  if (!blog) return null;

  const coverImage = images[0];
  const formattedDate = formatBlogDate(blog.publishedDate);
  const formattedTime = formatBlogTime(blog.publishedTime);

  return (
    <a
      href={articleHref(blog)}
      className="group block !bg-white rounded-2xl border border-trace-line/80 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Image */}
        {coverImage && <div className="lg:col-span-7 relative bg-trace-surface min-h-[240px] sm:min-h-[300px] lg:min-h-[360px] overflow-hidden">
          <img
            src={coverImage}
            alt={blog.title}
            onError={onPhotoError}
            fetchPriority="high"
            decoding="async"
            onError={(e) => {
              if (e.currentTarget.src !== window.location.origin + DEFAULT_BLOG_FALLBACK_IMAGE) {
                e.currentTarget.src = DEFAULT_BLOG_FALLBACK_IMAGE;
              }
            }}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {images.length > 1 && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-slate-900/75 backdrop-blur-sm text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
              <Images className="w-3.5 h-3.5" />
              {images.length} Photos
            </span>
          )}
        </div>}

        {/* Right Content */}
        <div className={`${coverImage ? 'lg:col-span-5' : 'lg:col-span-12'} p-6 sm:p-8 flex flex-col justify-between gap-6`}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-trace-iris text-white">
                  Featured
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-trace-iris-tint text-trace-iris-hover border border-trace-iris-light">
                  {formatBlogCategory(blog)}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-trace-muted">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {formattedDate}
                </span>
                {formattedTime && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {formattedTime}
                  </span>
                )}
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-trace-ink leading-snug tracking-tight group-hover:text-trace-royal transition-colors">
              {blog.title}
            </h2>

            <p className="text-sm text-trace-copy leading-relaxed line-clamp-4">
              {blog.description}
            </p>
          </div>

          <div className="pt-4 border-t border-trace-line flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-trace-iris-hover group-hover:text-trace-royal transition-colors">
              Read More
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </span>

            {blog.location && (
              <span className="inline-flex items-center gap-1 text-[11px] text-trace-muted">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {blog.location}
              </span>
            )}
          </div>
        </div>
      </div>
    </a>
  );
}

