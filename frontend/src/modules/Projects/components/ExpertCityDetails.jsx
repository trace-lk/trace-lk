import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { expertCityOfferings } from '../data/expertCityOfferings';
import { DynamicIcon } from './IconMap';
import { ProjectJumpLinks } from './ProjectJumpLinks';
import './ExpertCityDetails.css';

export function ProjectPhotoHero({ project }) {
  return (
    <h1 className="expert-city-hero">
      <img
        className="expert-city-hero-photo"
        src={project.detailImage || project.image}
        alt={project.slug === 'expert-city' ? 'TRACE Expert City' : project.name}
        decoding="async"
        fetchPriority="high"
      />
    </h1>
  );
}

function OfferingCard({ item: { name, description, href, image, imageFit } }) {
  const Card = href ? 'a' : 'article';

  return (
    <Card className="expert-city-offering" href={href}>
      <img
        className="expert-city-offering-media"
        src={image}
        alt=""
        loading="lazy"
        decoding="async"
        style={{ objectFit: imageFit }}
      />
      <div className="expert-city-offering-copy">
        <h4>{name}{href && <ArrowUpRight size={17} aria-hidden="true" />}</h4>
        <p>{description}</p>
      </div>
    </Card>
  );
}

export function ExpertCityOfferings() {
  return (
    <section className="expert-city-directory" id="expert-city-offerings" aria-labelledby="expert-city-offerings-title" tabIndex={-1}>
      <header className="expert-city-directory-header">
        <h2 id="expert-city-offerings-title">What you can find at Expert City</h2>
        <ProjectJumpLinks label="Explore Expert City services" links={expertCityOfferings} />
      </header>

      <div className="expert-city-groups">
        {expertCityOfferings.map(({ id, title, icon, accent, items }) => (
          <section className="expert-city-group" id={id} aria-labelledby={`${id}-title`} tabIndex={-1} key={id}>
            <header>
              <span className="project-jump-icon" data-accent={accent}><DynamicIcon name={icon} size={23} /></span>
              <h3 id={`${id}-title`}>{title}</h3>
            </header>
            <div className="expert-city-offerings">
              {items.map((item) => <OfferingCard item={item} key={item.name} />)}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
