import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ProjectJumpLinks } from './ProjectJumpLinks';
import uwuCampus from '../assets/uwu-campus.jpg';
import japuraCampus from '../assets/japura-campus.jpg';
import './ProjectProgrammes.css';
import './StudentFounderDetails.css';

const programmes = [
  {
    id: 'uva-wellassa-incubator',
    title: 'Uva Wellassa University',
    summary: 'Startup Incubator Programme',
    icon: 'GraduationCap',
    accent: 'gold',
  },
  {
    id: 'japura-incubator',
    title: 'University of Sri Jayewardenepura',
    summary: 'Startup Incubator Programme',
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
    title: 'TRACE Talks',
    summary: 'Conversations with founders and industry leaders',
    icon: 'MessageSquare',
    accent: 'violet',
  },
  {
    id: 'real-story',
    title: 'Real Stories',
    summary: 'Authentic founder journeys and lessons',
    icon: 'Sparkles',
    accent: 'blue',
  },
  {
    id: 'very-task-podcast',
    title: 'Veritas Task Podcast',
    summary: 'Practical execution and builder insights',
    icon: 'Users',
    accent: 'teal',
  },
  {
    id: 'neo-venture-podcast',
    title: 'Neo Ventures Podcast',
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
    title: 'TRACE Talks',
    description:
      'In-depth dialogues with founders, researchers, and technology leaders sharing insights on entrepreneurship, innovation, and building globally competitive ventures from Sri Lanka.',
    videoId: 'Pyhlo2dGBtI',
    reverse: true,
  },
  {
    id: 'real-story',
    headingId: 'real-story-title',
    label: 'Series 03 · Founder Journeys',
    title: 'Real Stories',
    description:
      'Candid conversations exploring the real challenges, breakthroughs, and milestones behind Sri Lanka’s technology startups and community builders.',
    videoId: '5FAnXVhFZ28',
    reverse: false,
  },
  {
    id: 'very-task-podcast',
    headingId: 'very-task-title',
    label: 'Series 04 · Builder Playbooks',
    title: 'Veritas Task Podcast',
    description:
      'Focused discussions on product execution, engineering craft, and the day-to-day realities of shipping impactful solutions.',
    videoId: '8nhyHnwxH7g',
    reverse: true,
  },
  {
    id: 'neo-venture-podcast',
    headingId: 'neo-venture-podcast-title',
    label: 'Series 05 · Venture & Scale',
    title: 'Neo Ventures Podcast',
    description:
      'Stories from venture founders, mentors, and investors on validating ideas, raising capital, and scaling startups regionally and globally.',
    videoId: 'Xi8He6Zl-Vg',
    reverse: false,
  },
];

export function PodcastDetails() {
  return (
    <div className="student-founder project-programmes podcast-programmes">
      <ProjectJumpLinks label="Community Podcasts series" links={podcastProgrammes} />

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
      <ProjectJumpLinks label="Unicorns programmes" links={programmes} />

      <section id="uva-wellassa-incubator" className="programme-row" aria-labelledby="uwu-incubator-title" tabIndex={-1}>
        <div>
          <span className="section-label">University Startup Incubator Programme</span>
          <h2 id="uwu-incubator-title">Uva Wellassa University</h2>
          <p>At the Badulla campus, students work with other founders and meet TRACE mentors to explore how their research could become a business.</p>
          <a className="founder-partnership" href="/blog/trace-and-uva-wellassa-university-join-forces">
            Read about the partnership <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </div>
        <figure>
          <img src={uwuCampus} width="960" height="623" alt="Uva Wellassa University campus in Badulla" loading="lazy" />
          <figcaption className="founder-credit">Photo courtesy of <a href="https://www.uwu.ac.lk/">Uva Wellassa University</a></figcaption>
        </figure>
      </section>

      <section id="japura-incubator" className="programme-row programme-row--reverse" aria-labelledby="japura-incubator-title" tabIndex={-1}>
        <div>
          <span className="section-label">University Startup Incubator Programme</span>
          <h2 id="japura-incubator-title">University of Sri Jayewardenepura</h2>
          <p>Through the Japura incubator, student entrepreneurs connect with TRACE mentors and industry partners for guidance in the early stages of building a startup.</p>
        </div>
        <figure>
          <img src={japuraCampus} width="1504" height="1000" alt="Sumangala Building and Science Faculty at the University of Sri Jayewardenepura" loading="lazy" />
          <figcaption className="founder-credit">
            Photo by <a href="https://commons.wikimedia.org/wiki/File:University_of_Sri_Jayewardenepura_Sumangala_Building_and_Science_Faculty.JPG">Studentlanka</a>
            {' · '}<a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>
          </figcaption>
        </figure>
      </section>
    </div>
  );
}
