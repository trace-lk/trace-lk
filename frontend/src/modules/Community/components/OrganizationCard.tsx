import React, { useState } from 'react';
import { ExternalLink, Building2 } from 'lucide-react';
import { Organization } from '../types/organization';

interface OrganizationCardProps {
  organization: Organization;
  onClick: (org: Organization) => void;
  isHighlighted?: boolean;
}

export const OrganizationCard: React.FC<OrganizationCardProps> = ({
  organization,
  onClick,
  isHighlighted = false,
}) => {
  const [imageError, setImageError] = useState(false);

  // Optional short category label formatter
  const formatCategory = (cat: string) => {
    switch (cat) {
      case 'corporate':
        return 'Corporate';
      case 'startup':
        return 'Startup';
      case 'local-partner':
        return 'Local Partner';
      case 'international-partner':
        return 'International';
      case 'government-partner':
        return 'Government';
      case 'university-partner':
        return 'University';
      default:
        return cat;
    }
  };

  const rawWebsite = organization.website?.trim() || '';
  const hasWebsite = rawWebsite.length > 0;
  const targetUrl = hasWebsite
    ? (rawWebsite.startsWith('http://') || rawWebsite.startsWith('https://')
      ? rawWebsite
      : `https://${rawWebsite}`)
    : undefined;

  const cardClassName = `community-organization-card group relative bg-white border rounded-[14px] p-4 flex flex-col justify-between cursor-pointer transition-all duration-200 select-none no-underline text-inherit ${isHighlighted
    ? 'border-trace-iris ring-4 ring-trace-iris-soft shadow-xl scale-[1.02]'
    : 'border-trace-line hover:border-trace-iris hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5 shadow-[var(--shadow-sm)]'
    }`;

  const cardContent = (
    <>
      <div>
        {/* Logo container */}
        <div
          className={`community-logo w-full h-24 rounded-lg ${organization.slug === 'slasscom' ? 'bg-trace-ink' : 'bg-trace-surface group-hover:bg-trace-iris-tint'
            } border border-trace-line flex items-center justify-center p-2.5 mb-3 transition`}
          title={hasWebsite ? `Visit official website for ${organization.name}` : organization.name}
        >
          {!imageError && organization.logo ? (
            <img
              src={
                organization.logo.startsWith('http://') ||
                  organization.logo.startsWith('https://') ||
                  organization.logo.startsWith('data:')
                  ? organization.logo
                  : `/community/${organization.logo.replace(/^\/+/, '')}`
              }
              alt={`${organization.name} logo`}
              loading="lazy"
              onError={() => setImageError(true)}
              className="w-full h-full object-contain filter transition-transform duration-200 group-hover:scale-105"
              decoding="async"
            />
          ) : (
            /* Styled Monogram Fallback */
            <div className={`flex flex-col items-center justify-center text-center ${organization.slug === 'slasscom' ? 'text-white' : 'text-trace-copy'}`}>
              <Building2 className="w-7 h-7 mb-1" />
              <span className="font-heading font-bold text-xs tracking-wider uppercase">
                {organization.name.slice(0, 3)}
              </span>
            </div>
          )}
        </div>

        {/* Category Badge */}
        <div className="mb-1.5 flex items-center justify-between">
          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-display font-bold uppercase tracking-wider community-sector-chip transition">
            {formatCategory(organization.category)}
          </span>
          {organization.featured && (
            <span className="w-2 h-2 rounded-full bg-trace-iris" title="Featured Partner"></span>
          )}
        </div>

        {/* Organization Name */}
        <h3 className="font-heading font-semibold text-sm sm:text-base text-trace-ink group-hover:text-trace-royal transition line-clamp-1">
          {organization.name}
        </h3>

        {/* Short Description */}
        {(organization.shortDescription || organization.description) && (
          <p className="text-xs text-trace-copy line-clamp-2 mt-1 leading-relaxed">
            {organization.shortDescription || organization.description}
          </p>
        )}
      </div>

      {/* Card Footer: Directly indicates visiting official website */}
      <div className="pt-3 mt-3 border-t border-trace-line flex items-center justify-between text-xs">
        <span className="text-[11px] text-trace-muted truncate max-w-[120px]">
          {hasWebsite
            ? rawWebsite.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]
            : 'TRACE Sri Lanka'}
        </span>
        {hasWebsite && (
          <span
            className="text-trace-royal flex items-center group-hover:translate-x-0.5 transition-transform"
            title={`Visit ${organization.name}`}
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </span>
        )}
      </div>
    </>
  );

  if (hasWebsite && targetUrl) {
    return (
      <a
        id={`org-card-${organization.slug}`}
        href={targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Visit official website for ${organization.name}`}
        className={cardClassName}
      >
        {cardContent}
      </a>
    );
  }

  return (
    <div
      id={`org-card-${organization.slug}`}
      onClick={() => onClick(organization)}
      tabIndex={0}
      role="button"
      aria-label={`View details for ${organization.name}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick(organization);
        }
      }}
      className={cardClassName}
    >
      {cardContent}
    </div>
  );
};

export default OrganizationCard;
