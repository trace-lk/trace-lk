import React, { Suspense, lazy, useEffect, useState } from 'react';
import { ADMIN_HUB_HREF, PRIVACY_HREF, SPA_NAVIGATE_EVENT, TERMS_HREF, getLegacyAdminHref } from './common/navigation';
import SiteLayout from './common/SiteLayout';

const EventsSpacesApp = lazy(() => import('./modules/event-and-space/EventsSpacesApp'));
const CommunityApp = lazy(() => import('./modules/Community/App.tsx'));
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
  if (clean === '/community' || clean.startsWith('/community/')) {
    return 'community';
  }
  if (clean === '/innovation-academy' || clean.startsWith('/innovation-academy/')) {
    return 'academy';
  }
  if (clean === '/projects' || clean.startsWith('/projects/')) {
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
    title: 'Innovation Academy | TRACE Sri Lanka',
    wrapperClassName: 'tw-module academy-app',
    defaultNav: { activeKey: 'academy', fixed: false },
  },
  community: {
    title: 'Community | TRACE Sri Lanka',
    wrapperClassName: 'tw-module community-app',
    defaultNav: { activeKey: 'community', fixed: true },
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
    title: 'Events | TRACE Sri Lanka',
    defaultNav: { activeKey: 'events', fixed: true },
  },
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

  // Keep page title accurate per module and remove any stray '#' on /community
  useEffect(() => {
    if (activeModule === 'admin') {
      document.title = 'Admin Portal | TRACE Sri Lanka';
      return;
    }
    const config = MODULE_LAYOUT_CONFIG[activeModule] || MODULE_LAYOUT_CONFIG['events-spaces'];
    if (activeModule === 'events-spaces') {
      const clean = (pathname || '').toLowerCase();
      document.title = clean.startsWith('/spaces') || clean.startsWith('/venues') || clean.startsWith('/events/spaces') || clean.startsWith('/events/venues')
        ? 'Spaces | TRACE Sri Lanka'
        : 'Events | TRACE Sri Lanka';
    } else {
      document.title = config.title;
    }
    if (activeModule === 'community' && window.location.hash) {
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
