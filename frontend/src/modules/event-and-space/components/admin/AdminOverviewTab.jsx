import React from 'react';
import { optimizeImageUrl, DEFAULT_EVENT_BANNER } from '../../utils/eventUtils';

export default function AdminOverviewTab({
  totalEventsCount,
  upcomingCount,
  pastCount,
  totalRegsCount,
  venueBookings,
  pendingInquiriesCount,
  upcomingEvents,
  displayedRegistrations,
  getEventRegCount,
  setActiveMenu,
  setEventTab,
  setEditingEvent,
  handleDeleteEvent,
  setSelectedReg,
  handleDirectStatusChange,
}) {
  return (
    <div>
      <div className="admin-dashboard-title-row">
        <div>
          <h1 className="admin-page-title">Event Management Dashboard</h1>
        </div>
        <div className="last-updated-text">
          Last updated: Today, {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>

      {/* 5 Stat Cards Row */}
      <div className="admin-stats-grid">
        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Total Events</span>
            <div className="stat-value">{totalEventsCount}</div>
            <div className="stat-trend positive">
              <i className="fa-solid fa-arrow-trend-up"></i> +5% this month
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#eff6ff', color: '#2563eb', borderColor: '#bfdbfe' }}>
            <i className="fa-regular fa-calendar"></i>
          </div>
        </div>

        <div className="stat-card stat-purple">
          <div className="stat-info">
            <span className="stat-label">Upcoming Events</span>
            <div className="stat-value" style={{ color: '#7c3aed' }}>{upcomingCount}</div>
            <div className="stat-trend neutral">Next event in 3 days</div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#f3e8ff', color: '#7c3aed', borderColor: '#ddd6fe' }}>
            <i className="fa-regular fa-calendar-check"></i>
          </div>
        </div>

        <div className="stat-card stat-emerald">
          <div className="stat-info">
            <span className="stat-label">Past Events</span>
            <div className="stat-value" style={{ color: '#059669' }}>{pastCount}</div>
            <div className="stat-trend positive">
              <i className="fa-solid fa-check-double"></i> Completed
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#ecfdf5', color: '#059669', borderColor: '#a7f3d0' }}>
            <i className="fa-solid fa-clock-rotate-left"></i>
          </div>
        </div>

        <div className="stat-card stat-amber">
          <div className="stat-info">
            <span className="stat-label">Total Registrations</span>
            <div className="stat-value" style={{ color: '#d97706' }}>{totalRegsCount.toLocaleString()}</div>
            <div className="stat-trend positive">
              <i className="fa-solid fa-arrow-trend-up"></i> +12% this month
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#fffbeb', color: '#d97706', borderColor: '#fde68a' }}>
            <i className="fa-solid fa-user-group"></i>
          </div>
        </div>

        <div
          className="stat-card stat-indigo"
          style={{ cursor: 'pointer' }}
          onClick={() => setActiveMenu('inquiries')}
          title="View Space Inquiries"
        >
          <div className="stat-info">
            <span className="stat-label">Space Inquiries</span>
            <div className="stat-value" style={{ color: '#4f46e5' }}>{venueBookings.length}</div>
            <div className="stat-trend neutral" style={{ color: pendingInquiriesCount > 0 ? '#d97706' : '#059669', fontWeight: 700 }}>
              <i className={`fa-solid ${pendingInquiriesCount > 0 ? 'fa-bell' : 'fa-check'}`}></i>{' '}
              {pendingInquiriesCount > 0 ? `${pendingInquiriesCount} Pending Review` : 'All Reviewed'}
            </div>
          </div>
          <div className="stat-icon-wrapper" style={{ background: '#eef2ff', color: '#4f46e5', borderColor: '#c7d2fe' }}>
            <i className="fa-solid fa-envelope-open-text"></i>
          </div>
        </div>
      </div>

      {/* Middle Row (2 Columns) */}
      <div className="admin-middle-grid">
        {/* Left Box: Upcoming Events Table */}
        <div className="admin-card-panel">
          <div className="panel-header-row">
            <h3>Upcoming Events</h3>
            <button
              className="btn-link-view-all"
              onClick={() => {
                setActiveMenu('events');
                setEventTab('upcoming');
              }}
            >
              View All <i className="fa-solid fa-arrow-right"></i>
            </button>
          </div>

          <div className="table-responsive-wrapper">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>EVENT</th>
                  <th>DATE</th>
                  <th>LOCATION</th>
                  <th>REGISTRATIONS</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {upcomingEvents.slice(0, 4).map((evt, idx) => (
                  <tr key={evt._id || idx}>
                    <td>
                      <div className="event-table-cell">
                        <img
                          src={
                            optimizeImageUrl(evt.coverImage, 300) ||
                            DEFAULT_EVENT_BANNER
                          }
                          alt={evt.title}
                          className="event-thumb"
                          loading="lazy"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = DEFAULT_EVENT_BANNER;
                          }}
                          decoding="async"
                        />
                        <div>
                          <div className="event-cell-title">{evt.title}</div>
                          <span className="event-cell-id">ID: EVT-{(evt._id || '9824').toString().slice(-4).toUpperCase()}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="cell-date-text">
                        {new Date(evt.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </td>
                    <td>
                      <span className="cell-location-text">{evt.location}</span>
                    </td>
                    <td>
                      <span className="cell-reg-ratio">
                        {getEventRegCount(evt)} / {evt.capacity || 100}
                      </span>
                    </td>
                    <td>
                      <span className="status-pill active">Active</span>
                    </td>
                    <td>
                      <div className="action-buttons-group">
                        <button
                          className="icon-btn-action"
                          title="Edit Event"
                          onClick={() => setEditingEvent(evt)}
                        >
                          <i className="fa-regular fa-pen-to-square"></i>
                        </button>
                        <button
                          className="icon-btn-action danger"
                          title="Delete Event"
                          onClick={() => handleDeleteEvent(evt._id, evt.title)}
                        >
                          <i className="fa-regular fa-trash-can"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Box: Registrations Overview */}
        <div className="admin-card-panel">
          <div className="panel-header-row">
            <div>
              <h3>Registrations Overview</h3>
              <span className="panel-subtext">Top Events by Registration</span>
            </div>
          </div>

          <div className="overview-progress-list">
            <div className="progress-item-box">
              <div className="progress-label-row">
                <span>Tech Symposium 2024</span>
                <strong>345</strong>
              </div>
              <div className="progress-bar-track">
                <div className="progress-fill fill-blue" style={{ width: '70%' }}></div>
              </div>
            </div>

            <div className="progress-item-box">
              <div className="progress-label-row">
                <span>Design Patterns Meetup</span>
                <strong>120</strong>
              </div>
              <div className="progress-bar-track">
                <div className="progress-fill fill-teal" style={{ width: '40%' }}></div>
              </div>
            </div>

            <div className="progress-item-box">
              <div className="progress-label-row">
                <span>Leadership Workshop</span>
                <strong>45</strong>
              </div>
              <div className="progress-bar-track">
                <div className="progress-fill fill-slate" style={{ width: '22%' }}></div>
              </div>
            </div>

            <div className="progress-item-box">
              <div className="progress-label-row">
                <span>Marketing Summit</span>
                <strong>28</strong>
              </div>
              <div className="progress-bar-track">
                <div className="progress-fill fill-slate" style={{ width: '15%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Registrations Table */}
      <div className="admin-card-panel" style={{ marginTop: '1.75rem' }}>
        <div className="panel-header-row">
          <h3>Recent Registrations</h3>
          <button
            className="btn-link-view-all"
            onClick={() => setActiveMenu('registrations')}
          >
            View All <i className="fa-solid fa-arrow-right"></i>
          </button>
        </div>

        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>NAME</th>
                <th>EMAIL</th>
                <th>EVENT</th>
                <th>REGISTRATION DATE</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {displayedRegistrations.slice(0, 6).map((reg, idx) => (
                <tr key={reg._id || idx} style={{ cursor: 'pointer' }} onClick={() => { setActiveMenu('registrations'); setSelectedReg(reg); }}>
                  <td>
                    <strong className="registrant-name">{reg.name}</strong>
                  </td>
                  <td>
                    <span className="registrant-email">{reg.email}</span>
                  </td>
                  <td>
                    <span className="cell-event-title">{reg.eventTitle || 'Tech Summit 2024'}</span>
                  </td>
                  <td>
                    <span className="cell-date-text">
                      {reg.createdAt
                        ? new Date(reg.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                        : 'Today, 08:30 AM'}
                    </span>
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <select
                      className="status-pill-select"
                      value={reg.status || 'Confirmed'}
                      onChange={(e) => handleDirectStatusChange(reg._id, e.target.value)}
                      style={{
                        padding: '4px 12px',
                        borderRadius: '9999px',
                        fontSize: '0.82rem',
                        fontWeight: '700',
                        border: '1px solid transparent',
                        cursor: 'pointer',
                        outline: 'none',
                        backgroundColor: (reg.status || 'Confirmed') === 'Confirmed' ? '#dcfce7' : (reg.status || 'Confirmed') === 'Pending' ? '#fef3c7' : '#fee2e2',
                        color: (reg.status || 'Confirmed') === 'Confirmed' ? '#15803d' : (reg.status || 'Confirmed') === 'Pending' ? '#b45309' : '#b91c1c'
                      }}
                    >
                      <option value="Confirmed" style={{ background: '#fff', color: '#0f172a' }}>Confirmed</option>
                      <option value="Pending" style={{ background: '#fff', color: '#0f172a' }}>Pending</option>
                      <option value="Cancelled" style={{ background: '#fff', color: '#0f172a' }}>Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
