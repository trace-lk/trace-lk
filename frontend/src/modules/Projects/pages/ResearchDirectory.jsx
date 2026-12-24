import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';

export function ResearchDirectory() {
  useEffect(() => {
    document.title = 'TRACE Research Directory | TRACE Sri Lanka';
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <main className="details-page">
      <div className="container">
        <div className="details-topbar">
          <Link to="/projects/research-plus#research-directory" className="back-btn">
            <ArrowLeft size={16} aria-hidden="true" /> Back to Research Plus
          </Link>
        </div>
        <section className="about-grid" aria-labelledby="directory-title">
          <div>
            <h1 id="directory-title" className="section-heading">TRACE Research Directory</h1>
            <div className="about-heading-accent" aria-hidden="true" />
          </div>
          <div className="about-copy">
            <p>The directory is coming soon. For research enquiries, contact the Research Plus team.</p>
            <div>
              <a className="apply-now-btn" href="mailto:projects@trace.lk">
                <Mail size={18} aria-hidden="true" /> projects@trace.lk
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
