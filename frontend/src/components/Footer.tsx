import { Link } from 'react-router-dom';
import { FaFacebookF, FaTwitter, FaInstagram } from 'react-icons/fa';
import { FiMapPin, FiPhone, FiMail } from 'react-icons/fi';
import './Footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-content container">
        <div className="footer-section">
          <h3 className="footer-title">RentCar</h3>
          <p className="footer-description">
            Your trusted partner for affordable and reliable car rentals.
            We make it easy to find the perfect vehicle for your journey.
          </p>
          <div className="social-links">
            <a href="#" className="social-link" aria-label="Facebook">
              <FaFacebookF size={20} />
            </a>
            <a href="#" className="social-link" aria-label="Twitter">
              <FaTwitter size={20} />
            </a>
            <a href="#" className="social-link" aria-label="Instagram">
              <FaInstagram size={20} />
            </a>
          </div>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Quick Links</h4>
          <ul className="footer-links">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/cars">Browse Cars</Link></li>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/contact">Contact</Link></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Services</h4>
          <ul className="footer-links">
            <li><a href="#">Car Rental</a></li>
            <li><a href="#">Long-term Lease</a></li>
            <li><a href="#">Corporate Solutions</a></li>
            <li><a href="#">Airport Transfer</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Support</h4>
          <ul className="footer-links">
            <li><a href="#">FAQ</a></li>
            <li><a href="#">Terms & Conditions</a></li>
            <li><a href="#">Privacy Policy</a></li>
            <li><a href="#">Help Center</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4 className="footer-heading">Contact Info</h4>
          <ul className="contact-info">
            <li>
              <FiMapPin size={20} />
              <span>123 Main Street, City, Country</span>
            </li>
            <li>
              <FiPhone size={20} />
              <span>+1 (555) 123-4567</span>
            </li>
            <li>
              <FiMail size={20} />
              <span>info@rentcar.com</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container">
          <p>&copy; {currentYear} RentCar. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
