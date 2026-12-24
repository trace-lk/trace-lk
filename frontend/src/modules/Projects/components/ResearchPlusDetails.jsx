import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Mail, Phone } from 'lucide-react';
import { ProjectJumpLinks } from './ProjectJumpLinks';
import workshopPhoto from '../assets/research-team-workshop.jpg';
import universityRepsPhoto from '../assets/innovation-university-representatives.jpg';
import './ProjectProgrammes.css';
import './ResearchPlusDetails.css';

const links = [
  { id: 'rd-grant', title: 'R&D Grants', summary: 'Funding and eligibility', icon: 'FlaskConical', accent: 'blue' },
  { id: 'university-representatives', title: 'Innovation University Representatives', summary: 'Connect your campus with TRACE', icon: 'GraduationCap', accent: 'violet' },
];

export function ResearchPlusDetails() {
  return (
    <div className="project-programmes research-plus">
      <div className="research-navigation">
        <Link id="research-directory" to="/projects/research-directory" className="research-directory-link">
          <span>TRACE Research Directory</span>
          <ArrowUpRight aria-hidden="true" />
        </Link>
        <ProjectJumpLinks label="Explore Research Plus" links={links} />
      </div>

      <section id="rd-grant" aria-labelledby="grant-title" tabIndex={-1}>
        <div className="programme-row">
          <div>
            <span className="section-label">Research funding</span>
            <h2 id="grant-title">{links[0].title}</h2>
            <p>Through the TRACE R&D Grants Programme, eligible applicants can receive funding of up to LKR 50,000 to support their innovative research projects. The programme aims to encourage innovation, empower researchers, and help transform creative ideas into practical solutions through financial support.</p>
            <p>Over 3–6 months, teams meet mentors, industry specialists and potential investors. TRACE reviews each team’s progress against agreed milestones.</p>
            <p><strong>Who can apply?</strong> University undergraduates, academic staff, independent researchers, startups and innovators. TRACE gives priority to projects already underway and close to demonstrating a proof of concept (PoC).</p>
            <p>Applications for the 2026 cohort of the TRACE R&D Grants Programme are now officially closed.</p>
            <a className="research-grant-link" href="#research-contact">
              Ask about future grants <ArrowDown size={18} aria-hidden="true" />
            </a>
          </div>
          <img
            src={workshopPhoto}
            width="4080"
            height="3060"
            alt="Workshop participants discussing their projects around a table with laptops"
            loading="lazy"
            decoding="async"
          />
        </div>
      </section>

      <section id="university-representatives" className="programme-row programme-row--reverse" aria-labelledby="representatives-title" tabIndex={-1}>
        <div>
          <span className="section-label">On campus</span>
          <h2 id="representatives-title">{links[1].title}</h2>
          <p>Student representatives find promising research on their campuses and introduce the researchers to TRACE. They help teams learn about funding and mentoring opportunities.</p>
          <p>Representatives develop leadership skills and gain recognition for their work. They may also receive performance allowances and priority consideration for future internships.</p>
        </div>
        <img
          src={universityRepsPhoto}
          alt="TRACE Innovation University Representatives group photo holding certificates"
          loading="lazy"
          decoding="async"
        />
      </section>

      <section id="research-contact" className="research-contact" aria-labelledby="research-contact-title" tabIndex={-1}>
        <h2 id="research-contact-title">Contact Research Plus</h2>
        <a href="mailto:projects@trace.lk"><Mail size={19} aria-hidden="true" />projects@trace.lk</a>
        <a href="tel:+94701810494"><Phone size={19} aria-hidden="true" />070 181 0494</a>
      </section>
    </div>
  );
}
