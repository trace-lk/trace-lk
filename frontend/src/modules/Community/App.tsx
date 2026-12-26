import React from 'react';
import '../../common/tailwind-modules.css';
import { HeroSection } from './components/HeroSection';
import { CorporatePartners } from './sections/CorporatePartners';
import { Startups } from './sections/Startups';
import { LocalPartners } from './sections/LocalPartners';
import { InternationalPartners } from './sections/InternationalPartners';
import { GovernmentPartners } from './sections/GovernmentPartners';
import { UniversityPartners } from './sections/UniversityPartners';
import { SECTION_IDS, useActiveSection } from './hooks/useActiveSection';
import { Organization } from './types/organization';
import { fallbackOrganizations } from './data/fallbackData';
import { cachedFetchJson } from '../../common/apiCache';

const corporateLogos = new Map(
  fallbackOrganizations
    .filter(org => org.category === 'corporate' && org.logo.startsWith('/corporate/'))
    .map(org => [org.slug, org.logo] as const),
);

function resolveCorporateLogo(org: Organization) {
  // Older CMS entries still point to the original "coparate" directory.
  const logo = org.category === 'corporate' && corporateLogos.get(org.slug);
  if (logo && (!org.logo || /^\/?(?:community\/)?coparate\//.test(org.logo))) {
    return { ...org, logo };
  }
  return org;
}

export const App: React.FC = () => {
  const [organizations, setOrganizations] = React.useState<Organization[]>(fallbackOrganizations);
  const { scrollToSection } = useActiveSection();

  // Restore the requested section after the directory replaces its initial data.
  React.useLayoutEffect(() => {
    const id = window.location.hash.slice(1);
    if (SECTION_IDS.includes(id)) {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    }
  }, [organizations]);

  React.useEffect(() => {
    cachedFetchJson('/api/settings/content/community', { ttlMs: 120000 })
      .then((res) => {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          setOrganizations(res.data.map(resolveCorporateLogo));
        }
      })
      .catch(() => {});
  }, []);

  // Dynamic reactive category counts calculated directly from organizations
  const categoryCounts = React.useMemo(() => {
    const counts: Record<string, number> = {
      corporate: 0,
      startup: 0,
      'local-partner': 0,
      'international-partner': 0,
      'government-partner': 0,
      'university-partner': 0,
    };
    organizations.forEach((org) => {
      counts[org.category] = (counts[org.category] || 0) + 1;
    });
    return counts;
  }, [organizations]);

  // Filter organizations by category
  const corporate = organizations.filter((o) => o.category === 'corporate');
  const startups = organizations.filter((o) => o.category === 'startup');
  const local = organizations.filter((o) => o.category === 'local-partner');
  const international = organizations.filter((o) => o.category === 'international-partner');
  const government = organizations.filter((o) => o.category === 'government-partner');
  const university = organizations.filter((o) => o.category === 'university-partner');

  // Direct navigation to official website when card is clicked
  const handleCardClick = (org: Organization) => {
    if (org.website && org.website.trim() !== '') {
      const url = org.website.startsWith('http://') || org.website.startsWith('https://')
        ? org.website
        : `https://${org.website}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-trace-surface text-trace-ink">
      {/* Hero Overview & Interactive Category Boxes */}
      <HeroSection
        totalCount={organizations.length}
        categoryCounts={categoryCounts}
        onNavigate={scrollToSection}
        onExploreClick={() => scrollToSection('corporate')}
      />

      {/* Main Directory Content */}
      <main className="flex-1">
        {/* Section 1: Corporate Partners */}
        <CorporatePartners
          organizations={corporate}
          onCardClick={handleCardClick}
        />

        {/* Section 2: Startups */}
        <Startups
          organizations={startups}
          onCardClick={handleCardClick}
        />

        {/* Section 3: Local Partners */}
        <LocalPartners
          organizations={local}
          onCardClick={handleCardClick}
        />

        {/* Section 4: International Partners */}
        <InternationalPartners
          organizations={international}
          onCardClick={handleCardClick}
        />

        {/* Section 5: Government Partners */}
        <GovernmentPartners
          organizations={government}
          onCardClick={handleCardClick}
        />

        {/* Section 6: University Partners */}
        <UniversityPartners
          organizations={university}
          onCardClick={handleCardClick}
        />
      </main>
    </div>
  );
};

export default App;
