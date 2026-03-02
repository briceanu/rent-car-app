import { Link } from 'react-router-dom';
import { FiSettings, FiCalendar, FiArrowRight } from 'react-icons/fi';
import './Account.css';

const Account = () => {
  return (
    <div className="account-page">
      <div className="account-header">
        <h1>My Account</h1>
        <p>Manage your profile and reservations</p>
      </div>
      <div className="account-grid">
        <Link to="/update" className="account-card account-card--settings">
          <div className="account-card-overlay">
            <div className="account-card-icon">
              <FiSettings size={32} />
            </div>
            <h2>Account Settings</h2>
            <p>Update your username, email, and password</p>
            <span className="account-card-arrow">
              <FiArrowRight size={20} />
            </span>
          </div>
        </Link>

        <Link to="/active-reservations" className="account-card account-card--reservations">
          <div className="account-card-overlay">
            <div className="account-card-icon">
              <FiCalendar size={32} />
            </div>
            <h2>Active Reservations</h2>
            <p>View your currently rented cars and bookings</p>
            <span className="account-card-arrow">
              <FiArrowRight size={20} />
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default Account;
