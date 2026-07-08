import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export default function MissingAmdAppointments({ token }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Pagination & Search State
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await axios.get('/api/v1/appointments/admin-appointments', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'accept': 'application/json, text/plain, */*'
        },
        params: {
          page: 1, // forced to 1 for this view to grab a large chunk and filter locally
          limit: 10000, 
          search,
          sortColumn: 'amd_appointment_id',
          sortOrder: 'desc',
          timezone: 'America/Los_Angeles',
          status: JSON.stringify(["Completed", "Scheduled"])
        }
      });

      const payload = response.data?.data;
      if (payload) {
        let allAppointments = payload.appointments || payload.items || payload.rows || payload.data || (Array.isArray(payload) ? payload : []);
        
        // Filter based on requirements:
        // 1. Missing amd_appointment_id
        // 2. Has some form of amd_profile_id (either on apt itself or on the client)
        const filtered = allAppointments.filter(apt => {
          const hasAmdAppointmentId = !!(apt.amd_appointment_id || apt.client?.user?.amd_appointment_id);
          const hasAmdProfileId = !!(
            apt.amd_profile_id || 
            apt.client?.amd_profile_id || 
            apt.client?.user?.amd_profile_id
          );
          return !hasAmdAppointmentId && hasAmdProfileId;
        });
        
        setAppointments(filtered);
        // Since we are filtering locally, the total count and pages from API are inaccurate for this specific view.
        // We'll rely on local length for now, or just show all filtered in one list (since we fetched 10000).
        setTotalPages(1); // Client-side pagination could be added later if needed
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
  }, [token, search]);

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

  const getAmdProfileId = (apt) => {
    return apt.amd_profile_id || apt.client?.amd_profile_id || apt.client?.user?.amd_profile_id || 'N/A';
  };

  return (
    <div className="dashboard-layout">
      <header className="header">
        <div className="header-title">AltisTherapy Admin</div>
      </header>

      <main className="main-content">
        <div className="page-header">
          <h1 className="page-title">Missing AMD Appointments</h1>
        </div>

        {error && (
          <div style={{ color: '#9B1C1C', backgroundColor: '#FDE8E8', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1.5rem' }}>
            {error}
          </div>
        )}

        <div className="data-card">
          <div className="controls-bar" style={{ justifyContent: 'flex-start' }}>
            <input 
              type="text" 
              className="search-input" 
              placeholder="Search appointments..." 
              value={search}
              onChange={handleSearchChange}
              style={{ width: '300px' }}
            />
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
                  <th>AMD Profile ID</th>
                </tr>
              </thead>
              <tbody>
                {loading && appointments.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '3rem' }}>
                      <span className="loader"></span>
                    </td>
                  </tr>
                ) : appointments.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-state">
                      No appointments missing AMD IDs found.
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
                      <td>
                        {getAmdProfileId(apt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <div className="pagination-info">
              {loading ? 'Loading...' : `Showing ${totalCount} records`}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
