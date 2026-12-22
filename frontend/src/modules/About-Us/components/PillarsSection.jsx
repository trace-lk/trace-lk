import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PILLARS_DATA } from '../data/aboutData';
import { PillarVisual } from './Visuals';

export default function PillarsSection() {
  return (
    <section id="pillars" className="scroll-mt-[var(--trace-navbar-offset)] bg-trace-surface py-16 sm:py-24 border-y border-trace-line">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-trace-ink tracking-tight">
            {PILLARS_DATA.title}
          </h2>
          <p className="text-xs sm:text-sm text-trace-muted md:text-right">
            {PILLARS_DATA.subtitle}
          </p>
        </div>

        {/* Uniform Centered 3 + 2 Card Grid */}
        <div className="flex flex-wrap justify-center gap-6">
          {PILLARS_DATA.items.map((pillar) => (
              <article
                key={pillar.id}
                data-trace-pillar={pillar.visualType}
                className="trace-pillar-card group w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333333%-16px)] bg-white rounded-[14px] p-5 shadow-sm border border-trace-line flex flex-col justify-between transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
              >
                <div>
                  <div className="h-40 rounded-xl overflow-hidden mb-5 bg-trace-surface">
                    <PillarVisual image={pillar.image} title={pillar.title} />
                  </div>
                  <div className="trace-pillar-badge mb-4">
                    <img src={pillar.icon} alt="" loading="lazy" />
                  </div>
                  <h3 className="text-base font-bold text-trace-ink mb-2">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-trace-copy leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
                {pillar.href ? (
                  <a
                    href={pillar.href}
                    aria-label={`Learn more about ${pillar.title}`}
                    className="pillar-learn-more mt-5 pt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-trace-iris-hover hover:text-trace-royal"
                  >
                    Learn More
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ) : pillar.showLearnMore && (
                  <div className="mt-5 pt-2">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-trace-iris-hover hover:text-trace-royal transition-colors"
                    >
                      Learn More
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </article>
          ))}
        </div>
      </div>
    </section>
  );
}

