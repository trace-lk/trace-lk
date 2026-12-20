import React from 'react';
import { optimizeImageUrl, DEFAULT_EVENT_BANNER } from '../../utils/eventUtils';

export default function AdminManageEventsTab({
  events,
  displayedEvents,
  eventTab,
  setEventTab,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  eventDateFilter,
  setEventDateFilter,
  dateInputRef,
  getEventRegCount,
  setActiveMenu,
  setEditingEvent,
  handleDuplicateEvent,
  handleDeleteEvent,
  showToast,
}) {
  return (
    <div className="manage-events-container">
      <div className="admin-dashboard-title-row">
        <div>
          <h1 className="admin-page-title">Manage Events</h1>
          <p style={{ fontSize: '0.95rem', color: '#64748b', marginTop: '0.2rem' }}>
            Overview and administration of all organizational events.
          </p>
        </div>
        <button
          className="btn-create-event-blue"
          onClick={() => setActiveMenu('create-event')}
        >
          <i className="fa-solid fa-plus"></i> Create New Event
        </button>
      </div>

      {/* Subtabs & Filter Toolbar */}
      <div className="manage-events-toolbar">
        <div className="manage-events-tabs">
          <button
            className={`tab-btn ${eventTab === 'all' ? 'active' : ''}`}
            onClick={() => setEventTab('all')}
          >
            All Events
          </button>
          <button
            className={`tab-btn ${eventTab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setEventTab('upcoming')}
          >
            Upcoming
          </button>
          <button
            className={`tab-btn ${eventTab === 'past' ? 'active' : ''}`}
            onClick={() => setEventTab('past')}
          >
            Past
          </button>
        </div>

        <div className="manage-events-filters">
          <div className="filter-search-input">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="Search Events"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select-dropdown"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Status: All</option>
            <option value="upcoming">Upcoming</option>
            <option value="past">Past</option>
          </select>

          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <input
              type="date"
              ref={dateInputRef}
              value={eventDateFilter}
              onChange={(e) => setEventDateFilter(e.target.value)}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: 0,
                height: 0,
                opacity: 0,
                pointerEvents: 'none',
                border: 'none',
                padding: 0,
                margin: 0,
              }}
            />
            <button
              className="filter-btn-outline"
              type="button"
              onClick={() => {
                try {
                  if (dateInputRef.current && typeof dateInputRef.current.showPicker === 'function') {
                    dateInputRef.current.showPicker();
                  } else if (dateInputRef.current) {
                    dateInputRef.current.focus();
                  }
                } catch {
                  dateInputRef.current?.focus();
                }
              }}
              title={eventDateFilter ? 'Click to change date' : 'Filter by date'}
            >
              <i className="fa-regular fa-calendar"></i>
              <span>
                {eventDateFilter
                  ? new Date(eventDateFilter + 'T00:00:00').toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })
                  : 'Any Date'}
              </span>
              {eventDateFilter && (
                <span
                  role="button"
                  tabIndex={0}
                  title="Clear date filter"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEventDateFilter('');
                  }}
                  style={{
                    marginLeft: '4px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    color: '#94a3b8',
                    fontSize: '0.85rem',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                >
                  <i className="fa-solid fa-xmark"></i>
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Events Data Table Card */}
      <div className="admin-card-panel" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>EVENT</th>
                <th>DATE &amp; TIME</th>
                <th>LOCATION</th>
                <th>REGISTRATIONS</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {displayedEvents.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>
                    No events found matching criteria.
                  </td>
                </tr>
              ) : (
                displayedEvents.map((evt) => (
                  <tr key={evt._id}>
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
                      <div className="cell-date-time">
                        <div>
                          {new Date(evt.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                          {evt.time || '09:00 AM - 05:00 PM'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="cell-location">
                        <div style={{ fontWeight: '600', color: '#334155' }}>{evt.location}</div>
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Colombo, LK</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div className="progress-bar-track" style={{ width: '80px', height: '6px' }}>
                          <div
                            className={`progress-fill ${evt.status === 'upcoming' ? 'fill-blue' : 'fill-slate'}`}
                            style={{
                              width: `${Math.min(
                                100,
                                (getEventRegCount(evt) / (evt.capacity || 100)) * 100
                              )}%`,
                            }}
                          ></div>
                        </div>
                        <span className="cell-reg-ratio" style={{ fontSize: '0.82rem' }}>
                          {getEventRegCount(evt)} / {evt.capacity || 100}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`status-pill ${evt.status === 'upcoming' ? 'active' : 'draft'}`}
                      >
                        {evt.status === 'upcoming' ? 'Upcoming' : 'Past'}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons-group">
                        <button
                          className="icon-btn-action"
                          title="View Details"
                          onClick={() =>
                            showToast && showToast(`Viewing "${evt.title}"`, 'info')
                          }
                        >
                          <i className="fa-regular fa-eye"></i>
                        </button>
                        <button
                          className="icon-btn-action"
                          title="Edit Event & Upload Photos"
                          onClick={() => setEditingEvent(evt)}
                        >
                          <i className="fa-regular fa-pen-to-square"></i>
                        </button>
                        <button
                          className="icon-btn-action"
                          title="Duplicate Event"
                          onClick={() => handleDuplicateEvent(evt)}
                        >
                          <i className="fa-regular fa-copy"></i>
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
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination Bar */}
        <div className="table-pagination-bar">
          <span className="pagination-info">
            Showing 1 to {displayedEvents.length} of {events.length} results
          </span>
          <div className="pagination-controls">
            <button className="page-nav-btn disabled">Previous</button>
            <button className="page-num-btn active">1</button>
            <button className="page-num-btn">2</button>
            <button className="page-num-btn">3</button>
            <button className="page-nav-btn">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
