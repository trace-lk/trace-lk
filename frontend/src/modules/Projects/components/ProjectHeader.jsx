import React from 'react';
import { Search, X } from 'lucide-react';

export function ProjectHeader({
  title = 'Our',
  accentTitle = 'Projects',
  subtitle = 'Discover the projects, driving innovation and entrepreneurship through TRACE Sri Lanka.',
  searchPlaceholder = 'Search projects by name, sector, or keyword...',
  itemNoun = 'projects',
  searchQuery,
  onSearchChange,
  categories = [],
  selectedCategory = 'All',
  onCategoryChange,
  showFilters = true,
  totalCount,
  filteredCount,
}) {
  return (
    <header className="project-header">
      <div className="container">
        <h1 className="project-header-title">
          {title} <span className="gradient-accent">{accentTitle}</span>
        </h1>

        <p className="project-header-subtitle">
          {subtitle}
        </p>

        <div className="showcase-controls" style={{ marginTop: '32px', marginBottom: '0' }}>
          <div className="search-bar-row">
            <div className="search-input-wrap">
              <Search size={17} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                className="search-input"
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label={`Search ${itemNoun}`}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <div className="results-badge" aria-live="polite">
              Showing {filteredCount} of {totalCount} {itemNoun}
            </div>
          </div>

          {showFilters && categories.length > 0 && (
            <div className="filter-pills" role="tablist" aria-label="Filter projects by category">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'All'}
                className={`filter-pill ${selectedCategory === 'All' ? 'active' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => onCategoryChange?.('All')}
              >
                <span>All Projects</span>
                <span className="filter-count">{totalCount}</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.name}
                  className={`filter-pill ${selectedCategory === cat.name ? 'active' : ''}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onCategoryChange?.(cat.name)}
                >
                  <span>{cat.name}</span>
                  <span className="filter-count">{cat.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

