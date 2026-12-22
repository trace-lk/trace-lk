import React from 'react';
import {
  Building2,
  Rocket,
  Users2,
  Globe2,
  Landmark,
  GraduationCap,
  ArrowDown
} from 'lucide-react';

interface HeroSectionProps {
  totalCount?: number;
  categoryCounts?: Record<string, number>;
  onNavigate?: (sectionId: string) => void;
  onExploreClick: () => void;
}

// oxlint-disable-next-line react/only-export-components
export const categoryBoxes = [
  { id: 'corporate', label: 'Corporate Partners', shortLabel: 'Corporate', countKey: 'corporate', icon: Building2 },
  { id: 'startups', label: 'Startups', shortLabel: 'Startups', countKey: 'startup', icon: Rocket },
  { id: 'local', label: 'Local Partners', shortLabel: 'Local', countKey: 'local-partner', icon: Users2 },
  { id: 'international', label: 'International Partners', shortLabel: 'International', countKey: 'international-partner', icon: Globe2 },
  { id: 'government', label: 'Government Partners', shortLabel: 'Government', countKey: 'government-partner', icon: Landmark },
  { id: 'university', label: 'University Partners and Collaborators', shortLabel: 'University', countKey: 'university-partner', icon: GraduationCap },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  categoryCounts = {},
  onNavigate,
  onExploreClick
}) => {
  return (
    <section className="community-hero relative overflow-hidden text-white min-h-[calc(100vh-64px+var(--trace-navbar-offset))] flex flex-col justify-center pt-[calc(2.5rem+var(--trace-navbar-offset))] pb-10 sm:pt-[calc(3.5rem+var(--trace-navbar-offset))] sm:pb-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto relative z-10">
        <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
          {/* Main Title */}
          <h1 className="font-heading font-bold text-4xl sm:text-5xl tracking-[-0.03em] leading-[1.05] mb-4 text-white text-center">
            TRACE Community
          </h1>

          {/* Description */}
          <p className="text-white text-base lg:text-lg leading-[1.6] mb-6 font-medium text-center max-w-3xl mx-auto">
            TRACE empowers Sri Lanka's largest network of Accelerators & Incubators, Largest Co-Working Space Network, Largest Network of Innovation Hubs by facilitating 2500+ Expert Community, 300+ Startups, 50+ Corporates and 60+ National and International Partnerships in 15 locations across Sri Lanka
          </p>

          {/* Key Quick Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              onClick={onExploreClick}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-trace-iris hover:bg-trace-iris-hover text-white text-xs sm:text-sm font-display font-semibold shadow-md hover:shadow-lg transition"
            >
              <span>Explore All Organizations</span>
              <ArrowDown className="w-4 h-4 animate-bounce" />
            </button>
          </div>
        </div>

        {/* Category Sector Interactive Boxes ("box box wage") */}
        <div className="mt-10 pt-6 border-t border-white/10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {categoryBoxes.map((box) => {
              const Icon = box.icon;
              const count = categoryCounts[box.countKey] || 0;
              return (
                <button
                  key={box.id}
                  data-sector={box.id}
                  onClick={() => onNavigate && onNavigate(box.id)}
                  className="group relative flex flex-col justify-between p-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 backdrop-blur-md transition-all duration-200 cursor-pointer text-left shadow-sm hover:shadow-xl hover:-translate-y-1"
                  aria-label={`Navigate to ${box.label} (${count} organizations)`}
                >
                  <div className="flex items-center justify-between w-full mb-3">
                    <div className="community-sector-chip w-9 h-9 rounded-lg flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-xs font-display font-bold bg-white/15 text-white border border-white/20">
                      {count}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-heading font-semibold text-xs sm:text-sm text-white leading-snug">
                      {box.label}
                    </h3>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
