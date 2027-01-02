export const SITE_ORIGIN = 'https://www.tracesrilanka.lk';

export const MODULE_LAYOUT_CONFIG = {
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
      'Discover TRACE Sri Lanka’s mission, six innovation pillars, leadership team, and university representatives driving Sri Lanka’s technology ecosystem.',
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
  pillar: {
    defaultNav: { activeKey: 'projects', fixed: false },
  },
  accelerator: {
    title: 'Incubators & Accelerators | TRACE Sri Lanka',
    description:
      'Explore TRACE Sri Lanka startup incubator and accelerator programmes including Neo Ventures, Unicorns, BREAD Center, and Nalanda Innovation.',
    canonicalPath: '/accelerator-incubator',
    defaultNav: { activeKey: 'accelerator', fixed: false },
  },
  'grant-investment': {
    title: 'Grants & Investments | TRACE Sri Lanka',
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

export const isPrivatePath = path =>
  /\/(?:admin|trace_expertcity_admin|trace-expert-city-admin|participant|profile|my-events|login|register)(?:\/|$)/i.test(path);

export const publicPages = new Map(
  Object.values(MODULE_LAYOUT_CONFIG)
    .filter(page => page.canonicalPath)
    .map(page => [page.canonicalPath, page])
);

for (const [canonicalPath, label, description] of [
  ['/events/calendar', 'Event Calendar', 'Plan your visit with the TRACE Sri Lanka event calendar.'],
  ['/spaces', 'Spaces', 'Explore auditoriums, innovation labs and coworking spaces at TRACE Expert City and regional hubs.'],
  ['/innovation-academy/programs', 'Academy Programs', 'Explore hands-on learning programs at TRACE Innovation Academy.'],
  ['/innovation-academy/workshops', 'Academy Workshops', 'Find practical workshops at TRACE Innovation Academy.'],
  ['/innovation-academy/facilitators', 'Academy Facilitators', 'Meet the facilitators behind TRACE Innovation Academy programs.'],
  ['/innovation-academy/industry-visits', 'Industry Visits', 'Explore industry visits with TRACE Innovation Academy.'],
]) {
  publicPages.set(canonicalPath, { canonicalPath, title: label + ' | TRACE Sri Lanka', description });
}
