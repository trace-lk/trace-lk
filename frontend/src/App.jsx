import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ADMIN_HUB_HREF, PRIVACY_HREF, SPA_NAVIGATE_EVENT, TERMS_HREF, getLegacyAdminHref } from './common/navigation';
import SiteLayout from './common/SiteLayout';

const EventsSpacesApp = lazy(() => import('./modules/event-and-space/EventsSpacesApp'));
const CommunityApp = lazy(() => import('./modules/Community/App.tsx'));
const StartupDirectory = lazy(() => import('./modules/Community/directory/StartupDirectory.jsx'));
const AcademyApp = lazy(() => import('./modules/Innovation-Academy/App.jsx'));
const ProjectsApp = lazy(() => import('./modules/Projects/App.jsx'));
const AboutUsApp = lazy(() => import('./modules/About-Us/App.jsx'));
const BlogPageApp = lazy(() => import('./modules/Blog-Page/App.jsx'));
const HomeApp = lazy(() => import('./modules/Home/App.jsx'));
const ContactPage = lazy(() => import('./modules/Contact/ContactPage.jsx'));
const LegalPage = lazy(() => import('./modules/Legal/LegalPage.jsx'));
const AdminHub = lazy(() => import('./modules/Admin/AdminHub.jsx'));

const adminPath = ADMIN_HUB_HREF.toLowerCase();

const getActiveModule = (pathname) => {
  const clean = (pathname || '/').toLowerCase();
  if (clean === adminPath || clean.startsWith(`${adminPath}/`) || getLegacyAdminHref(clean)) {
    return 'admin';
  }
  if (clean === '/' || clean === '/home' || clean.startsWith('/home/')) {
    return 'home';
  }
  if (clean === '/contact' || clean === '/contact/') {
    return 'contact';
  }
  if (clean === TERMS_HREF || clean === `${TERMS_HREF}/`) {
    return 'terms';
  }
  if (clean === PRIVACY_HREF || clean === `${PRIVACY_HREF}/`) {
    return 'privacy';
  }
  if (/^\/community\/startups\/?$/.test(clean)) {
    return 'startup-directory';
  }
  if (clean === '/community' || clean.startsWith('/community/')) {
    return 'community';
  }
  if (
    clean === '/innovation-academy' ||
    clean.startsWith('/innovation-academy/') ||
    clean === '/projects/innovation-academy' ||
    clean.startsWith('/projects/innovation-academy/')
  ) {
    return 'academy';
  }
  if (clean === '/projects' || clean.startsWith('/projects/') || /^\/our-rnd-fund\/?$/.test(clean)) {
    return 'projects';
  }
  if (
    clean === '/accelerator-incubator' ||
    clean.startsWith('/accelerator-incubator/') ||
    clean === '/accelerators-incubators' ||
    clean.startsWith('/accelerators-incubators/')
  ) {
    return 'accelerator';
  }
  if (
    clean === '/grant-investment' ||
    clean.startsWith('/grant-investment/') ||
    clean === '/grants-investments' ||
    clean.startsWith('/grants-investments/')
  ) {
    return 'grant-investment';
  }
  if (clean === '/about' || clean.startsWith('/about/') || clean === '/about-us' || clean.startsWith('/about-us/')) {
    return 'about';
  }
  if (clean === '/blog' || clean.startsWith('/blog/')) {
    return 'blog';
  }
  return 'events-spaces';
};

const SITE_ORIGIN = 'https://www.traceprojects.org.lk';

const MODULE_LAYOUT_CONFIG = {
  home: {
    title: 'TRACE Sri Lanka — Sri Lanka’s Largest Innovation Ecosystem',
    description:
      'TRACE Sri Lanka connects startups, researchers, universities, industry partners, and innovators across TRACE Expert City, Innovation Academy, events, and collaborative spaces.',
    canonicalPath: '/',
    defaultNav: { activeKey: 'home', fixed: true },
  },
  about: {
    title: 'About Us | TRACE Sri Lanka',
    description:
      'Discover TRACE Sri Lanka’s mission, five innovation pillars, leadership team, and university representatives driving Sri Lanka’s technology ecosystem.',
    canonicalPath: '/about',
    wrapperClassName: 'tw-module about-us-app',
    defaultNav: { activeKey: 'about', fixed: true },
  },
  projects: {
    title: 'Our Projects | TRACE Sri Lanka',
    description:
      'Explore flagship TRACE Sri Lanka initiatives including TRACE Expert City, Startup Accelerators, Research+, Design Centers, and national innovation programs.',
    canonicalPath: '/projects',
    defaultNav: { activeKey: 'projects', fixed: false },
  },
  accelerator: {
    title: 'Accelerator & Incubator | TRACE Sri Lanka',
    description:
      'Explore TRACE Sri Lanka startup accelerator and incubator programmes including Neo Venture, Unicorn, and BREAD Center.',
    canonicalPath: '/accelerator-incubator',
    defaultNav: { activeKey: 'accelerator', fixed: false },
  },
  'grant-investment': {
    title: 'Grant & Investment | TRACE Sri Lanka',
    description:
      'Explore TRACE Sri Lanka grant and investment programmes including Angel X and Research Plus.',
    canonicalPath: '/grant-investment',
    defaultNav: { activeKey: 'grant-investment', fixed: false },
  },
  academy: {
    title: 'Innovation Academy | TRACE Sri Lanka',
    description:
      'Join hands-on design thinking, prototyping, entrepreneurship programs, workshops, and industry visits at TRACE Innovation Academy in Colombo.',
    canonicalPath: '/innovation-academy',
    wrapperClassName: 'tw-module academy-app',
    defaultNav: { activeKey: 'academy', fixed: false },
  },
  community: {
    title: 'Community | TRACE Sri Lanka',
    description:
      'Meet the startups, corporate partners, universities, investors, and ecosystem builders powering the TRACE Sri Lanka innovation community.',
    canonicalPath: '/community',
    wrapperClassName: 'tw-module community-app',
    defaultNav: { activeKey: 'community', fixed: true },
  },
  'startup-directory': {
    title: 'Startup Directory | TRACE Sri Lanka',
    description:
      'Explore startups incubated and supported across the TRACE Sri Lanka innovation ecosystem.',
    canonicalPath: '/community/startups',
    wrapperClassName: 'tw-module community-app',
    defaultNav: { activeKey: 'startups', fixed: false },
  },
  blog: {
    title: 'Blog & Latest News | TRACE Sri Lanka',
    description:
      'Read articles, announcements, ecosystem insights, and event highlights from TRACE Sri Lanka and TRACE Expert City.',
    canonicalPath: '/blog',
    wrapperClassName: 'tw-module blog-page-app',
    defaultNav: { activeKey: 'blog', fixed: true },
  },
  contact: {
    title: 'Contact Us | TRACE Sri Lanka',
    description:
      'Contact TRACE Sri Lanka at TRACE Expert City, Maradana, Colombo for partnerships, event inquiries, Innovation Academy programs, or space bookings.',
    canonicalPath: '/contact',
    defaultNav: { activeKey: 'contact', fixed: false },
  },
  terms: {
    title: 'Terms and Conditions | TRACE Sri Lanka',
    description: 'Terms and conditions governing use of TRACE Sri Lanka digital platforms, events, and Innovation Academy services.',
    canonicalPath: '/terms-and-conditions',
    defaultNav: { activeKey: 'legal', fixed: false },
  },
  privacy: {
    title: 'Privacy Policy | TRACE Sri Lanka',
    description: 'Privacy policy explaining how TRACE Sri Lanka collects, uses, and protects your personal information.',
    canonicalPath: '/privacy-policy',
    defaultNav: { activeKey: 'legal', fixed: false },
  },
  'events-spaces': {
    title: 'Events | TRACE Sri Lanka',
    description:
      'Explore upcoming tech events, developer workshops, and innovation summits across TRACE Sri Lanka hubs.',
    canonicalPath: '/events',
    defaultNav: { activeKey: 'events', fixed: true },
  },
};

const updateHeadMeta = ({ title, description, canonicalUrl, robots = 'index, follow' }) => {
  document.title = title;

  const setMeta = (selector, attrName, attrVal, content) => {
    let el = document.querySelector(selector);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('meta[name="title"]', 'name', 'title', title);
  setMeta('meta[name="description"]', 'name', 'description', description);
  setMeta('meta[name="robots"]', 'name', 'robots', robots);
  setMeta('meta[property="og:title"]', 'property', 'og:title', title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', description);
  setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
  setMeta('meta[name="twitter:url"]', 'name', 'twitter:url', canonicalUrl);

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);
};

const ModuleLoader = () => (
  <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--trace-royal)', fontFamily: 'var(--font-display)', fontWeight: 600 }}>
    Loading TRACE platform...
  </div>
);

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const activeModule = getActiveModule(pathname);

  useEffect(() => {
    const syncLocation = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', syncLocation);
    window.addEventListener(SPA_NAVIGATE_EVENT, syncLocation);
    return () => {
      window.removeEventListener('popstate', syncLocation);
      window.removeEventListener(SPA_NAVIGATE_EVENT, syncLocation);
    };
  }, []);

  // Keep page title, meta description, Open Graph, robots, and canonical URL accurate per route
  useEffect(() => {
    if (activeModule === 'admin') {
      updateHeadMeta({
        title: 'Admin Portal | TRACE Sri Lanka',
        description: 'TRACE Sri Lanka administrative portal.',
        canonicalUrl: `${SITE_ORIGIN}${ADMIN_HUB_HREF}`,
        robots: 'noindex, nofollow',
      });
      return;
    }
    const config = MODULE_LAYOUT_CONFIG[activeModule] || MODULE_LAYOUT_CONFIG['events-spaces'];
    const clean = (pathname || '/').toLowerCase();
    if (activeModule === 'events-spaces') {
      const isSpaces =
        clean.startsWith('/spaces') ||
        clean.startsWith('/venues') ||
        clean.startsWith('/events/spaces') ||
        clean.startsWith('/events/venues');
      updateHeadMeta({
        title: isSpaces ? 'Spaces | TRACE Sri Lanka' : 'Events | TRACE Sri Lanka',
        description: isSpaces
          ? 'Book auditoriums, innovation labs, co-working bays, and event spaces across TRACE Expert City and regional TRACE hubs in Sri Lanka.'
          : config.description,
        canonicalUrl: `${SITE_ORIGIN}${isSpaces ? '/spaces' : clean === '/' ? '/events' : pathname}`,
      });
    } else {
      const normalizedPath =
        clean === '/home' || clean === '/home/'
          ? '/'
          : clean === '/about-us' || clean === '/about-us/'
            ? '/about'
            : pathname === '/'
              ? '/'
              : pathname.replace(/\/+$/, '') || config.canonicalPath;
      updateHeadMeta({
        title: config.title,
        description: config.description || MODULE_LAYOUT_CONFIG.home.description,
        canonicalUrl: `${SITE_ORIGIN}${normalizedPath}`,
      });
    }
    if (activeModule === 'community' && window.location.hash && window.location.hash !== '#startups') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [activeModule, pathname]);

  if (activeModule === 'admin') {
    return (
      <Suspense fallback={<ModuleLoader />}>
        <AdminHub />
      </Suspense>
    );
  }

  const layoutConfig = MODULE_LAYOUT_CONFIG[activeModule] || MODULE_LAYOUT_CONFIG['events-spaces'];
  const cleanPath = (pathname || '').toLowerCase();
  const isSpacesPath =
    cleanPath.startsWith('/spaces') ||
    cleanPath.startsWith('/venues') ||
    cleanPath.startsWith('/events/spaces') ||
    cleanPath.startsWith('/events/venues');
  const defaultNav =
    activeModule === 'events-spaces'
      ? { ...layoutConfig.defaultNav, activeKey: isSpacesPath ? 'spaces' : 'events' }
      : layoutConfig.defaultNav;

  let moduleElement;
  if (activeModule === 'community') {
    moduleElement = <CommunityApp />;
  } else if (activeModule === 'startup-directory') {
    moduleElement = <StartupDirectory />;
  } else if (activeModule === 'academy') {
    moduleElement = <AcademyApp />;
  } else if (activeModule === 'projects') {
    moduleElement = <ProjectsApp />;
  } else if (activeModule === 'accelerator') {
    moduleElement = <ProjectsApp mode="accelerator" />;
  } else if (activeModule === 'grant-investment') {
    moduleElement = <ProjectsApp mode="grant-investment" />;
  } else if (activeModule === 'about') {
    moduleElement = <AboutUsApp />;
  } else if (activeModule === 'blog') {
    moduleElement = <BlogPageApp />;
  } else if (activeModule === 'home') {
    moduleElement = <HomeApp />;
  } else if (activeModule === 'contact') {
    moduleElement = <ContactPage />;
  } else if (activeModule === 'terms' || activeModule === 'privacy') {
    moduleElement = <LegalPage documentType={activeModule} />;
  } else {
    moduleElement = <EventsSpacesApp />;
  }

  return (
    <SiteLayout
      moduleKey={activeModule}
      defaultNav={defaultNav}
      wrapperClassName={layoutConfig.wrapperClassName}
    >
      <Suspense fallback={<ModuleLoader />}>
        {moduleElement}
      </Suspense>
    </SiteLayout>
  );
}
