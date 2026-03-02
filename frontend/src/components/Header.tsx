import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import env from '../config/env';
import { VscAccount } from "react-icons/vsc";
import { TbLogout2 } from "react-icons/tb";
import './Header.css';

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem('refresh_token'));
  }, [location]);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleLogout = async () => {
    const token = localStorage.getItem('refresh_token');
    try {
      await fetch(`${env.apiBaseUrl}/v1/user/logout`, {
        method: 'POST',
        headers: { token: token || '' },
      });
    } catch {
      // logout even if request fails
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setIsLoggedIn(false);
    window.dispatchEvent(new CustomEvent('auth-change'));
    navigate('/');
  };

  return (
    <header className="header">
      <div className="header-container container">
        <Link to="/" className="logo" onClick={closeMenu}>
          <span className="logo-text">RentCar</span>
        </Link>

        <button
          className={`hamburger ${isMenuOpen ? 'active' : ''}`}
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <nav className={`nav ${isMenuOpen ? 'active' : ''}`}>
          <Link
            to="/"
            className={`nav-link ${isActive('/') ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Home
          </Link>
          <Link
            to="/cars"
            className={`nav-link ${isActive('/cars') ? 'active' : ''}`}
            onClick={closeMenu}
          >
            Cars
          </Link>

          {isLoggedIn && (
            <Link
              to="/active-reservations"
              className={`nav-link ${isActive('/active-reservations') ? 'active' : ''}`}
              onClick={closeMenu}
            >
              My Reservations
            </Link>
          )}

          {isLoggedIn ? (
            <button
              className="auth-icon-btn auth-icon-btn--logout"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
            >
              <TbLogout2 size={20} />
            </button>
          ) : (
            <Link
              to="/login"
              className="auth-icon-btn auth-icon-btn--login"
              onClick={closeMenu}
              title="Login"
              aria-label="Login"
            >
              <VscAccount size={20} />

            </Link>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Header;
