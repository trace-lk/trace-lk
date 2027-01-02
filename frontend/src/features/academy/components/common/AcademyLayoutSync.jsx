import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSiteLayout } from '../../../../layouts/SiteLayout';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../context/ToastContext';
import { userService } from '../../services/api';
import {
  User,
  LogOut,
  Shield,
  BookOpen,
  Calendar,
  Bell,
  MessageSquare,
} from 'lucide-react';

const ACADEMY_FOOTER_LINKS = [
  { label: 'Innovation & Design Thinking Masterclass', href: '/innovation-academy/programs/program-01', to: '/programs/program-01' },
  { label: 'Pre-Incubation Program on Startup Innovation', href: '/innovation-academy/programs/program-02', to: '/programs/program-02' },
  { label: 'Workshops & Masterclasses', href: '/innovation-academy/workshops', to: '/workshops' },
];

export default function AcademyLayoutSync() {
  const siteLayout = useSiteLayout();
  const { user, isAuthenticated, isAdmin, logout, openLoginModal, openRegisterModal } = useAuth();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const profileRef = useRef(null);
  const notificationsRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      return;
    }

    let active = true;
    async function fetchNotifications() {
      try {
        const res = await userService.getNotifications();
        if (active && res.success && Array.isArray(res.data)) {
          setNotifications(res.data);
        }
      } catch {
        // Keep the last notification list until the next refresh.
      }
    }

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isAuthenticated]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!siteLayout) return;

    const unreadCount = notifications.filter((n) => !n.read).length;

    const goTo = (path) => () => {
      navigate(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSpaLink = (path, afterClick) => (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      afterClick?.();
      navigate(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleMarkNotificationRead = async (id, link) => {
      try {
        await userService.markNotificationRead(id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === id || n.id === id ? { ...n, read: true } : n))
        );
      } catch (err) {
        console.warn('Failed to mark notification read:', err.message);
      }
      setNotificationsOpen(false);
      if (link) {
        navigate(link);
      }
    };

    const handleMarkAllRead = async () => {
      const unreadList = notifications.filter((n) => !n.read);
      for (const n of unreadList) {
        try {
          await userService.markNotificationRead(n._id || n.id);
        } catch {
          // The next refresh reconciles unread notifications.
        }
      }
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    };

    const actions = [
      { label: 'Academy Home', onClick: goTo('/') },
      { label: 'Programs', onClick: goTo('/programs') },
      { label: 'Workshops', onClick: goTo('/workshops') },
      { label: 'Facilitator', onClick: goTo('/facilitators') },
      { label: 'Academy Contact', onClick: goTo('/contact') },
    ];
    if (isAuthenticated) {
      actions.push(
        { label: 'My Programs', onClick: goTo('/participant/programs') },
        { label: 'My Workshops', onClick: goTo('/participant/workshops') },
      );
    } else {
      actions.push(
        { label: 'Login', onClick: openLoginModal },
        { label: 'Register', onClick: openRegisterModal },
      );
    }

    const accountControls = isAuthenticated && (
      <div className="trace-nav-account">
        {/* Notification Bell Dropdown */}
        <div ref={notificationsRef}>
          <button
            type="button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative p-2 rounded-full border border-trace-line bg-white text-trace-copy hover:text-trace-royal"
            aria-expanded={notificationsOpen}
            aria-label="View notifications"
            title="Notifications & Admin Replies"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center animate-pulse shadow-sm">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown Menu */}
          {notificationsOpen && (
            <div className="absolute right-0 top-full mt-2 w-[min(24rem,calc(100vw-2rem))] max-h-[75dvh] overflow-y-auto rounded-2xl bg-white border border-trace-line shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-3 bg-trace-iris-tint border-b border-trace-line flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-trace-royal" />
                  <h4 className="text-xs font-bold text-trace-ink">Notifications &amp; Replies</h4>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-trace-iris-light text-trace-royal">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] font-semibold text-trace-royal hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length > 0 ? (
                  notifications.slice(0, 6).map((n) => (
                    <div
                      key={n._id || n.id}
                      onClick={() => handleMarkNotificationRead(n._id || n.id, n.link || '/participant/notifications')}
                      className={`p-3.5 hover:bg-trace-surface transition-colors cursor-pointer flex items-start gap-3 ${!n.read ? 'bg-trace-iris-tint/70' : ''}`}
                    >
                      <div className="w-8 h-8 rounded-lg bg-trace-iris-light text-trace-royal flex items-center justify-center shrink-0 mt-0.5">
                        {n.title?.toLowerCase().includes('reply') ? (
                          <MessageSquare className="w-4 h-4 text-trace-royal" />
                        ) : (
                          <Bell className="w-4 h-4 text-trace-royal" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1 mb-0.5">
                          <h5 className="text-xs font-bold text-trace-ink truncate">{n.title}</h5>
                          {!n.read && <span className="w-2 h-2 rounded-full bg-trace-iris shrink-0"></span>}
                        </div>
                        <p className="text-[11px] text-trace-copy line-clamp-2 leading-relaxed">{n.message}</p>
                        <span className="text-[9px] text-slate-400 block mt-1">
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{' '}
                          • {new Date(n.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center px-4">
                    <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-trace-copy">No notifications yet</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      When staff reply to your messages, they will appear here.
                    </p>
                  </div>
                )}
              </div>

              <div className="p-2.5 bg-trace-surface border-t border-trace-line text-center">
                <a
                  href="/innovation-academy/participant/notifications"
                  onClick={handleSpaLink('/participant/notifications', () => setNotificationsOpen(false))}
                  className="text-xs font-bold text-trace-royal hover:underline"
                >
                  View All Notifications
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Profile Pill Trigger Button */}
        <div ref={profileRef}>
          <button
            onClick={() => setProfileMenuOpen(!profileMenuOpen)}
            aria-label="Account menu"
            className="flex items-center p-1 rounded-full border border-trace-line hover:border-trace-royal bg-white hover:bg-trace-surface transition-all shadow-sm group cursor-pointer"
            aria-expanded={profileMenuOpen}
          >
            <div className="relative">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-trace-royal to-trace-iris-hover text-white flex items-center justify-center font-bold text-xs shadow-inner">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-full h-full object-cover rounded-full"
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <span>
                    {user?.name
                      ? user.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()
                      : 'U'}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-600 rounded-full border-2 border-white animate-pulse"></span>
              )}
            </div>
          </button>

          {profileMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 max-h-[75dvh] overflow-y-auto rounded-2xl bg-white border border-trace-line shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-4 py-3 border-b border-trace-line bg-trace-iris-tint rounded-t-2xl">
                <p className="text-xs font-bold text-trace-ink truncate">{user?.name}</p>
                <p className="text-[11px] text-trace-muted truncate mt-0.5">{user?.email}</p>
                <span className="inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-trace-royal-light text-trace-royal-dark">
                  {isAdmin ? 'TRACE Admin' : 'TRACE Participant'}
                </span>
              </div>

              <div className="py-1">
                {isAdmin && (
                  <a
                    href="/innovation-academy/admin"
                    onClick={handleSpaLink('/admin', () => setProfileMenuOpen(false))}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-trace-copy hover:bg-trace-iris-light hover:text-trace-royal transition-colors"
                  >
                    <Shield className="w-4 h-4 text-trace-royal" />
                    <span>Admin Operations Portal</span>
                  </a>
                )}

                <a
                  href={isAdmin ? '/innovation-academy/admin/settings' : '/innovation-academy/participant/profile'}
                  onClick={handleSpaLink(isAdmin ? '/admin/settings' : '/participant/profile', () => setProfileMenuOpen(false))}
                  className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-trace-copy hover:bg-trace-iris-light hover:text-trace-royal transition-colors"
                >
                  <User className="w-4 h-4 text-trace-royal" />
                  <span>My Profile &amp; Account</span>
                </a>

                {!isAdmin && (
                  <>
                    <a
                      href="/innovation-academy/participant/notifications"
                      onClick={handleSpaLink('/participant/notifications', () => setProfileMenuOpen(false))}
                      className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-trace-copy hover:bg-trace-iris-light hover:text-trace-royal transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Bell className="w-4 h-4 text-trace-royal" />
                        <span>Notifications &amp; Replies</span>
                      </div>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-red-600 text-white animate-pulse">
                          {unreadCount}
                        </span>
                      )}
                    </a>

                    <a
                      href="/innovation-academy/participant/programs"
                      onClick={handleSpaLink('/participant/programs', () => setProfileMenuOpen(false))}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-trace-copy hover:bg-trace-iris-light hover:text-trace-royal transition-colors"
                    >
                      <BookOpen className="w-4 h-4 text-trace-royal" />
                      <span>My Enrolled Programs</span>
                    </a>
                    <a
                      href="/innovation-academy/participant/workshops"
                      onClick={handleSpaLink('/participant/workshops', () => setProfileMenuOpen(false))}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-trace-copy hover:bg-trace-iris-light hover:text-trace-royal transition-colors"
                    >
                      <Calendar className="w-4 h-4 text-trace-royal" />
                      <span>My Workshops</span>
                    </a>
                  </>
                )}
              </div>

              <div className="pt-1 border-t border-trace-line">
                <button
                  onClick={async () => {
                    if (!await logout()) {
                      toast.error('Sign-out could not be confirmed. Please retry.');
                      return;
                    }
                    setProfileMenuOpen(false);
                    navigate('/', { replace: true });
                    toast.success('Signed out successfully');
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#ba1a1a] hover:bg-red-50 transition-colors text-left cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-[#ba1a1a]" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );

    siteLayout.setNavOverrides({
      activeKey: 'academy',
      fixed: location.pathname === '/',
      actions,
      accountControls,
    });

    siteLayout.setFooterOverrides({
      description: 'Inspiring innovation across Sri Lanka. Empowering next-generation innovators to build sustainable ventures through deep tech, venture kitchens, and hands-on industrial entrepreneurship.',
      linkTitle: 'Academy Programs',
      copyrightNote: '(TRACE Innovation Academy, powered by T2T)',
      links: ACADEMY_FOOTER_LINKS,
      onLinkClick: (event, to) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(to);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  }, [
    siteLayout,
    location.pathname,
    user,
    isAuthenticated,
    isAdmin,
    notifications,
    notificationsOpen,
    profileMenuOpen,
    navigate,
    logout,
    openLoginModal,
    openRegisterModal,
  ]);

  return null;
}
