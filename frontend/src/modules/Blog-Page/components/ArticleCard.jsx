import React from 'react';
import { ArrowRight, Clock, Images } from 'lucide-react';
import { articleHref, formatBlogCategory, formatBlogDate, formatBlogTime } from '../data/blogData';
import { useBlogPhotos } from './useBlogPhotos';

export default function ArticleCard({ blog }) {
  const { photos: images, onPhotoError } = useBlogPhotos(blog.images);
  const coverImage = images[0];
  const formattedDate = formatBlogDate(blog.publishedDate);
  const formattedTime = formatBlogTime(blog.publishedTime);

  return (
    <a
      href={articleHref(blog)}
      className="group bg-white rounded-2xl border border-trace-line/80 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col cursor-pointer"
    >
      {/* Top Image */}
      {coverImage && <div className="relative h-48 sm:h-52 bg-trace-surface overflow-hidden">
        <img
          src={coverImage}
          alt={blog.title}
          loading="lazy"
          onError={onPhotoError}
          className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
        />
        {images.length > 1 && (
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 bg-slate-900/75 backdrop-blur-sm text-white text-[11px] font-semibold px-2 py-0.5 rounded-full">
            <Images className="w-3 h-3" />
            {images.length} Photos
          </span>
        )}
      </div>}

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold bg-trace-iris-tint text-trace-iris-hover border border-trace-iris-light">
              {formatBlogCategory(blog)}
            </span>
            <div className="flex items-center gap-2 text-trace-muted font-medium">
              <span>{formattedDate}</span>
              {formattedTime && (
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Clock className="w-3 h-3" />
                  {formattedTime}
                </span>
              )}
            </div>
          </div>

          <h3 className="text-[15px] sm:text-base font-bold text-trace-ink leading-snug line-clamp-2 group-hover:text-trace-royal transition-colors">
            {blog.title}
          </h3>

          <p className="text-xs sm:text-[13px] text-trace-copy leading-relaxed line-clamp-3">
            {blog.description}
          </p>
        </div>

        <div className="pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-trace-iris-hover group-hover:text-trace-royal transition-colors">
            Read More
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </a>
  );
}

