const Profile = () => {
  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1>Profile</h1>
          <p>Manage your account details and view personalized safety insights.</p>
        </div>
      </header>

      <section className="panel profile-panel">
        <h2>User details</h2>
        <div className="profile-grid">
          <div>
            <p className="small-label">Name</p>
            <p>Dr. Alex Morgan</p>
          </div>
          <div>
            <p className="small-label">Email</p>
            <p>alex.morgan@example.com</p>
          </div>
          <div>
            <p className="small-label">Primary care</p>
            <p>City Health Center</p>
          </div>
          <div>
            <p className="small-label">Active medications</p>
            <p>6</p>
          </div>
        </div>
      </section>

      <section className="panel profile-panel">
        <h2>Safety summary</h2>
        <div className="summary-list">
          <div className="summary-card">
            <span>Medication alerts</span>
            <strong>3</strong>
          </div>
          <div className="summary-card">
            <span>Missed dose warnings</span>
            <strong>2</strong>
          </div>
          <div className="summary-card">
            <span>Risk level</span>
            <strong>Moderate</strong>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Profile;
