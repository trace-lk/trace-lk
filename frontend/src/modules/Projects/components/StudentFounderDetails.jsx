import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Upload, Video } from 'lucide-react';
import { ProjectJumpLinks } from './ProjectJumpLinks';
import { canEditProjects } from '../canEditProjects';
import { resolveApiUrl } from '../../../common/apiCache';
import students from '../assets/uwu-students.jpg';
import campus from '../assets/uwu-campus.jpg';
import './ProjectProgrammes.css';
import './StudentFounderDetails.css';

const innovatorsTitle = '1,000 Young Innovators';

function LatestVideo() {
  const [url, setUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(resolveApiUrl('/api/settings/content/young-innovators'), {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then((response) => {
        if (!response.ok) throw new Error('Video settings unavailable');
        return response.json();
      })
      .then((result) => {
        if (result.success && result.data?.videoUrl) setUrl((current) => current || result.data.videoUrl);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUnavailable(true);
      });
    return () => controller.abort();
  }, []);

  async function publishVideo(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!data.get('file').size || data.get('file').size > 100 * 1024 * 1024) {
      setMessage('Choose a non-empty video up to 100 MB.');
      return;
    }
    setUploading(true);
    setMessage('Uploading video…');
    try {
      const response = await fetch(resolveApiUrl('/api/settings/young-innovators/video'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('eventhub_token')}` },
        body: data,
      });
      const result = await response.json();
      if (!response.ok || !result.success || !result.data?.videoUrl) {
        setMessage(result.message || 'The video could not be published. Please try again.');
        return;
      }
      setUnavailable(false);
      setUrl(result.data.videoUrl);
      setMessage('Video published.');
      form.reset();
    } catch {
      setMessage('Upload failed. Check the server connection and try again.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="founder-video">
      {url && !unavailable ? (
        <video key={url} controls playsInline preload="metadata" src={url}
          aria-label={`Latest ${innovatorsTitle} video`} onError={() => setUnavailable(true)} />
      ) : (
        <div className="founder-video-notice">
          <Video size={24} aria-hidden="true" />
          {unavailable ? 'Video unavailable right now.' : 'Our first video is coming soon.'}
        </div>
      )}
      {canEditProjects() && (
        <form onSubmit={publishVideo}>
          <label htmlFor="innovators-video">Latest video · MP4 or WebM, up to 100 MB</label>
          <input id="innovators-video" name="file" type="file" accept="video/mp4,video/webm" required disabled={uploading}
            onChange={() => setMessage('')} />
          <button className="btn-primary" type="submit" disabled={uploading}>
            <Upload size={16} aria-hidden="true" />
            {url ? 'Replace video' : 'Publish video'}
          </button>
          <span role="status">{message}</span>
        </form>
      )}
    </div>
  );
}

const programmes = [
  {
    id: 'young-innovators',
    title: innovatorsTitle,
    summary: 'For school students and teenagers',
    icon: 'Lightbulb',
    accent: 'gold',
  },
  { id: 'usi-network', title: 'USI Network', summary: 'University Startup Incubator Network', icon: 'GraduationCap', accent: 'violet' },
];

export function StudentFounderDetails() {
  return (
    <div className="student-founder project-programmes">
      <ProjectJumpLinks label="Student Founder programmes" links={programmes} />

      <section id="usi-network" aria-labelledby="usi-title" tabIndex={-1}>
        <div className="programme-row">
          <div>
            <span className="section-label">University Startup Incubator Network</span>
            <h2 id="usi-title">USI Network</h2>
            <p>The USI Network connects university incubators across Sri Lanka with mentors and entrepreneurs at TRACE. Students can test an idea with potential customers, build a prototype and get advice as they prepare to launch a startup.</p>
          </div>
          <img src={students} width="520" height="378" alt="Uva Wellassa students working together on a laptop" loading="lazy" />
        </div>
        <article className="programme-row programme-row--reverse founder-campus">
          <div>
            <span className="section-label">First university incubator programme</span>
            <h3>Uva Wellassa University Startup Incubator Programme</h3>
            <p>At Uva Wellassa University in Badulla, the programme gives students a place to develop ideas alongside other founders. Through the UWU–TRACE partnership, students can meet mentors and explore how their research could become a business.</p>
            <a href="/blog/trace-and-uva-wellassa-university-join-forces">
              Read about the partnership <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </div>
          <img src={campus} width="960" height="623" alt="Uva Wellassa University campus in Badulla" loading="lazy" />
        </article>
        <small className="founder-credit">Photos courtesy of <a href="https://www.uwu.ac.lk/">Uva Wellassa University</a></small>
      </section>

      <section id="young-innovators" className="programme-row" aria-labelledby="innovators-title" tabIndex={-1}>
        <div>
          <span className="section-label">School students and teenagers</span>
          <h2 id="innovators-title">{innovatorsTitle}</h2>
          <p>What would you change at your school or in your neighbourhood? With guidance from TRACE mentors, young innovators can explore a problem they care about, try out a solution and share what they build.</p>
        </div>
        <LatestVideo />
      </section>
    </div>
  );
}
