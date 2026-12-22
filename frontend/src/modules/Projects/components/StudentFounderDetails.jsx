import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ProjectJumpLinks } from './ProjectJumpLinks';
import students from '../assets/uwu-students.jpg';
import campus from '../assets/uwu-campus.jpg';
import './ProjectProgrammes.css';
import './StudentFounderDetails.css';

const programmes = [
  {
    id: 'uva-wellassa-incubator',
    title: 'Uva Wellassa Incubator Programme',
    summary: 'Uva Wellassa University Startup Incubator',
    icon: 'GraduationCap',
    accent: 'gold',
  },
  {
    id: 'japura-incubator',
    title: 'Japura Incubator Programme',
    summary: 'University of Sri Jayewardenepura Incubator',
    icon: 'GraduationCap',
    accent: 'violet',
  },
];

const podcastProgrammes = [
  {
    id: 'young-innovators-podcast',
    title: '1000 Young Innovators',
    summary: 'Youth innovation spotlights and stories',
    icon: 'Lightbulb',
    accent: 'gold',
  },
  {
    id: 'trace-talk',
    title: 'TRACE Talk',
    summary: 'Conversations with founders and industry leaders',
    icon: 'MessageSquare',
    accent: 'violet',
  },
  {
    id: 'real-story',
    title: 'Real Story',
    summary: 'Authentic founder journeys and lessons',
    icon: 'Sparkles',
    accent: 'blue',
  },
  {
    id: 'very-task-podcast',
    title: 'Very Task Podcast',
    summary: 'Practical execution and builder insights',
    icon: 'Users',
    accent: 'teal',
  },
  {
    id: 'neo-venture-podcast',
    title: 'Neo Venture Podcast',
    summary: 'Venture building, scaling, and capital stories',
    icon: 'Rocket',
    accent: 'gold',
  },
];

export function PodcastDetails() {
  return (
    <div className="student-founder project-programmes">
      <ProjectJumpLinks label="Community Podcast series" links={podcastProgrammes} />

      <section id="young-innovators-podcast" className="programme-row" aria-labelledby="podcast-innovators-title" tabIndex={-1}>
        <div>
          <span className="section-label">Series 01 · Youth Innovation</span>
          <h2 id="podcast-innovators-title">1000 Young Innovators</h2>
          <p>Spotlighting young Sri Lankan builders and emerging innovators turning ideas into real solutions with mentorship across the TRACE ecosystem.</p>
        </div>
        <div className="video-card">
          <div className="video-placeholder">YouTube video coming soon.</div>
        </div>
      </section>

      <section id="trace-talk" className="programme-row programme-row--reverse" aria-labelledby="trace-talk-title" tabIndex={-1}>
        <div>
          <span className="section-label">Series 02 · Ecosystem Conversations</span>
          <h2 id="trace-talk-title">TRACE Talk</h2>
          <p>In-depth dialogues with founders, researchers, and technology leaders sharing insights on entrepreneurship, innovation, and building globally competitive ventures from Sri Lanka.</p>
        </div>
        <div className="video-card">
          <div className="video-placeholder">YouTube video coming soon.</div>
        </div>
      </section>

      <section id="real-story" className="programme-row" aria-labelledby="real-story-title" tabIndex={-1}>
        <div>
          <span className="section-label">Series 03 · Founder Journeys</span>
          <h2 id="real-story-title">Real Story</h2>
          <p>Candid conversations exploring the real challenges, breakthroughs, and milestones behind Sri Lanka’s technology startups and community builders.</p>
        </div>
        <div className="video-card">
          <div className="video-placeholder">YouTube video coming soon.</div>
        </div>
      </section>

      <section id="very-task-podcast" className="programme-row programme-row--reverse" aria-labelledby="very-task-title" tabIndex={-1}>
        <div>
          <span className="section-label">Series 04 · Builder Playbooks</span>
          <h2 id="very-task-title">Very Task Podcast</h2>
          <p>Focused discussions on product execution, engineering craft, and the day-to-day realities of shipping impactful solutions.</p>
        </div>
        <div className="video-card">
          <div className="video-placeholder">YouTube video coming soon.</div>
        </div>
      </section>

      <section id="neo-venture-podcast" className="programme-row" aria-labelledby="neo-venture-podcast-title" tabIndex={-1}>
        <div>
          <span className="section-label">Series 05 · Venture &amp; Scale</span>
          <h2 id="neo-venture-podcast-title">Neo Venture Podcast</h2>
          <p>Stories from venture founders, mentors, and investors on validating ideas, raising capital, and scaling startups regionally and globally.</p>
        </div>
        <div className="video-card">
          <div className="video-placeholder">YouTube video coming soon.</div>
        </div>
      </section>
    </div>
  );
}

export function StudentFounderDetails() {
  return (
    <div className="student-founder project-programmes">
      <ProjectJumpLinks label="Unicorn programmes" links={programmes} />

      <section id="uva-wellassa-incubator" aria-labelledby="uwu-incubator-title" tabIndex={-1}>
        <div className="programme-row">
          <div>
            <span className="section-label">University Startup Incubator Programme</span>
            <h2 id="uwu-incubator-title">Uva Wellassa Incubator Programme</h2>
            <p>At Uva Wellassa University in Badulla, the programme gives students a place to develop ideas alongside other founders. Through the UWU–TRACE partnership, students can meet mentors and explore how their research could become a business.</p>
            <a href="/blog/trace-and-uva-wellassa-university-join-forces">
              Read about the partnership <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </div>
          <img src={campus} width="960" height="623" alt="Uva Wellassa University campus in Badulla" loading="lazy" />
        </div>
        <article className="programme-row programme-row--reverse founder-campus">
          <div>
            <span className="section-label">University Startup Incubator Network</span>
            <h3>Student Innovation &amp; Prototyping</h3>
            <p>The USI Network connects university incubators across Sri Lanka with mentors and entrepreneurs at TRACE. Students can test an idea with potential customers, build a prototype and get advice as they prepare to launch a startup.</p>
          </div>
          <img src={students} width="520" height="378" alt="Uva Wellassa students working together on a laptop" loading="lazy" />
        </article>
        <small className="founder-credit">Photos courtesy of <a href="https://www.uwu.ac.lk/">Uva Wellassa University</a></small>
      </section>

      <section id="japura-incubator" className="programme-row" aria-labelledby="japura-incubator-title" tabIndex={-1}>
        <div>
          <span className="section-label">University Startup Incubator Programme</span>
          <h2 id="japura-incubator-title">Japura Incubator Programme</h2>
          <p>Partnering with the University of Sri Jayewardenepura to nurture student entrepreneurs, support early-stage startup teams, and connect campus innovators with TRACE mentors and industry partners.</p>
        </div>
      </section>
    </div>
  );
}
