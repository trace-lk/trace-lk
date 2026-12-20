import React from 'react';
import { ArrowRight, Rocket } from 'lucide-react';
import type { Organization } from '../types/organization';
import { OrganizationGrid } from '../components/OrganizationGrid';

interface StartupsProps {
  organizations: Organization[];
  onCardClick: (org: Organization) => void;
  highlightedSlug?: string | null;
}

export const Startups: React.FC<StartupsProps> = ({
  organizations,
  onCardClick,
  highlightedSlug,
}) => {
  const visibleCount = organizations.length;

  React.useEffect(() => {
    if (window.location.hash === '#startups') {
      document.getElementById('startups')?.scrollIntoView({ behavior: 'instant' });
    }
  }, []);

  return (
    <section id="startups" className="scroll-mt-32 py-12 sm:py-16 bg-trace-surface border-b border-trace-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Description */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-4 border-b border-trace-line">
          <div>
            <h2 className="font-heading font-semibold text-2xl sm:text-[28px] text-trace-ink">
              Startups
            </h2>
            <p className="text-sm text-trace-copy mt-1.5 max-w-2xl leading-relaxed">
              Discover innovative startups building new solutions and creating opportunities.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-display font-semibold community-sector-chip">
              <Rocket className="w-3.5 h-3.5" />
              <span aria-live="polite">{visibleCount} {visibleCount === 1 ? 'Organization' : 'Organizations'}</span>
            </span>
            <a
              href="/community/startups"
              className="inline-flex items-center gap-1.5 text-sm font-display font-semibold text-trace-iris hover:text-trace-iris-hover transition-colors"
            >
              <span>Explore More</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div id="startup-results">
          <OrganizationGrid
            organizations={organizations}
            onCardClick={onCardClick}
            highlightedSlug={highlightedSlug}
          />
        </div>
      </div>
    </section>
  );
};

