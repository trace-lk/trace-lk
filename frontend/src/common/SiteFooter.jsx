import React from 'react';
import { PRIVACY_HREF, TERMS_HREF, navigateTo, shouldHandleSpaClick } from './navigation';
import traceLogo from '../../../TRACE_Complete_Branding/assets/logos/svg/trace-logo-white.svg';
import './trace-footer.css';

const DEFAULT_EXPLORE_LINKS = [
  { label: 'About Us', href: '/about' },
  { label: 'Projects', href: '/projects' },
  { label: 'Innovation Academy', href: '/innovation-academy' },
  { label: 'Events & Spaces', href: '/events' },
  { label: 'Community', href: '/community' },
  { label: 'Blog & News', href: '/blog' },
];

const SOCIAL_LINKS = [
  { label: 'Facebook', icon: 'facebook-f', href: 'https://www.facebook.com/TRACE.SL.info' },
  { label: 'Twitter', icon: 'twitter', href: 'https://twitter.com/trace_srilanka' },
  { label: 'Instagram', icon: 'instagram', href: 'https://www.instagram.com/trace_srilanka/' },
  { label: 'LinkedIn', icon: 'linkedin-in', href: 'https://www.linkedin.com/company/trace-sri-lanka/' },
];

const DEFAULT_PHONES = [
  { label: '+94 70 670 6791', href: 'tel:+94 70 670 6791' },
];

const handleSpaAnchor = (event, href) => {
  if (shouldHandleSpaClick(event, href)) {
    event.preventDefault();
    navigateTo(href);
  }
};

const DEFAULT_BOTTOM_LINKS = (
  <>
    <a href={TERMS_HREF} onClick={(event) => handleSpaAnchor(event, TERMS_HREF)}>Terms and Conditions</a>
    <a href={PRIVACY_HREF} onClick={(event) => handleSpaAnchor(event, PRIVACY_HREF)}>Privacy Policy</a>
  </>
);

export default function SiteFooter({
  id = 'contact',
  description = 'TRACE Sri Lanka is the country’s largest innovation ecosystem, connecting entrepreneurs, startups, corporates and partners from TRACE Expert City.',
  linkTitle = 'Explore',
  links = DEFAULT_EXPLORE_LINKS,
  children,
  bottomLinks = DEFAULT_BOTTOM_LINKS,
  copyrightNote,
  phoneNumbers = DEFAULT_PHONES,
  onLinkClick,
}) {
  return (
    <footer id={id} className="trace-brand-footer trace-footer">
      <div className="trace-footer__inner">
        <div className="trace-footer__columns">
          <div>
            <img src={traceLogo} width="112" height="66" alt="TRACE Sri Lanka" className="trace-footer__logo" loading="lazy" decoding="async" />
            <p className="trace-footer__description">The future is you. {description}</p>
          </div>

          <div>
            <h2 className="trace-footer__heading">Contact</h2>
            <address className="trace-footer__contact">
              <strong></strong>
              <span>Bay 07, TRACE Expert City, Maradana Road,</span>
              <span>Colombo 10, Sri Lanka.</span>
              <div className="trace-footer__phones">
                {phoneNumbers.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
              </div>
              <a href="mailto:connect@trace.lk">connect@trace.lk</a>
            </address>
          </div>

          <nav aria-label={linkTitle}>
            <h2 className="trace-footer__heading">{linkTitle}</h2>
            <ul className="trace-footer__links">
              {children ?? links.map(({ href, label, to }) => (
                <li key={href}>
                  <a
                    href={href}
                    onClick={(event) => {
                      if (onLinkClick) {
                        onLinkClick(event, to || href);
                      }
                      handleSpaAnchor(event, href);
                    }}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="trace-footer__social">
          <span>Follow Us</span>
          <div className="trace-footer__icons">
            {SOCIAL_LINKS.map(({ label, icon, href }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`TRACE Sri Lanka on ${label}`}>
                <i className={`fa-brands fa-${icon}`} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div className="trace-footer__bottom">
          <p>© {new Date().getFullYear()} TRACE Sri Lanka{copyrightNote ? ` ${copyrightNote}` : ''}. All rights reserved. · <a href="https://www.trace.lk">www.trace.lk</a></p>
          {bottomLinks && <div className="trace-footer__bottom-links">{bottomLinks}</div>}
        </div>
      </div>
    </footer>
  );
}
