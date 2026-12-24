import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import '../../common/tailwind-modules.css';
import { resolveApiUrl } from '../../common/apiCache';
import { SPA_NAVIGATE_EVENT } from '../../common/navigation';
import { BLOG_CATEGORIES, formatBlogCategory, latestVisit, newestFirst } from './data/blogData';
import FeaturedCard from './components/FeaturedCard';
import ArticleCard from './components/ArticleCard';
import ArticlePage from './components/ArticlePage';

const INITIAL_GRID_COUNT = 6;
const LOAD_MORE_STEP = 6;

const getArticleSlug = () =>
  window.location.pathname.match(/^\/blog\/([^/]+)\/?$/i)?.[1] ||
  new URLSearchParams(window.location.search).get('article');

export default function App() {
  const [article, setArticle] = useState(getArticleSlug);

  useEffect(() => {
    const sync = () => setArticle(getArticleSlug());
    window.addEventListener('popstate', sync);
    window.addEventListener(SPA_NAVIGATE_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(SPA_NAVIGATE_EVENT, sync);
    };
  }, []);

  return article ? <ArticlePage slug={article} /> : <BlogIndex />;
}

function BlogIndex() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_GRID_COUNT);

  useEffect(() => {
    const controller = new AbortController();
    fetch(resolveApiUrl('/api/blogs'), { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Blog request failed');
        return response.json();
      })
      .then((result) => {
        if (!result.success || !Array.isArray(result.data)) throw new Error('Invalid blog response');
        setBlogs(result.data);
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(INITIAL_GRID_COUNT);
  }, [activeCategory, searchQuery]);

  const showFeaturedBanner = activeCategory === 'All' && !searchQuery.trim();

  const visit = useMemo(() => latestVisit(blogs), [blogs]);
  const featuredBlog = showFeaturedBanner
    ? visit || blogs.find(blog => blog.featured) || blogs[0]
    : null;

  const filteredBlogs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const matches = blogs.filter((blog) => {
      if (featuredBlog && (blog._id || blog.slug) === (featuredBlog._id || featuredBlog.slug)) {
        return false;
      }
      const category = formatBlogCategory(blog);
      if (activeCategory !== 'All' && category !== activeCategory) return false;
      if (query) {
        const title = (blog.title || '').toLowerCase();
        const desc = (blog.description || '').toLowerCase();
        return title.includes(query) || desc.includes(query) || category.toLowerCase().includes(query);
      }
      return true;
    });
    return activeCategory === 'Visit' || activeCategory === 'Delegation Visit'
      ? matches.sort(newestFirst)
      : matches;
  }, [blogs, featuredBlog, activeCategory, searchQuery]);

  const visibleBlogs = useMemo(
    () => filteredBlogs.slice(0, visibleCount),
    [filteredBlogs, visibleCount]
  );

  const hasMore = visibleCount < filteredBlogs.length;

  return (
    <div className="min-h-screen flex flex-col bg-trace-surface text-trace-ink">
      <main className="flex-1">
        {/* Top Page Title & Featured Card */}
        <section className="bg-gradient-to-b from-[#EFF5FC] via-[#F5F9FE] to-[#F8FAFC] pt-[var(--trace-navbar-offset)] pb-4">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-bold text-[#0F1E36] tracking-tight">
                  Latest News
                </h1>
              </div>
              {loading && (
                <span className="text-xs font-medium text-trace-muted">
                  Loading articles…
                </span>
              )}
            </div>

            {featuredBlog && (
              <FeaturedCard blog={featuredBlog} label={visit ? 'Latest Visit' : 'Featured'} />
            )}
          </div>
        </section>

        {/* Category Filter Tabs + Search + Grid */}
        {!loading && (error || !blogs.length) && (
          <div className="py-16 text-center" role="status">
            <p>{error ? "Articles could not be loaded." : "No articles have been published yet."}</p>
            {error && <a className="inline-block mt-4 text-trace-iris" href="/blog">Try again</a>}
          </div>
        )}
        {blogs.length > 0 && (
          <section className="pt-4 pb-10">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
              {/* Controls Bar */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                {/* Category Pills */}
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Filter articles by category"
                >
                  {BLOG_CATEGORIES.map((category) => {
                    const isActive = activeCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveCategory(category)}
                        className={`px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold transition-all ${
                          isActive
                            ? 'bg-trace-iris text-white shadow-sm'
                            : 'bg-white text-trace-copy border border-trace-line hover:border-trace-iris-soft hover:text-trace-royal'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                {/* Search Input */}
                <div className="relative w-full md:w-64 xl:w-56 shrink-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search articles..."
                    aria-label="Search articles"
                    className="w-full pl-10 pr-9 py-2 rounded-full bg-white border border-trace-line text-xs sm:text-[13px] text-trace-copy placeholder:text-slate-400 focus:outline-none focus:border-trace-iris-hover focus:ring-2 focus:ring-trace-iris-light transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-trace-copy"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* 3-Column Articles Grid */}
              {visibleBlogs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {visibleBlogs.map((blog) => (
                    <ArticleCard
                      key={blog._id || blog.slug || blog.title}
                      blog={blog}
                    />
                  ))}
                </div>
              ) : !featuredBlog && (
                <div className="bg-white rounded-2xl border border-trace-line/80 p-12 text-center space-y-3">
                  <p className="text-base font-bold text-trace-ink">No matching articles found</p>
                  <p className="text-xs sm:text-sm text-trace-muted">
                    Try clearing your search term or switching back to All categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('All');
                      setSearchQuery('');
                    }}
                    className="inline-flex items-center px-4 py-2 rounded-full bg-trace-iris text-white text-xs font-semibold hover:bg-trace-iris-hover transition-colors"
                  >
                    Reset Filters
                  </button>
                </div>
              )}

              {/* Load More Button */}
              {hasMore && (
                <div className="pt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                    className="inline-flex items-center gap-2 bg-white hover:bg-trace-surface text-trace-copy border border-trace-line hover:border-trace-border text-xs sm:text-[13px] font-semibold px-6 py-2.5 rounded-full shadow-sm transition-all"
                  >
                    <ChevronDown className="w-4 h-4 text-trace-muted" />
                    Load More Articles
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

