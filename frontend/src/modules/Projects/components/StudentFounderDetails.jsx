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

const PODCAST_SERIES = [
  {
    id: 'young-innovators-podcast',
    headingId: 'podcast-innovators-title',
    label: 'Series 01 · Youth Innovation',
    title: '1000 Young Innovators',
    description:
      'Spotlighting young Sri Lankan builders and emerging innovators turning ideas into real solutions with mentorship across the TRACE ecosystem.',
    videoId: 'DcrhwThO4HE',
    reverse: false,
  },
  {
    id: 'trace-talk',
    headingId: 'trace-talk-title',
    label: 'Series 02 · Ecosystem Conversations',
    title: 'TRACE Talk',
    description:
      'In-depth dialogues with founders, researchers, and technology leaders sharing insights on entrepreneurship, innovation, and building globally competitive ventures from Sri Lanka.',
    videoId: 'Pyhlo2dGBtI',
    reverse: true,
  },
  {
    id: 'real-story',
    headingId: 'real-story-title',
    label: 'Series 03 · Founder Journeys',
    title: 'Real Story',
    description:
      'Candid conversations exploring the real challenges, breakthroughs, and milestones behind Sri Lanka’s technology startups and community builders.',
    videoId: '5FAnXVhFZ28',
    reverse: false,
  },
  {
    id: 'very-task-podcast',
    headingId: 'very-task-title',
    label: 'Series 04 · Builder Playbooks',
    title: 'Very Task Podcast',
    description:
      'Focused discussions on product execution, engineering craft, and the day-to-day realities of shipping impactful solutions.',
    videoId: '8nhyHnwxH7g',
    reverse: true,
  },
  {
    id: 'neo-venture-podcast',
    headingId: 'neo-venture-podcast-title',
    label: 'Series 05 · Venture & Scale',
    title: 'Neo Venture Podcast',
    description:
      'Stories from venture founders, mentors, and investors on validating ideas, raising capital, and scaling startups regionally and globally.',
    videoId: 'Xi8He6Zl-Vg',
    reverse: false,
  },
];

export function PodcastDetails() {
  return (
    <div className="student-founder project-programmes podcast-programmes">
      <ProjectJumpLinks label="Community Podcast series" links={podcastProgrammes} />

      {PODCAST_SERIES.map((series) => (
        <section
          key={series.id}
          id={series.id}
          className={`programme-row${series.reverse ? ' programme-row--reverse' : ''}`}
          aria-labelledby={series.headingId}
          tabIndex={-1}
        >
          <div>
            <span className="section-label">{series.label}</span>
            <h2 id={series.headingId}>{series.title}</h2>
            <p>{series.description}</p>
            <a
              href={`https://www.youtube.com/watch?v=${series.videoId}`}
              target="_blank"
              rel="noreferrer"
              className="podcast-more-link"
            >
              More videos on YouTube <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>
          <div className="podcast-video-card">
            <iframe
              src={`https://www.youtube.com/embed/${series.videoId}?rel=0`}
              title={series.title}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </section>
      ))}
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
