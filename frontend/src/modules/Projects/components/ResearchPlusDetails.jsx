import React from 'react';
import { ArrowDown, Mail, Phone } from 'lucide-react';
import { ProjectJumpLinks } from './ProjectJumpLinks';
// Unsplash sources: https://unsplash.com/photos/K0aM-ztA76Q and https://unsplash.com/photos/LCwo5opgr9M
import leadershipPhoto from '../assets/research-leadership.jpg';
import universityPhoto from '../assets/research-university-representatives.jpg';
import './ProjectProgrammes.css';
import './ResearchPlusDetails.css';

const links = [
  { id: 'rd-grant', title: 'R&D Grant', summary: 'Funding and eligibility', icon: 'FlaskConical', accent: 'blue' },
  { id: 'leadership', title: 'Leadership & Innovation', summary: 'Skills for research teams', icon: 'Lightbulb', accent: 'gold' },
  { id: 'university-representatives', title: 'University Representatives', summary: 'Connect your campus with TRACE', icon: 'GraduationCap', accent: 'violet' },
  { id: 'research-process', title: 'How it works', summary: 'From research to market', icon: 'Compass', accent: 'teal' },
];

const steps = [
  ['Identify a project', 'Researchers identify a problem and explain how their work could solve it.'],
  ['Apply for review', 'TRACE evaluates the proposal and the progress the team has made.'],
  ['Funding & mentoring', 'Selected teams receive a grant and agree on milestones with their mentors.'],
  ['Build a prototype', 'Teams build a working version of their solution and test it with potential users.'],
  ['Commercialisation', 'Industry partners help teams explore how to reach customers and bring the solution to market.'],
];

export function ResearchPlusDetails() {
  return (
    <div className="project-programmes research-plus">
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '28px' }}>
        <a
          href="#research-directory"
          onClick={(e) => e.preventDefault()}
          className="btn-primary"
          style={{
            backgroundColor: '#2563eb',
            color: '#ffffff',
            padding: '12px 28px',
            borderRadius: '999px',
            fontWeight: 600,
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          TRACE Research Directory
        </a>
      </div>

      <ProjectJumpLinks label="Explore Research Plus" links={links} />

      <section id="rd-grant" className="programme-row" aria-labelledby="grant-title" tabIndex={-1}>
        <div>
          <span className="section-label">Research funding</span>
          <h2 id="grant-title">Research &amp; Development Grant</h2>
          <p>TRACE funds applied research and reviews each team’s progress against agreed milestones over <strong>3–6 months</strong>. Teams also meet mentors, industry specialists and potential investors.</p>
          <p><strong>Who can apply?</strong> University undergraduates, academic staff, independent researchers, startups and innovators. TRACE gives priority to projects already underway and close to demonstrating a proof of concept (PoC).</p>
        </div>
        <aside className="research-grant" aria-label="2026 grant information">
          <span>Up to</span>
          <strong>LKR 500,000</strong>
          <span>per selected project</span>
          <dl>
            <div><dt>Projects funded in 2025</dt><dd>7</dd></div>
            <div><dt>2026 funding target</dt><dd>Up to 30 projects</dd></div>
          </dl>
          <div>Applications closed on <time dateTime="2026-12-14">14 December 2026</time> after an extension.</div>
          <a href="#research-contact">
            Ask about future grants <ArrowDown size={18} aria-hidden="true" />
          </a>
        </aside>
      </section>

      <section id="leadership" className="programme-row programme-row--reverse" aria-labelledby="leadership-title" tabIndex={-1}>
        <div>
          <span className="section-label">Skills for researchers</span>
          <h2 id="leadership-title">Leadership &amp; Innovation Skills Development</h2>
          <p>Research Plus helps researchers lead a team, communicate their findings and decide which ideas to test first.</p>
          <p>Entrepreneurship training helps them identify who could benefit from their research and explore what it would take to turn a prototype into a product or service.</p>
        </div>
        <img
          src={leadershipPhoto}
          width="1240"
          height="800"
          alt="A workshop facilitator presenting ideas to a team at a whiteboard"
          loading="lazy"
        />
      </section>

      <section id="university-representatives" className="programme-row" aria-labelledby="representatives-title" tabIndex={-1}>
        <div>
          <span className="section-label">On campus</span>
          <h2 id="representatives-title">University Representative Programme</h2>
          <p>Student representatives find promising research on their campuses and introduce the researchers to TRACE. They help teams learn about funding and mentoring opportunities.</p>
          <p>Representatives develop leadership skills and gain recognition for their work. They may also receive performance allowances and priority consideration for future internships.</p>
        </div>
        <img
          src={universityPhoto}
          width="1240"
          height="800"
          alt="University students gathered around a desk working on a group project"
          loading="lazy"
        />
      </section>

      <section id="research-process" className="research-process" aria-labelledby="process-title" tabIndex={-1}>
        <span className="section-label">How it works</span>
        <h2 className="section-heading" id="process-title">From research to market</h2>
        <p>A typical project might follow these five steps.</p>
        <ol>
          {steps.map(([title, description]) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="research-contact" className="research-contact" aria-labelledby="research-contact-title" tabIndex={-1}>
        <h2 id="research-contact-title">Contact Research Plus</h2>
        <a href="mailto:projects@trace.lk"><Mail size={19} aria-hidden="true" />projects@trace.lk</a>
        <a href="tel:+94701810494"><Phone size={19} aria-hidden="true" />070 181 0494</a>
      </section>
    </div>
  );
}
