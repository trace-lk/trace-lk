import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { FilterBar } from './FilterBar';
import { StartupCard } from './StartupCard';
import startups from './startups.json';
import '../../../common/tailwind-modules.css';
import './directory.css';

const INITIAL_FILTERS = {
  domain: 'all',
  search: '',
  businessStage: 'all',
  angelXAlumni: false,
  status: 'all',
};
const PAGE_SIZE = 24;
const domains = [...new Set(startups.flatMap((startup) => startup.domains ?? []))].sort();
const stages = [...new Set(startups.map((startup) => startup.businessStage).filter(Boolean))];
const statuses = [...new Set(startups.map((startup) => startup.status ?? 'Unspecified'))];
const stats = [
  ['Startups', startups.length],
  ['Domains', domains.length],
  ['Angel X Alumni', startups.filter((startup) => startup.angelXAlumni).length],
];

export default function StartupDirectory() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const search = filters.search.trim().toLowerCase();
  const results = startups.filter((startup) => {
    if (filters.status !== 'all' && (startup.status ?? 'Unspecified') !== filters.status) return false;
    if (filters.domain !== 'all' && !startup.domains?.includes(filters.domain)) return false;
    if (filters.businessStage !== 'all' && startup.businessStage !== filters.businessStage) return false;
    if (filters.angelXAlumni && !startup.angelXAlumni) return false;
    return !search || [startup.companyName, startup.alias].some((name) => name?.toLowerCase().includes(search));
  });

  function updateFilters(changes) {
    setFilters((current) => ({ ...current, ...changes }));
    setLimit(PAGE_SIZE);
  }

  const reset = () => updateFilters(INITIAL_FILTERS);

  return (
    <main className="startup-directory">
      <header className="directory-header">
        <div className="directory-wrap directory-header__inner">
          <div className="brand-block">
            <a className="inline-flex items-center gap-2 mb-3 text-sm font-semibold text-trace-iris-hover hover:underline" href="/community#startups">
              <ArrowLeft size={16} aria-hidden="true" /> Back to Community
            </a>
            <h1 className="brand-title">Startup Directory</h1>
            <p className="brand-subtitle">Find startups in the TRACE community by industry, name or business stage.</p>
          </div>
          <div className="header-stats">
            {stats.map(([label, count]) => (
              <div className="stat-pill" key={label}>
                <span className="stat-pill__value">{count}</span>
                <span className="stat-pill__label">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </header>
      <div className="directory-wrap directory-content">
        <FilterBar
          filters={filters}
          onFilterChange={updateFilters}
          onReset={reset}
          availableDomains={domains}
          availableStages={stages}
          availableStatuses={statuses}
          resultCount={results.length}
        />
        {results.length ? (
          <div className="startup-grid">
            {results.slice(0, limit).map((startup) => (
              <StartupCard key={startup.companyName} startup={startup} />
            ))}
          </div>
        ) : (
          <div className="state-panel">
            <h2>No matching startups</h2>
            <p>Try a different name or clear your filters.</p>
            <button className="btn btn--primary" type="button" onClick={reset}>Clear filters</button>
          </div>
        )}
        {limit < results.length && (
          <div className="flex justify-center mt-8">
            <button className="btn btn--primary" type="button" onClick={() => setLimit(limit + PAGE_SIZE)}>
              Show more startups ({results.length - limit} remaining)
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
