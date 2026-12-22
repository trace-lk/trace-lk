import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ProjectDetails } from '../components/ProjectDetails';
import { allProjects as staticProjects, mergeProjects, projectSlug } from '../data/projects';
import { cachedFetchJson } from '../../../common/apiCache';

export function ProjectPage() {
  const { slug } = useParams();
  const [projectsList, setProjectsList] = useState(staticProjects);

  useEffect(() => {
    if (slug === 'innovation-academy') {
      window.location.replace('/innovation-academy');
    }
  }, [slug]);

  useEffect(() => {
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
  }, []);

  const project = projectsList.find((item) => item.slug === projectSlug(slug));

  useEffect(() => {
    const section = document.getElementById(window.location.hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [slug]);

  useEffect(() => {
    document.title = project
      ? `${project.name} | TRACE Sri Lanka`
      : 'Project Not Found | TRACE Sri Lanka';
  }, [project]);

  return <ProjectDetails project={project} />;
}

