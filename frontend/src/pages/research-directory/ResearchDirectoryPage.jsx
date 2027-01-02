import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowUpDown } from 'lucide-react';
import { fetchFilterOptions, fetchResearchers } from '../../features/research-directory/api/client';
import EmptyState from '../../features/research-directory/components/EmptyState';
import FilterPanel from '../../features/research-directory/components/FilterPanel';
import Header from '../../features/research-directory/components/Header';
import Pagination from '../../features/research-directory/components/Pagination';
import ProposalCard from '../../features/research-directory/components/ProposalCard';
import ProposalDetailsModal from '../../features/research-directory/components/ProposalDetailsModal';
import SkeletonGrid from '../../features/research-directory/components/SkeletonGrid';
import '../../styles/tailwind-modules.css';

const DEFAULT_FILTERS = {
  cohort: '',
  university: '',
  domain: '',
  category: '',
  search: '',
};

const DEFAULT_SUMMARY = {
  totalCount: 0,
  domainCount: 0,
};

function checkHasActiveFilters(filters) {
  return Boolean(
    filters.cohort ||
      filters.university ||
      filters.domain ||
      filters.category ||
      filters.search.trim()
  );
}

export default function ResearchDirectoryApp() {
  const [filterOptions, setFilterOptions] = useState({
    universities: [],
    universityGroups: [],
    domains: [],
    categories: [],
    cohorts: [],
    totalRecords: 0,
  });

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');

  const [sortBy, setSortBy] = useState('default');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);

  const [proposals, setProposals] = useState([]);
  const [summary, setSummary] = useState(DEFAULT_SUMMARY);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 24,
    totalItems: 0,
    totalPages: 1,
    hasMore: false,
  });

  const [selectedProposal, setSelectedProposal] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const resultsTopRef = useRef(null);

  useEffect(() => {
    document.title = 'TRACE Research Directory | TRACE Sri Lanka';
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const loadFilters = useCallback(async (signal) => {
    try {
      const data = await fetchFilterOptions(signal);
      setFilterOptions(data);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError((prev) => prev || err.message || 'Unable to sync filter options from Google Sheets.');
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadFilters(controller.signal);
    return () => controller.abort();
  }, [loadFilters, reloadTick]);

  // Debounce keyword search typing (~250ms) before updating active query filters
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === filters.search) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setPage(1);
      setFilters((prev) => ({
        ...prev,
        search: trimmed,
      }));
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput, filters.search]);

  const hasActiveFilters = useMemo(
    () => checkHasActiveFilters(filters),
    [filters]
  );

  useEffect(() => {
    const controller = new AbortController();
    async function loadProposals() {
      setIsLoading(true);
      setError('');
      try {
        const res = await fetchResearchers(
          {
            cohort: filters.cohort,
            university: filters.university,
            domain: filters.domain,
            category: filters.category,
            search: filters.search,
            sort: sortBy,
            page,
            limit: pageSize,
          },
          controller.signal
        );
        setProposals(res.data || []);
        setSummary(res.summary || DEFAULT_SUMMARY);
        setPagination(
          res.pagination || {
            page: 1,
            limit: pageSize,
            totalItems: 0,
            totalPages: 1,
            hasMore: false,
          }
        );
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(
            err.message || 'Unable to load live research proposals from Google Sheets.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadProposals();
    return () => controller.abort();
  }, [filters, sortBy, page, pageSize, reloadTick]);

  function handleFilterChange(field, value) {
    setPage(1);
    setFilters((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  function handleResetFilters() {
    setSearchInput('');
    setFilters(DEFAULT_FILTERS);
    setSortBy('default');
    setPage(1);
    setError('');
  }

  function handleManualRefresh() {
    setError('');
    setReloadTick((t) => t + 1);
  }

  function handlePageChange(nextPage) {
    setPage(nextPage);
    resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const startRange =
    pagination.totalItems === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endRange = Math.min(
    pagination.page * pagination.limit,
    pagination.totalItems
  );

  return (
    <div
      className="tw-module research-directory-module min-h-screen bg-[#F8F9FD] text-[#0F172A]"
      style={{ paddingTop: 'var(--trace-navbar-offset)' }}
    >
      <Header
        summary={summary}
        isLoading={isLoading}
        onRefresh={handleManualRefresh}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
        <FilterPanel
          filters={filters}
          searchInput={searchInput}
          onFilterChange={handleFilterChange}
          onSearchInputChange={setSearchInput}
          onReset={handleResetFilters}
          filterOptions={filterOptions}
          hasActiveFilters={hasActiveFilters}
          totalMatching={pagination.totalItems}
          isLoading={isLoading}
        />

        {error && (
          <div
            role="alert"
            className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2 sm:items-center">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 sm:mt-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-rose-300 bg-white px-4 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 sm:min-h-[34px] sm:px-3"
            >
              Retry
            </button>
          </div>
        )}

        <div
          ref={resultsTopRef}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-[#475569]">
            {isLoading ? (
              'Loading research proposals...'
            ) : pagination.totalItems === 0 ? (
              '0 researchers found'
            ) : (
              <>
                Showing{' '}
                <span className="tabular-nums font-semibold text-[#0F172A]">
                  {startRange}–{endRange}
                </span>{' '}
                of{' '}
                <span className="tabular-nums font-semibold text-[#0F172A]">
                  {pagination.totalItems.toLocaleString()}
                </span>{' '}
                {hasActiveFilters ? 'matching researchers' : 'researchers'}
              </>
            )}
          </p>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="hidden h-3.5 w-3.5 shrink-0 text-[#94A3B8] sm:block" />
              <select
                aria-label="Sort researchers"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="min-h-[44px] w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-base font-medium text-[#475569] shadow-sm focus:border-[#4F35E3] focus:outline-none sm:min-h-[36px] sm:w-auto sm:text-xs"
              >
                <option value="default">Sheet Order</option>
                <option value="institution_asc">Institution: Grouped Order</option>
                <option value="title_asc">Title: A to Z</option>
              </select>
            </div>

            <select
              aria-label="Items per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="min-h-[44px] w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-base font-medium text-[#475569] shadow-sm focus:border-[#4F35E3] focus:outline-none sm:min-h-[36px] sm:w-auto sm:text-xs"
            >
              <option value={24}>24 / page</option>
              <option value={48}>48 / page</option>
              <option value={96}>96 / page</option>
            </select>
          </div>
        </div>

        {isLoading ? (
          <SkeletonGrid viewMode="cards" count={6} />
        ) : proposals.length === 0 ? (
          <EmptyState onReset={handleResetFilters} />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {proposals.map((proposal) => (
              <ProposalCard
                key={proposal.id}
                proposal={proposal}
                onRequestDetails={setSelectedProposal}
              />
            ))}
          </div>
        )}

        {!isLoading && proposals.length > 0 && (
          <Pagination pagination={pagination} onPageChange={handlePageChange} />
        )}
      </main>

      <ProposalDetailsModal
        proposal={selectedProposal}
        onClose={() => setSelectedProposal(null)}
      />
    </div>
  );
}

