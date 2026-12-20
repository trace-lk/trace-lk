import React from 'react';
import { formatImageUrl } from '../../utils/imageUrl';
import './ProgramCover.css';

export default function ProgramCover({ as: Element = 'div', image, className = '', priority = false, children }) {
  const source = image?.trim();

  return (
    <Element className={`academy-program-cover ${className}`}>
      {source && (
        <img
          key={source}
          className="academy-program-cover__image"
          src={formatImageUrl(source)}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={(event) => { event.currentTarget.hidden = true; }}
        />
      )}
      {children}
    </Element>
  );
}
