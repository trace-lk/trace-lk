import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ADMIN_HUB_HREF, PRIVACY_HREF, TERMS_HREF, getLegacyAdminHref } from './common/navigation';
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
  if (clean === '/innovation-academy' || clean.startsWith('/innovation-academy/')) {
    return 'academy';
  }
  if (clean === '/projects' || clean.startsWith('/projects/') || /^\/our-rnd-fund\/?$/.test(clean)) {
    return 'projects';
  }
  if (clean === '/about' || clean.startsWith('/about/') || clean === '/about-us' || clean.startsWith('/about-us/')) {
    return 'about';
  }
  if (clean === '/blog' || clean.startsWith('/blog/')) {
    return 'blog';
  }
  return 'events-spaces';
};

const MODULE_LAYOUT_CONFIG = {
  home: {
    title: 'TRACE Sri Lanka — Sri Lanka’s Largest Innovation Ecosystem',
    defaultNav: { activeKey: 'home', fixed: true },
  },
  about: {
    title: 'About Us | TRACE Sri Lanka',
    wrapperClassName: 'tw-module about-us-app',
    defaultNav: { activeKey: 'about', fixed: true },
  },
  projects: {
    title: 'Our Projects | TRACE Sri Lanka',
    defaultNav: { activeKey: 'projects', fixed: false },
  },
  academy: {
    title: 'TRACE Sri Lanka | Innovation Academy',
    wrapperClassName: 'tw-module academy-app',
    defaultNav: { activeKey: 'academy', fixed: false },
  },
  community: {
    title: 'TRACE Community – Ecosystem Directory Platform',
    wrapperClassName: 'tw-module community-app',
    defaultNav: { activeKey: 'community', fixed: true },
  },
  'startup-directory': {
    title: 'Startup Directory | TRACE Sri Lanka',
    wrapperClassName: 'tw-module community-app',
    defaultNav: { activeKey: 'community', fixed: false },
  },
  blog: {
    title: 'Blog & Latest News | TRACE Sri Lanka',
    wrapperClassName: 'tw-module blog-page-app',
    defaultNav: { activeKey: 'blog', fixed: true },
  },
  contact: {
    title: 'Contact Us | TRACE Sri Lanka',
    defaultNav: { activeKey: 'contact', fixed: false },
  },
  terms: {
    title: 'Terms and Conditions | TRACE Sri Lanka',
    defaultNav: { activeKey: 'legal', fixed: false },
  },
  privacy: {
    title: 'Privacy Policy | TRACE Sri Lanka',
    defaultNav: { activeKey: 'legal', fixed: false },
  },
  'events-spaces': {
    title: 'TRACE EventHub & Spaces Tracker - Discover Tech Events & Book Hub Facilities in Sri Lanka',
    defaultNav: { activeKey: 'events', fixed: true },
  },
};

const ModuleLoader = () => (
  <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--trace-royal)', fontFamily: 'var(--font-display)', fontWeight: 600 }}>
    Loading TRACE platform...
  </div>
);

export default function App() {
  const [activeModule, setActiveModule] = useState(() => getActiveModule(window.location.pathname));

  useEffect(() => {
    const syncModule = () => setActiveModule(getActiveModule(window.location.pathname));
    window.addEventListener('popstate', syncModule);
    return () => window.removeEventListener('popstate', syncModule);
  }, []);

  // Keep page title accurate per module and remove any stray '#' on /community
  useEffect(() => {
    if (activeModule === 'admin') {
      document.title = 'TRACE Admin Portal';
      return;
    }
    const config = MODULE_LAYOUT_CONFIG[activeModule] || MODULE_LAYOUT_CONFIG['events-spaces'];
    document.title = config.title;
    if (activeModule === 'community' && window.location.hash && window.location.hash !== '#startups') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, [activeModule]);

  if (activeModule === 'admin') {
    return (
      <Suspense fallback={<ModuleLoader />}>
        <AdminHub />
      </Suspense>
    );
  }

  const layoutConfig = MODULE_LAYOUT_CONFIG[activeModule] || MODULE_LAYOUT_CONFIG['events-spaces'];

  let moduleElement;
  if (activeModule === 'community') {
    moduleElement = <CommunityApp />;
  } else if (activeModule === 'startup-directory') {
    moduleElement = <StartupDirectory />;
  } else if (activeModule === 'academy') {
    moduleElement = <AcademyApp />;
  } else if (activeModule === 'projects') {
    moduleElement = <ProjectsApp />;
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
      key={activeModule}
      defaultNav={layoutConfig.defaultNav}
      wrapperClassName={layoutConfig.wrapperClassName}
    >
      <Suspense fallback={<ModuleLoader />}>
        {moduleElement}
      </Suspense>
    </SiteLayout>
  );
}
