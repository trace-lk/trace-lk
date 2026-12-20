import React from 'react';
import traceLogo from '../../../../../TRACE_Complete_Branding/assets/logos/svg/trace-logo-gradient.svg';

export function TraceLogo({ className = '' }) {
  return (
    <a href="https://www.trace.lk/" className={`inline-flex items-center group ${className}`}>
      <img
        src={traceLogo}
        alt="TRACE Sri Lanka"
        width={96}
        height={57}
        decoding="async"
        className="w-24 h-auto object-contain transition-opacity group-hover:opacity-90"
      />
    </a>
  );
}

export function HeroCampusVisual() {
  return (
    <img
      src="/about-us/hero.jpeg"
      alt="TRACE Expert City heritage campus in Maradana, Colombo 10"
      fetchPriority="high"
      decoding="async"
      className="w-full h-full object-cover object-center"
    />
  );
}

export function PillarVisual({ image, title }) {
  return (
    <img
      src={image}
      alt={title}
      loading="lazy"
      decoding="async"
      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
    />
  );
}

export function ImpactCampusVisual() {
  return (
    <img
      src="/about-us/Trace.png"
      alt="TRACE Expert City brick entrance wall"
      loading="lazy"
      decoding="async"
      className="w-full h-full object-cover object-center"
    />
  );
}

export function MemberAvatar({ name, image, initials, size = 'md' }) {
  const [failed, setFailed] = React.useState(false);
  const sizeClass = size === 'lg' ? 'w-32 h-32 mb-4' : 'w-28 h-28 sm:w-32 sm:h-32 mb-3.5';

  if (image && !failed) {
    return (
      <div
        className={`${sizeClass} rounded-xl mx-auto bg-trace-surface ring-2 ring-slate-100 group-hover:ring-trace-iris-light overflow-hidden shadow-md transition-all duration-200`}
      >
        <img
          src={image}
          alt={name || initials}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-xl mx-auto bg-trace-surface text-trace-copy border border-trace-line flex items-center justify-center`}
    >
      <span className="text-sm font-bold text-trace-copy">{initials}</span>
    </div>
  );
}

