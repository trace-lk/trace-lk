import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function ProjectCard({ project }) {
  const cardContent = (
    <>
      <div className="project-card-media">
        {project.image ? (
          <img
            src={project.image}
            alt={project.name}
            className="project-card-img"
            style={project.imagePosition ? { objectPosition: project.imagePosition } : undefined}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="project-card-empty-media" aria-hidden="true">
            <span>{project.name}</span>
          </div>
        )}
        <div className="project-card-overlay" />
        <span className="project-card-badge">{project.category}</span>
      </div>

      <div className="project-card-body">
        <h2 className="project-card-title">{project.name}</h2>
        <p className="project-card-desc">{project.shortDescription}</p>

        <div className="project-card-footer">
          <span className="view-project-link">
            <span>View Projects</span>
            <ArrowRight size={17} className="view-project-arrow" aria-hidden="true" />
          </span>
        </div>
      </div>
    </>
  );

  const targetHref = project.href || (project.slug === 'innovation-academy' ? '/innovation-academy' : '');

  if (targetHref) {
    return (
      <a
        href={targetHref}
        className="project-card"
        aria-label={`View ${project.name}`}
      >
        {cardContent}
      </a>
    );
  }

  if (project.externalUrl) {
    return (
      <a
        href={project.externalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="project-card"
        aria-label={`View ${project.name}`}
      >
        {cardContent}
      </a>
    );
  }

  return (
    <Link to={`/projects/${project.slug}`} className="project-card" aria-label={`View ${project.name}`}>
      {cardContent}
    </Link>
  );
}

