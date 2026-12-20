import { useState } from 'react';
import { getInitials, getMonogramTheme } from './startupHelpers.js';

export function StartupLogo({ logo, companyName }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(logo) && !imgFailed;

  if (showImage) {
    return (
      <div className="startup-logo startup-logo--image" aria-hidden="true">
        <img
          src={logo}
          alt={`${companyName} logo`}
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  const initials = getInitials(companyName);
  const theme = getMonogramTheme(companyName);

  return (
    <div
      className="startup-logo startup-logo--monogram"
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
        borderColor: theme.border,
      }}
      aria-hidden="true"
    >
      <span>{initials}</span>
    </div>
  );
}
