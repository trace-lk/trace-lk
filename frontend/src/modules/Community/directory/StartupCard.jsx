import { ExternalLink, Mail, Award, Layers } from 'lucide-react';
import { StartupLogo } from './StartupLogo.jsx';

export function StartupCard({ startup }) {
  const {
    companyName,
    logo,
    domains = [],
    subDomain,
    businessStage,
    website,
    angelXAlumni,
  } = startup;

  return (
    <article className="startup-card">
      <div className="startup-card__header">
        <StartupLogo logo={logo} companyName={companyName} />
        <div className="startup-card__title-block">
          <h2 className="startup-card__name">{companyName}</h2>
          <div className="startup-card__meta-badges">
            {angelXAlumni && (
              <span className="meta-badge meta-badge--alumni">
                <Award size={12} aria-hidden="true" />
                <span>Angel X Alumni</span>
              </span>
            )}
            {businessStage && (
              <span className="meta-badge meta-badge--stage">
                <Layers size={12} aria-hidden="true" />
                <span>{businessStage}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="startup-card__domains">
        {domains.length > 0 ? (
          <>
            {domains.map((domain) => (
              <span key={domain} className="domain-tag">
                {domain}
              </span>
            ))}
            {subDomain && (
              <span className="domain-tag domain-tag--sub">
                {subDomain}
              </span>
            )}
          </>
        ) : (
          <span className="domain-tag domain-tag--muted">TRACE Ecosystem Member</span>
        )}
      </div>

      <div className="startup-card__footer">
        <a
          href={`/contact?startup=${encodeURIComponent(companyName)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-contact"
        >
          <Mail size={15} aria-hidden="true" />
          <span>Request More Details</span>
        </a>

        {website && (
          <a
            href={website}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-website"
            aria-label={`Visit ${companyName} website`}
            title={`Visit ${website}`}
          >
            <ExternalLink size={16} aria-hidden="true" />
            <span>Website</span>
          </a>
        )}
      </div>
    </article>
  );
}
