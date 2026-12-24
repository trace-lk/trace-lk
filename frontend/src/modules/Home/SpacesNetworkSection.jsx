import React, { useId, useRef } from 'react';
import { Building2, MapPinned, Rocket, UsersRound, X, ZoomIn } from 'lucide-react';
import traceSpacesMap from './assets/trace-spaces-map.jpg';
import './SpacesNetworkSection.css';

const MAP_DESCRIPTION = 'TRACE Spaces innovation hubs across Sri Lanka';

const SPACES_FEATURES = [
  {
    title: 'Connect with Community',
    description: 'Connect with founders, creators, and innovators. Build meaningful relationships, exchange ideas, and grow through collaboration.',
    Icon: UsersRound,
    theme: 'community',
  },
  {
    title: 'Access to Versatile Spaces',
    description: 'Dynamic and creative event spaces, co-working spaces, meeting rooms, and flexible workspaces designed for high performance.',
    Icon: Building2,
    theme: 'spaces',
  },
  {
    title: 'Accelerate Startups & Growth Startups',
    description: 'Exposure to a fast-growing skill pool, access to national and international opportunities, pitch to investors, and scale innovative startups nationwide.',
    Icon: Rocket,
    theme: 'startups',
  },
];

export default function SpacesNetworkSection({ showMap = true }) {
  const sectionTitleId = useId();
  const dialogTitleId = useId();
  const dialogRef = useRef(null);

  return (
    <section className="trace-spaces-network" aria-labelledby={sectionTitleId}>
      <div className="spaces-network-content">
        <div className="spaces-network-heading">
          <h2 id={sectionTitleId}>Island Wide Spaces Network</h2>
          <p>Empowering Sri Lanka’s technology, startup, and innovation ecosystem through connected regional spaces and events.</p>
        </div>

        <div className="spaces-network-grid" data-show-map={showMap}>
          {showMap && <div id="locations" className="trace-map-card">
            <div className="trace-map-badge-row">
              <h3 className="trace-network-pill">
                <MapPinned size={16} aria-hidden="true" /> Island Wide Network
              </h3>
              <span className="trace-hubs-count">15+ Innovation Hubs</span>
            </div>

            <button
              type="button"
              className="trace-map-preview"
              aria-haspopup="dialog"
              aria-label="Zoom in on the TRACE Spaces map"
              onClick={() => dialogRef.current?.showModal()}
            >
              <img src={traceSpacesMap} alt={MAP_DESCRIPTION} width="723" height="1024" loading="lazy" decoding="async" />
              <span className="trace-map-zoom-hint">
                <ZoomIn size={16} aria-hidden="true" /> Zoom map
              </span>
            </button>

            <div className="trace-map-footer">
              <p className="trace-map-title">CONNECT &bull; COLLABORATE &bull; INNOVATE</p>
              <p className="trace-map-subtitle">
                Colombo &bull; Kandy &bull; Jaffna &bull; Kurunegala &bull; Makandura &bull; Ratnapura &bull; Batticaloa &bull; Southern &amp; Uva
              </p>
            </div>
          </div>}

          <div className="spaces-network-features">
            {SPACES_FEATURES.map(({ title, description, Icon, theme }) => (
              <article className="spaces-network-feature" data-theme={theme} key={title}>
                <span className="spaces-network-feature-icon" aria-hidden="true">
                  <Icon size={24} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {showMap && <dialog
        className="trace-map-dialog"
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="trace-map-dialog-header">
          <h2 id={dialogTitleId}>TRACE Spaces Island Wide Network</h2>
          <button type="button" aria-label="Close map" onClick={() => dialogRef.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="trace-map-dialog-body">
          <img src={traceSpacesMap} alt={MAP_DESCRIPTION} width="723" height="1024" loading="lazy" decoding="async" />
        </div>
      </dialog>}
    </section>
  );
}
