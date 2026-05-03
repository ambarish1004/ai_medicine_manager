import { NavLink, Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';

const AppLayout = () => {
  return (
    <div className="layout-shell">
      <aside className="sidebar">
        <div className="brand">
          <h2>AI Medicine</h2>
          <p>Manager</p>
        </div>
        <nav className="nav-menu">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/add-medicine">Add Medicine</NavLink>
          <NavLink to="/insights">Insights</NavLink>
          <NavLink to="/feedback">Feedback</NavLink>
          <NavLink to="/profile">Profile</NavLink>
        </nav>
      </aside>
      <div className="main-area">
        <Navbar />
        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
