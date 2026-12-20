import React, { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Bookmark,
  Share2,
  Settings,
} from 'lucide-react';
import HeroSection from '../components/home/HeroSection';
import ProgramsSection from '../components/home/ProgramsSection';
import WorkshopsSection from '../components/home/WorkshopsSection';
import { programService, workshopService } from '../services/api';
import { toast } from '../context/ToastContext';
import './home.css';

const academyShowcaseVideo =
  'https://res.cloudinary.com/ogymjek8/video/upload/v1796109606/Innovation_academy.mp4';

const formatVideoTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function HomePage() {
  const [programs, setPrograms] = useState(() => {
    try {
      const cached = localStorage.getItem('trace_cached_programs');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [workshops, setWorkshops] = useState(() => {
    try {
      const cached = localStorage.getItem('trace_cached_workshops');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });

  const [loading, setLoading] = useState(() => {
    try {
      const hasPrograms = Boolean(localStorage.getItem('trace_cached_programs'));
      const hasWorkshops = Boolean(localStorage.getItem('trace_cached_workshops'));
      return !(hasPrograms && hasWorkshops);
    } catch {
      return true;
    }
  });

  const location = useLocation();
  const videoRef = useRef(null);
  const playerContainerRef = useRef(null);
  const previewInitializedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.muted = true;
      if (Number.isFinite(vid.duration) && vid.duration > 0) {
        setDuration(vid.duration);
      }
      vid.play().catch(() => {
        setIsPlaying(false);
      });
    }
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      video.play().catch(() => { });
    } else {
      video.pause();
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleSeek = (e) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const nextTime = (Number(e.target.value) / 100) * duration;
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const cyclePlaybackRate = (e) => {
    e.stopPropagation();
    const rates = [1, 1.25, 1.5, 2];
    const nextRate = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    if (videoRef.current) {
      videoRef.current.playbackRate = nextRate;
    }
    setPlaybackRate(nextRate);
    toast.info(`Playback speed: ${nextRate}x`);
  };

  const toggleFullscreen = (e) => {
    e.stopPropagation();
    const container = playerContainerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.().catch(() => { });
    } else {
      document.exitFullscreen?.().catch(() => { });
    }
  };

  const handleBookmark = (e) => {
    e.stopPropagation();
    setBookmarked((prev) => {
      const next = !prev;
      toast.success(next ? 'Saved to your showcase bookmarks.' : 'Removed from showcase bookmarks.');
      return next;
    });
  };

  const handleShareShowcase = async (e) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/innovation-academy#showcase`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'TRACE Innovation Academy Showcase',
          text: 'Watch the TRACE Innovation Academy campus & labs showcase.',
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.success('Showcase link copied to clipboard!');
      }
    } catch {
      toast.info('Share link: /innovation-academy#showcase');
    }
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [progRes, workRes] = await Promise.all([
          programService.getPrograms().catch(() => ({ data: [] })),
          workshopService.getWorkshops().catch(() => ({ data: [] })),
        ]);
        if (progRes.data) {
          const pList = Array.isArray(progRes.data) ? progRes.data : progRes.data.data || [];
          if (pList.length > 0) {
            setPrograms(pList);
            try {
              localStorage.setItem('trace_cached_programs', JSON.stringify(pList));
            } catch { }
          }
        }
        if (workRes.data) {
          const wList = Array.isArray(workRes.data) ? workRes.data : workRes.data.data || [];
          setWorkshops(wList);
          try {
            localStorage.setItem('trace_cached_workshops', JSON.stringify(wList));
          } catch { }
        }
      } catch (err) {
        console.warn('Could not fetch homepage data:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    window.addEventListener('focus', fetchData);
    return () => window.removeEventListener('focus', fetchData);
  }, []);

  // Handle smooth scroll when navigating to an anchor hash (e.g. #workshops, #about, #programs, #contact)
  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      let attempts = 0;
      const scrollInterval = setInterval(() => {
        attempts++;
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          clearInterval(scrollInterval);
        } else if (attempts >= 25) {
          clearInterval(scrollInterval);
        }
      }, 80);

      return () => clearInterval(scrollInterval);
    }
  }, [location.hash, loading]);

  return (
    <div className="academy-home min-h-screen flex flex-col">

      <main className="flex-1">
        {/* 2. Hero Section */}
        <HeroSection />

        {/* 3. Academy Showcase & Immersion Video Section */}
        <section
          id="showcase"
          className="academy-showcase"
          aria-labelledby="academy-showcase-title"
        >
          <div className="academy-showcase__inner">
            <div>
              <h2 id="academy-showcase-title" className="academy-section-title">
                Welcome to <span>TRACE Innovation Academy</span>
              </h2>

              <p className="academy-section-description">
                Sri Lanka&apos;s leading hands-on frontier tech academy empowering innovators,
                researchers through venture acceleration and advanced
                fabrication masterclasses.
              </p>
            </div>

            {/* Interactive Showcase Video Player Card */}
            <div
              ref={playerContainerRef}
              onClick={togglePlay}
              className="academy-showcase__player relative rounded-2xl sm:rounded-3xl overflow-hidden aspect-video group cursor-pointer select-none"
            >
              <video
                ref={videoRef}
                src={`${academyShowcaseVideo}#t=6`}
                poster="/innovation-academy/hero-innovation.jpg"
                autoPlay
                muted
                loop
                preload="auto"
                playsInline
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
                onTimeUpdate={(e) => {
                  const vid = e.currentTarget;
                  setCurrentTime(vid.currentTime);
                  if (!duration && vid.duration) {
                    setDuration(vid.duration);
                  }
                }}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
                onLoadedData={(e) => {
                  const vid = e.currentTarget;
                  if (vid.duration) setDuration(vid.duration);
                  if (!previewInitializedRef.current && vid.duration > 6) {
                    previewInitializedRef.current = true;
                    if (Math.abs(vid.currentTime - 6) > 0.5) {
                      vid.currentTime = 6;
                      setCurrentTime(6);
                    }
                  }
                  if (vid.paused) {
                    vid.play().catch(() => {
                      setIsPlaying(false);
                    });
                  }
                }}
                className="w-full h-full object-cover"
              />

              {/* Subtle Top & Bottom Cinematic Scrims */}
              <div
                className={`absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/45 pointer-events-none transition-opacity duration-300 ${isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
                  }`}
              />

              {/* Top Overlay Badges & Quick Actions */}
              <div
                className={`absolute top-3.5 sm:top-5 left-3.5 sm:left-5 right-3.5 sm:right-5 z-20 flex items-center justify-between gap-2 transition-opacity duration-300 ${isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
                  }`}
              >


                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleBookmark}
                    aria-label="Bookmark showcase"
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors cursor-pointer ${bookmarked
                      ? 'bg-trace-royal border-trace-royal-soft/60 text-white'
                      : 'bg-slate-900/55 hover:bg-slate-900/80 border-white/20 text-white'
                      }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${bookmarked ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={handleShareShowcase}
                    aria-label="Share showcase"
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900/55 hover:bg-slate-900/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>

                {isMuted && isPlaying && (
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label="Unmute showcase video"
                    className="px-3 py-1.5 rounded-full bg-slate-900/70 hover:bg-trace-royal backdrop-blur-md border border-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Tap for Sound</span>
                  </button>
                )}
              </div>

              {/* Center Play/Pause Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-trace-royal hover:bg-trace-royal-dark text-white flex items-center justify-center shadow-2xl shadow-black/50 ring-4 ring-white/25 transition-all duration-200 hover:scale-105 cursor-pointer ${isPlaying ? 'opacity-0 group-hover:opacity-100 scale-95' : 'opacity-100 scale-100'
                  }`}
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6 sm:w-7 sm:h-7 fill-current" />
                ) : (
                  <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-current ml-0.5" />
                )}
              </button>

              {/* English Subtitles Pill when Active & Playing */}
              {showSubtitles && isPlaying && (
                <div className="absolute bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-lg bg-black/70 backdrop-blur-sm text-white text-[11px] sm:text-xs font-medium text-center max-w-[90%] pointer-events-none">
                  TRACE Innovation Academy — Hands-on prototyping, deep-tech acceleration &amp; venture building in Sri Lanka.
                </div>
              )}

              {/* Bottom Custom Control Bar */}
              <div
                onClick={(e) => e.stopPropagation()}
                className={`absolute bottom-0 inset-x-0 z-20 px-3.5 sm:px-5 pt-6 pb-3 sm:pb-4 bg-gradient-to-t from-black/90 via-black/55 to-transparent transition-opacity duration-300 ${isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
                  }`}
              >
                {/* Interactive Progress Slider */}
                <div className="relative flex items-center group/seek">
                  <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden pointer-events-none">
                    <div
                      className="h-full bg-trace-royal-soft rounded-full transition-[width] duration-100"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="0.1"
                    value={progressPercent}
                    onChange={handleSeek}
                    aria-label="Seek showcase video"
                    className="absolute inset-0 w-full h-4 -top-1 opacity-0 cursor-pointer"
                  />
                  <div
                    className="w-3.5 h-3.5 rounded-full bg-white shadow-md border-2 border-trace-royal absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none transition-[left] duration-100"
                    style={{ left: `${progressPercent}%` }}
                  />
                </div>

                {/* Controls Row */}
                <div className="mt-2.5 flex items-center justify-between gap-2 text-white">
                  <div className="flex items-center gap-2.5 sm:gap-3.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePlay();
                      }}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className="p-1 hover:text-trace-royal-soft transition-colors cursor-pointer"
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                      className="p-1 hover:text-trace-royal-soft transition-colors cursor-pointer"
                    >
                      {isMuted ? (
                        <VolumeX className="w-4 h-4 text-rose-400" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>

                    <span className="text-[11px] sm:text-xs font-mono font-semibold text-white/90">
                      {formatVideoTime(currentTime)} / {formatVideoTime(duration)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowSubtitles((prev) => !prev);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider border transition-colors cursor-pointer ${showSubtitles
                        ? 'bg-trace-royal border-trace-royal-soft/50 text-white'
                        : 'bg-white/10 border-white/20 text-white/80 hover:bg-white/20'
                        }`}
                    >
                      SUBTITLES (EN)
                    </button>

                    <button
                      type="button"
                      onClick={cyclePlaybackRate}
                      title={`Playback speed (${playbackRate}x)`}
                      aria-label="Change playback speed"
                      className="p-1 hover:text-trace-royal-soft transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Settings className="w-4 h-4" />
                      {playbackRate !== 1 && (
                        <span className="text-[10px] font-bold">{playbackRate}x</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                      className="p-1 hover:text-trace-royal-soft transition-colors cursor-pointer"
                    >
                      {isFullscreen ? (
                        <Minimize className="w-4 h-4" />
                      ) : (
                        <Maximize className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Our Programs (Exactly TWO program cards) */}
        <ProgramsSection programs={programs} />

        {/* 5. Workshops & Activities (Selected upcoming workshops from both programs) */}
        <WorkshopsSection workshops={workshops} loading={loading} />
      </main>

    </div>
  );
}

