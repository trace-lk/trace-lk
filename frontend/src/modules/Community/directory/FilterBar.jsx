import { useState } from 'react';
import { Search, RotateCcw, Award, SlidersHorizontal } from 'lucide-react';

export function FilterBar({
  filters,
  onFilterChange,
  onReset,
  availableDomains,
  availableStages,
  availableStatuses,
  resultCount,
}) {
  const [expanded, setExpanded] = useState(false);
  const extraCount = [
    filters.businessStage !== 'all', filters.angelXAlumni, filters.status !== 'all',
  ].filter(Boolean).length;
  const hasActiveFilters = filters.domain !== 'all' || filters.search !== '' || extraCount > 0;

  return (
    <section className="filter-section" aria-label="Filter startups">
      <div className="filter-card">
        {/* Primary Row: Domain Select + Search Input + Reset */}
        <div className="filter-primary-grid">
          <div className="field-group field-group--domain">
            <label htmlFor="domain-select" className="field-label">
              Startup Domain
            </label>
            <select
              id="domain-select"
              className="field-control"
              value={filters.domain}
              onChange={(e) => onFilterChange({ domain: e.target.value })}
            >
              <option value="all">All Domains ({availableDomains.length})</option>
              {availableDomains.map((domain) => (
                <option key={domain} value={domain}>
                  {domain}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group field-group--search">
            <label htmlFor="search-input" className="field-label">
              Search Startup / Product
            </label>
            <div className="search-input-wrap">
              <Search className="search-icon" size={16} aria-hidden="true" />
              <input
                id="search-input"
                type="search"
                className="field-control field-control--search"
                placeholder="Search by name or product"
                value={filters.search}
                onChange={(e) => onFilterChange({ search: e.target.value })}
              />
            </div>
          </div>

          <div className="filter-actions">
            <button
              type="button"
              className="btn btn--ghost extra-toggle"
              onClick={() => setExpanded(!expanded)}
              aria-expanded={expanded}
              aria-controls="extra-startup-filters"
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              {expanded ? 'Hide filters' : 'More filters'}{extraCount > 0 && ` (${extraCount})`}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={onReset}
              disabled={!hasActiveFilters}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Secondary Filters & Result Counter */}
        <div className="filter-secondary-row">
          <div className="secondary-controls" id="extra-startup-filters" data-expanded={expanded}>
            <div className="inline-field">
              <label htmlFor="stage-select" className="inline-label">
                Business Stage
              </label>
              <select
                id="stage-select"
                className="field-control field-control--compact"
                value={filters.businessStage}
                onChange={(e) => onFilterChange({ businessStage: e.target.value })}
              >
                <option value="all">All Stages</option>
                {availableStages.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-field">
              <label htmlFor="status-select" className="inline-label">
                Status
              </label>
              <select
                id="status-select"
                className="field-control field-control--compact"
                value={filters.status}
                onChange={(e) => onFilterChange({ status: e.target.value })}
              >
                <option value="all">All Startups</option>
                {availableStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status === 'Unspecified' ? 'Pending / Unspecified' : status}
                  </option>
                ))}
              </select>
            </div>

            <label className="alumni-toggle" htmlFor="alumni-checkbox">
              <input
                id="alumni-checkbox"
                type="checkbox"
                checked={filters.angelXAlumni}
                onChange={(e) => onFilterChange({ angelXAlumni: e.target.checked })}
              />
              <span className="alumni-toggle-box">
                <Award size={14} aria-hidden="true" />
                <span>Angel X Alumni only</span>
              </span>
            </label>
          </div>

          <div className="result-counter" aria-live="polite">
            <strong>{resultCount}</strong> {resultCount === 1 ? 'startup' : 'startups'} found
          </div>
        </div>
      </div>
    </section>
  );
}
