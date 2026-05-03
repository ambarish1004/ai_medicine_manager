import { Link, useNavigate } from 'react-router-dom';
import { logout } from '../api/authService.js';

const Navbar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <h2>Medication Safety</h2>
        <p>Live insights for patient adherence and risk.</p>
      </div>
      <div className="navbar-actions">
        <Link className="secondary-button" to="/feedback">
          Feedback
        </Link>
        <button className="icon-button" type="button" aria-label="Notifications">
          🔔
        </button>
        <div className="user-pill">DR</div>
        <button className="secondary-button" type="button" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
};

export default Navbar;
