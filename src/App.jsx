import { useState, useEffect } from 'react';
import axios from 'axios';
import Dashboard from './components/Dashboard';
import MissingAmdAppointments from './components/MissingAmdAppointments';

function App() {
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    const initializeToken = async () => {
      try {
        console.log("--- Starting Automatic Login ---");
        const email = import.meta.env.VITE_LOGIN_EMAIL || 'it@cyticorp.com';
        const password = import.meta.env.VITE_LOGIN_PASSWORD || 'password123';
        const role = import.meta.env.VITE_ROLE || 'AD';

        const payload = {
          email,
          password,
          role
        };

        const response = await axios.post('/api/v1/auth/login', payload);
        const jwt = response.data?.data?.token;

        if (jwt) {
          console.log("Successfully logged in and received token!");
          setToken(jwt);
        } else {
          throw new Error("No token received in login response.");
        }
      } catch (err) {
        console.error("Error during automatic login:", err);
        setError("Failed to login automatically. Please check your VITE_LOGIN_EMAIL and VITE_LOGIN_PASSWORD in .env.");
      } finally {
        setIsLoading(false);
      }
    };

    initializeToken();
  }, []);

  if (isLoading) {
    return (
      <div className="auth-wrapper" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <span className="loader" style={{ width: '3rem', height: '3rem', borderWidth: '4px' }}></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="auth-wrapper" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column' }}>
        <div style={{ color: '#9B1C1C', backgroundColor: '#FDE8E8', padding: '1.5rem', borderRadius: '0.5rem', maxWidth: '500px', textAlign: 'center' }}>
          <h3>Error</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <nav className="top-nav">
        <button 
          className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Appointments Dashboard
        </button>
        <button 
          className={`nav-tab ${activeTab === 'missing-amd' ? 'active' : ''}`}
          onClick={() => setActiveTab('missing-amd')}
        >
          Missing AMD Appointments
        </button>
      </nav>
      <div className="tab-content">
        {activeTab === 'dashboard' && <Dashboard token={token} />}
        {activeTab === 'missing-amd' && <MissingAmdAppointments token={token} />}
      </div>
    </div>
  );
}

export default App;
