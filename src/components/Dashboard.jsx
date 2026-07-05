import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export default function Dashboard({ token }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Pagination & Search State
  const [page, setPage] = useState(1);
  const [limit] = useState(10000);
  const [search, setSearch] = useState('');
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [dayFilter, setDayFilter] = useState('today');
  const [onboardStatusFilter, setOnboardStatusFilter] = useState('false'); // 'false', 'true', 'all'
  const [sendingMailTo, setSendingMailTo] = useState(null);
  const [confirmModalEmails, setConfirmModalEmails] = useState(null);

  const getFilterDates = useCallback(() => {
    if (dayFilter === 'all') return {};
    
    const now = new Date();
    if (dayFilter === 'yesterday') {
      now.setDate(now.getDate() - 1);
    } else if (dayFilter === 'tomorrow') {
      now.setDate(now.getDate() + 1);
    }
    
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;
    
    return { startDate: dateStr, endDate: dateStr };
  }, [dayFilter]);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    
    try {
      const dates = getFilterDates();
      
      const response = await axios.get('/api/v1/appointments/admin-appointments', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'accept': 'application/json, text/plain, */*'
        },
        params: {
          page: 1, // forced to 1 as requested
          limit: 10000, // forced to 10000 as requested
          search,
          sortColumn: 'created_at',
          sortOrder: 'desc',
          timezone: 'America/Los_Angeles',
          status: JSON.stringify(["Scheduled"]),
          ...dates
        }
      });

      const payload = response.data?.data;
      if (payload) {
        let allAppointments = payload.appointments || payload.items || payload.rows || payload.data || (Array.isArray(payload) ? payload : []);
        
        // Filter based on onboardStatusFilter
        const filtered = allAppointments.filter(apt => {
          if (onboardStatusFilter === 'all') return true;
          const isOnboarded = !!apt.client?.user?.onboarding_email_sent;
          const wantsOnboarded = onboardStatusFilter === 'true';
          return isOnboarded === wantsOnboarded;
        });
        
        setAppointments(filtered);
        setTotalPages(payload.totalPages || 1);
        setTotalCount(filtered.length);
      }
    } catch (err) {
      console.error('--- API Error Details ---');
      console.error('Error fetching appointments:', err);
      if (err.response?.status === 401) {
        setError('401 Unauthorized: The generated token is invalid or expired. Check your .env setup.');
      } else {
        setError('Failed to load appointments. ' + (err.response?.data?.message || err.message));
      }
    } finally {
      setLoading(false);
    }
  }, [token, search, getFilterDates, onboardStatusFilter]);

  useEffect(() => {
    // Debounce search slightly
    const delayDebounceFn = setTimeout(() => {
      fetchAppointments();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [fetchAppointments]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };
  
  const handleDayFilterChange = (filter) => {
    setDayFilter(filter);
    setPage(1);
  };

  const formatToPDT = (dateString) => {
    if (!dateString) return '-';
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Los_Angeles',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'short'
      }).format(new Date(dateString));
    } catch (e) {
      return dateString;
    }
  };

  const getStatusClass = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('scheduled')) return 'status-scheduled';
    if (s.includes('completed')) return 'status-completed';
    if (s.includes('cancel')) return 'status-cancelled';
    return '';
  };

  const handleSendOnboardMail = async () => {
    const emails = confirmModalEmails;
    if (!emails || emails.length === 0) return;
    setSendingMailTo(emails.length === 1 ? emails[0] : 'ALL');
    setConfirmModalEmails(null); // close modal immediately
    try {
      await axios.post('/api/v1/migration/enable-users', {
        provider_emails: [],
        patient_emails: emails
      }, {
        headers: {
          'x-migration-secret': import.meta.env.VITE_MIGRATION_SECRET,
          'Content-Type': 'application/json'
        }
      });
      alert(emails.length === 1 ? `Successfully sent onboarding email to ${emails[0]}` : `Successfully sent onboarding emails to ${emails.length} patients`);
      // Refresh list
      fetchAppointments();
    } catch (error) {
      console.error('Error sending onboarding mail:', error);
      alert('Failed to send onboarding email(s).');
    } finally {
      setSendingMailTo(null);
    }
  };

  const showActions = (dayFilter === 'today' || dayFilter === 'tomorrow') && onboardStatusFilter === 'false';
  
  // Calculate unique emails for the global send action
  const uniqueEmails = [...new Set(appointments.map(apt => apt.client?.user?.email).filter(Boolean))];

  return (
    <div className="dashboard-layout">
      <header className="header">
        <div className="header-title">AltisTherapy Admin</div>
      </header>

      <main className="main-content">
        <div className="page-header">
          <h1 className="page-title">Appointments</h1>
        </div>

        {error && (
          <div style={{ color: '#9B1C1C', backgroundColor: '#FDE8E8', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
            {error}
          </div>
        )}

        <div className="data-card">
          <div className="controls-bar">
            <input 
              type="text" 
              className="search-input" 
              placeholder="Search appointments..." 
              value={search}
              onChange={handleSearchChange}
            />
            
            <div className="filter-buttons">
              {showActions && uniqueEmails.length > 0 && (
                <button
                  className="filter-btn"
                  style={{ backgroundColor: '#10B981', color: 'white', borderColor: '#10B981', fontWeight: 600 }}
                  onClick={() => setConfirmModalEmails(uniqueEmails)}
                  disabled={sendingMailTo === 'ALL'}
                >
                  {sendingMailTo === 'ALL' ? 'Sending...' : `Send Mail to All (${uniqueEmails.length})`}
                </button>
              )}
              <select
                className="filter-select"
                value={onboardStatusFilter}
                onChange={(e) => { setOnboardStatusFilter(e.target.value); setPage(1); }}
              >
                <option value="false">Not Onboarded</option>
                <option value="true">Onboarded</option>
                <option value="all">All Clients</option>
              </select>
              <button 
                className={`filter-btn ${dayFilter === 'yesterday' ? 'active' : ''}`}
                onClick={() => handleDayFilterChange('yesterday')}
              >
                Yesterday
              </button>
              <button 
                className={`filter-btn ${dayFilter === 'today' ? 'active' : ''}`}
                onClick={() => handleDayFilterChange('today')}
              >
                Today
              </button>
              <button 
                className={`filter-btn ${dayFilter === 'tomorrow' ? 'active' : ''}`}
                onClick={() => handleDayFilterChange('tomorrow')}
              >
                Tomorrow
              </button>
              <button 
                className={`filter-btn ${dayFilter === 'all' ? 'active' : ''}`}
                onClick={() => handleDayFilterChange('all')}
              >
                All Time
              </button>
            </div>
          </div>

          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Patient Name</th>
                  <th>Provider</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                  {showActions && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {loading && appointments.length === 0 ? (
                  <tr>
                    <td colSpan={showActions ? "6" : "5"} style={{ textAlign: 'center', padding: '3rem' }}>
                      <span className="loader"></span>
                    </td>
                  </tr>
                ) : appointments.length === 0 ? (
                  <tr>
                    <td colSpan={showActions ? "6" : "5"} className="empty-state">
                      No appointments found.
                    </td>
                  </tr>
                ) : (
                  appointments.map((apt, idx) => (
                    <tr key={apt.id || idx}>
                      <td>{apt.id || apt.appointment_id || '-'}</td>
                      <td style={{ fontWeight: 500 }}>
                        {apt.patient_name || (apt.client?.user ? `${apt.client.user.first_name} ${apt.client.user.last_name}` : 'Unknown')}
                      </td>
                      <td>
                        {apt.provider_name || (apt.therapist?.user ? `${apt.therapist.user.first_name} ${apt.therapist.user.last_name}` : 'Unknown')}
                      </td>
                      <td>
                        {formatToPDT(apt.slot?.start_time || apt.appointment_date || apt.created_at)}
                      </td>
                      <td>
                        <span className={`status-badge ${getStatusClass(apt.status)}`}>
                          {apt.status || 'Unknown'}
                        </span>
                      </td>
                      {showActions && (
                        <td>
                          <button 
                            className="btn-page"
                            style={{ backgroundColor: '#3B82F6', color: 'white', border: 'none' }}
                            disabled={sendingMailTo === apt.client?.user?.email || sendingMailTo === 'ALL' || !apt.client?.user?.email}
                            onClick={() => setConfirmModalEmails([apt.client?.user?.email])}
                          >
                            {sendingMailTo === apt.client?.user?.email ? 'Sending...' : 'Send Mail'}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <div className="pagination-info">
              {loading ? 'Loading...' : `Showing page ${page} of ${totalPages > 0 ? totalPages : 1} (${totalCount} total)`}
            </div>
            <div className="pagination-controls">
              <button 
                className="btn-page" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
              >
                Previous
              </button>
              <button 
                className="btn-page" 
                onClick={() => setPage(p => p + 1)}
                disabled={page >= totalPages || loading}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Confirmation Modal */}
      {confirmModalEmails && confirmModalEmails.length > 0 && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginBottom: '1rem', fontSize: '1.25rem', fontWeight: '600' }}>Confirm Action</h3>
            <p style={{ marginBottom: '2rem', color: '#4B5563' }}>
              Are you sure you want to send {confirmModalEmails.length === 1 ? 'an onboarding email to' : 'onboarding emails to'} {confirmModalEmails.length === 1 ? <strong>{confirmModalEmails[0]}</strong> : <strong>{confirmModalEmails.length} patients</strong>}?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
              <button 
                onClick={() => setConfirmModalEmails(null)}
                style={{
                  padding: '0.5rem 1rem', 
                  borderRadius: '0.375rem',
                  border: '1px solid #D1D5DB',
                  backgroundColor: '#FFFFFF',
                  color: '#374151',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                onClick={handleSendOnboardMail}
                style={{
                  padding: '0.5rem 1rem', 
                  borderRadius: '0.375rem',
                  border: 'none',
                  backgroundColor: '#3B82F6',
                  color: '#FFFFFF',
                  cursor: 'pointer'
                }}
              >
                Confirm & Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
