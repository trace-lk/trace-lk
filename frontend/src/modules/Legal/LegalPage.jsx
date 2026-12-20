import React from 'react';
import { PRIVACY_HREF } from '../../common/navigation';
import termsText from './terms-and-conditions.txt?raw';
import privacyText from './privacy-policy.txt?raw';
import './index.css';

const SUBHEADINGS = new Set([
  'Personal Information',
  'Automatically Collected Information',
  'Cookies and Tracking Technologies',
  'Service Providers',
  'Business Transfers',
  'Legal Requirements',
  'Consent',
]);

function parseDocument(text) {
  const [, updated, ...body] = text.trim().split(/\r?\n/);
  const sections = body.join('\n').trim().split(/(?=^\d+\. )/m).map((section) => {
    const [heading, ...lines] = section.trim().split('\n');
    const blocks = [];

    for (const block of lines.join('\n').trim().split(/\n\s*\n+/)) {
      if (block.startsWith('- ')) {
        const content = block.split('\n').map((line) => line.slice(2));
        const previous = blocks[blocks.length - 1];
        if (previous?.items) previous.items.push(...content);
        else blocks.push({ items: content });
      } else {
        blocks.push({ text: block });
      }
    }

    return { heading, blocks };
  });

  return { updated, sections };
}

const DOCUMENTS = {
  terms: { title: 'Terms and Conditions', ...parseDocument(termsText) },
  privacy: { title: 'Privacy Policy', ...parseDocument(privacyText) },
};

export default function LegalPage({ documentType }) {
  const { title, updated, sections } = DOCUMENTS[documentType];

  return (
    <main className="legal-page" aria-labelledby="legal-title">
        <article className="legal-document">
          <header>
            <h1 id="legal-title">{title}</h1>
            <p className="legal-updated">{updated}</p>
          </header>

          {sections.map(({ heading, blocks }) => (
            <section key={heading}>
              <h2>{heading}</h2>
              {blocks.map(({ text, items }) => {
                if (items) return <ul key={items[0]}>{items.map((item) => <li key={item}>{item}</li>)}</ul>;
                if (SUBHEADINGS.has(text)) return <h3 key={text}>{text}</h3>;
                const privacyLabel = 'Privacy Policy';
                const linkStart = heading === '8. Privacy Policy' ? text.indexOf(privacyLabel) : -1;
                if (linkStart >= 0) {
                  return (
                    <p key={text}>
                      {text.slice(0, linkStart)}
                      <a href={PRIVACY_HREF}>{privacyLabel}</a>
                      {text.slice(linkStart + privacyLabel.length)}
                    </p>
                  );
                }
                return <p key={text}>{text}</p>;
              })}
            </section>
          ))}
      </article>
    </main>
  );
}
