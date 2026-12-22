import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { PILLARS_DATA } from '../../common/data/pillarsData';
import GlobalInnovationSection from './GlobalInnovationSection';
import DelegationVisitsSection from './DelegationVisitsSection';
import SpacesNetworkSection from './SpacesNetworkSection';
import './index.css';

const SLIDE_DURATION = 5000;
const HERO_IMAGES = [
  '/home-hero.jpg',
  '/home-hero-2.jpeg',
  '/home-hero-3.jpeg',
  '/home-hero-4.jpeg',
];

const STATS = [
  {
    n: 5000,
    suffix: '+',
    label: 'Innovation Community',
    href: '/community',
    featured: true,
    icon: 'M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM5 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 7v5m0 0-7 5m7-5 7 5',
  },
  {
    prefix: '$',
    n: 150,
    unit: 'M',
    suffix: '+',
    label: 'Annual Ecosystem Revenue',
    featured: true,
    icon: 'M3 16h4v5H3zM10 12h4v9h-4zM17 9h4v12h-4zM3 12l6-6 4 3 7-6M16 3h4v4',
  },
  {
    n: 300,
    suffix: '+',
    label: 'Startups',
    href: '/community/startups',
    icon: 'M12 3c3 2 5 5 5 9l-2 3H9l-2-3c0-4 2-7 5-9zM9 18l-2 3M15 18l2 3M12 9v.01',
  },
  {
    n: 750,
    suffix: '+',
    label: 'Researches',
    href: '/projects/research-directory',
    icon: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M8 15h8',
  },
  {
    n: 50,
    suffix: '+',
    label: 'Corporates',
    href: '/community#corporate',
    icon: 'M4 21V7l8-4 8 4v14M9 21v-5h6v5M9 10h.01M15 10h.01M9 13h.01M15 13h.01',
  },
  {
    n: 75,
    suffix: '+',
    label: 'Ecosystem Partners',
    href: '/community#local',
    icon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  },
  {
    n: 16,
    suffix: '',
    label: 'Locations',
    href: '#locations',
    icon: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  },
  {
    n: 28,
    suffix: '',
    label: 'University Partners',
    href: '/community#university',
    icon: 'M22 10l-10-5-10 5 10 5 10-5zM6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5',
  },
  {
    n: 40,
    suffix: '+',
    label: 'Investors',
    href: '/projects/angel-x',
    icon: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  },
  {
    n: 50,
    suffix: '+',
    label: 'Annual Events',
    href: '/events',
    icon: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  },
  {
    prefix: 'LKR ',
    n: 150,
    unit: 'M',
    suffix: '+',
    label: 'Direct Revenue to Government',
    icon: 'M3 21h18M4 18h16M6 18v-7M10 18v-7M14 18v-7M18 18v-7M3 11l9-6 9 6',
  },
  {
    prefix: 'LKR ',
    n: 3,
    suffix: ' Billion+',
    label: 'Indirect Income to Government',
    icon: 'M12 2a10 10 0 1 0 10 10H12V2zM20.5 7A10 10 0 0 0 15 2.5V8h5.5z',
  },
];

export default function App() {
  const [counts, setCounts] = useState(() => STATS.map(() => 0));
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const rootRef = useRef(null);
  const animatedRefs = useRef(new Set());

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => {
      setHeroSlideIndex((heroSlideIndex + 1) % HERO_IMAGES.length);
    }, SLIDE_DURATION);
    return () => window.clearTimeout(timer);
  }, [heroSlideIndex, paused]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    if (['#contact', '#locations'].includes(window.location.hash)) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    }

    const animateStat = (idx, target) => {
      if (animatedRefs.current.has(idx)) return;
      animatedRefs.current.add(idx);
      const t0 = performance.now();
      const duration = 1600;
      const step = (now) => {
        const p = Math.min((now - t0) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 4);
        const val = Math.round(target * eased);
        setCounts((prev) => {
          if (prev[idx] === val) return prev;
          const next = [...prev];
          next[idx] = val;
          return next;
        });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const revealEls = Array.from(root.querySelectorAll('.rv'));
    revealEls.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 5) * 70}ms`;
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          const statIndex = entry.target.getAttribute('data-stat-idx');
          if (statIndex !== null) {
            const idx = Number(statIndex);
            if (!Number.isNaN(idx) && STATS[idx]) {
              animateStat(idx, STATS[idx].n);
            }
          }
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.05 }
    );

    revealEls.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="home-page" ref={rootRef}>
      <main id="home">
        <section className="hero" aria-label="TRACE highlights" aria-roledescription="carousel">
          <div className="hero-slides" aria-hidden="true">
            {HERO_IMAGES.map((src, idx) => (
              <div
                key={src}
                className={`hero-slide${idx === heroSlideIndex ? ' is-active' : ''}`}
                style={{ backgroundImage: `url('${src}')` }}
              />
            ))}
            <div className="hero-shade" />
          </div>
          <div className="wrap">
            <div className="hero-content">
              <h1 className="rv">
                Sri Lanka’s Largest <em>Innovation</em> Ecosystem
              </h1>
              <p className="lead rv">
                Establishing Sri Lanka as a leading hub for technology and innovation in the region
              </p>
              <div className="cta rv">
                <a className="btn p" href="#impact">
                  Explore Our Ecosystem
                </a>
                <a className="btn s" href="/about">
                  About TRACE
                </a>
              </div>
            </div>
          </div>
          <div className="hero-controls" role="group" aria-label="Homepage photos">
            {HERO_IMAGES.map((src, idx) => {
              const active = idx === heroSlideIndex;
              const action = active ? (paused ? 'Play slideshow' : 'Pause slideshow') : 'Show photo';
              return (
                <button
                  key={src}
                  type="button"
                  className="hero-marker"
                  aria-label={`${action}, ${idx + 1} of ${HERO_IMAGES.length}`}
                  aria-current={active ? 'true' : undefined}
                  title={action}
                  onClick={() => active ? setPaused(!paused) : setHeroSlideIndex(idx)}
                />
              );
            })}
          </div>
        </section>

        <section className="stats" id="impact">
          <div className="wrap">
            <div className="head rv">
              <h2>TRACE Ecosystem in Numbers</h2>
              <div className="head-bar" aria-hidden="true" />
              <p>
                Building connections, empowering creativity, and strengthening Sri Lanka’s innovation
                ecosystem through collaborations.
              </p>
            </div>
            <div className="stats-grid">
              {STATS.map((stat, idx) => (
                <div
                  className={`stat-card rv${stat.featured ? ' stat-card-featured' : ''}`}
                  key={stat.label}
                  data-stat-idx={idx}
                >
                  {stat.featured && (
                    <svg className="stat-wave" viewBox="0 0 200 64" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M0 64C78 64 110 7 200 0V64Z" />
                      <path d="M42 64C118 64 141 34 200 22V64Z" />
                    </svg>
                  )}
                  <div className="stat-icon-box" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d={stat.icon} />
                    </svg>
                  </div>
                  <div className="stat-body">
                    <div className="stat-value">
                      {stat.prefix && <span className="stat-prefix">{stat.prefix}</span>}
                      <span>{counts[idx].toLocaleString('en-US')}{stat.unit || ''}</span>
                      {stat.suffix && <sup>{stat.suffix}</sup>}
                    </div>
                    <div className="stat-label">
                      {stat.href ? <a href={stat.href}>{stat.label}</a> : stat.label}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="pillars" id="pillars">
          <div className="wrap">
            <div className="pillars-head rv">
              <h2>{PILLARS_DATA.title}</h2>
              <p>{PILLARS_DATA.subtitle}</p>
            </div>
            <div className="pillars-grid">
              {PILLARS_DATA.items.map((pillar) => (
                  <article key={pillar.id} className="pillar-card trace-pillar-card rv" data-trace-pillar={pillar.visualType}>
                    <div>
                      <div className="pillar-img-wrap">
                        <img src={pillar.image} alt={pillar.title} loading="lazy" />
                      </div>
                      <div className="trace-pillar-badge">
                        <img src={pillar.icon} alt="" loading="lazy" />
                      </div>
                      <h3>{pillar.title}</h3>
                      <p>{pillar.description}</p>
                    </div>
                    <div className="pillar-footer">
                      <a href={pillar.href || '/about#pillars'} className="pillar-learn-more" aria-label={`Learn more about ${pillar.title}`}>
                        <span>Learn More</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
              ))}
            </div>
          </div>
        </section>
        <SpacesNetworkSection />
        <GlobalInnovationSection />
        <DelegationVisitsSection />
      </main>
    </div>
  );
}

