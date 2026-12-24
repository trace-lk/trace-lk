import React, { useEffect, useMemo, useState } from 'react';
import { ProjectHeader } from '../components/ProjectHeader';
import { ProjectCard } from '../components/ProjectCard';
import {
  projects as staticProjects,
  acceleratorProjects,
  grantInvestmentProjects,
  mergeProjects,
} from '../data/projects';
import { cachedFetchJson } from '../../../common/apiCache';

const MODE_CONFIG = {
  projects: {
    documentTitle: 'Our Projects | TRACE Sri Lanka',
    title: 'Our',
    accentTitle: 'Projects',
    subtitle: 'Discover the projects, driving innovation and entrepreneurship through TRACE Sri Lanka.',
    searchPlaceholder: 'Search projects by name, sector, or keyword...',
    itemNoun: 'projects',
    projects: staticProjects,
    fetchDynamic: true,
    showFilters: true,
  },
  accelerator: {
    documentTitle: 'Incubators & Accelerators | TRACE Sri Lanka',
    title: 'Incubators &',
    accentTitle: 'Accelerators',
    subtitle:
      'Empowering startups and early-stage ventures across Sri Lanka through Neo Ventures, Unicorns, and BREAD Center.',
    searchPlaceholder: 'Search programmes by name or keyword...',
    itemNoun: 'programmes',
    projects: acceleratorProjects,
    fetchDynamic: false,
    showFilters: false,
  },
  'grant-investment': {
    documentTitle: 'Grants & Investments | TRACE Sri Lanka',
    title: 'Grants &',
    accentTitle: 'Investments',
    subtitle:
      'Fueling innovation and research commercialization through Angel X and Research Plus.',
    searchPlaceholder: 'Search programmes by name or keyword...',
    itemNoun: 'programmes',
    projects: grantInvestmentProjects,
    fetchDynamic: false,
    showFilters: false,
  },
};

export function Home({ mode = 'projects' }) {
  const config = MODE_CONFIG[mode] || MODE_CONFIG.projects;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [projectsList, setProjectsList] = useState(() => config.projects);

  useEffect(() => {
    document.title = config.documentTitle;
    setSearchQuery('');
    setSelectedCategory('All');
    setProjectsList(config.projects);
    if (!config.fetchDynamic) return;

    cachedFetchJson('/api/settings/content/projects', { ttlMs: 120000 })
      .then((res) => {
        if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
          const merged = mergeProjects(res.data);
          const mergedSlugs = new Set(merged.map((m) => m.slug));
          const extras = staticProjects.filter((p) => !mergedSlugs.has(p.slug));
          setProjectsList([...merged, ...extras]);
        }
      })
      .catch(() => {});
  }, [config]);

  const categories = useMemo(() => {
    const counts = new Map();
    projectsList.forEach((project) => {
      const cat = project.category?.trim();
      if (cat) {
        counts.set(cat, (counts.get(cat) || 0) + 1);
      }
    });
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [projectsList]);

  const filteredProjects = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return projectsList.filter((project) => {
      const matchesCategory =
        selectedCategory === 'All' || project.category === selectedCategory;
      if (!matchesCategory) return false;

      if (!normalizedQuery) return true;

      return (
        project.name.toLowerCase().includes(normalizedQuery) ||
        project.shortDescription.toLowerCase().includes(normalizedQuery) ||
        project.category.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [searchQuery, selectedCategory, projectsList]);

  const handleReset = () => {
    setSearchQuery('');
    setSelectedCategory('All');
  };

  return (
    <>
      <ProjectHeader
        title={config.title}
        accentTitle={config.accentTitle}
        subtitle={config.subtitle}
        searchPlaceholder={config.searchPlaceholder}
        itemNoun={config.itemNoun}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        categories={categories}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        showFilters={config.showFilters}
        totalCount={projectsList.length}
        filteredCount={filteredProjects.length}
      />

      <main className="projects-section">
        <div className="container">
          {filteredProjects.length > 0 ? (
            <div className="projects-grid">
              {filteredProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No matching projects found</h3>
              <p>Try adjusting your search keyword.</p>
              <button type="button" className="btn-primary" onClick={handleReset}>
                Show All Projects
              </button>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
