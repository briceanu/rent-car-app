import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import env from '../config/env';
import compactImg from '../assets/compact.jpg';
import economyImg from '../assets/economy.png';
import luxuryImg from '../assets/luxury.jpg';
import standardImg from '../assets/standard.jpg';
import suvImg from '../assets/suv.jpg';
import './Home.css';

type CategoryStat = { total: number; price: number | null };

type CarClassData = {
  'total number of cars': number;
  'lowset price': number | null;
  car_category: string;
};

const CATEGORIES: { key: string; label: string; img: string }[] = [
  { key: 'economy', label: 'Economy', img: economyImg },
  { key: 'compact', label: 'Compact', img: compactImg },
  { key: 'suv', label: 'SUV', img: suvImg },
  { key: 'luxury', label: 'Luxury', img: luxuryImg },
  { key: 'standard', label: 'Standard', img: standardImg },
];

const Home = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [categoryStats, setCategoryStats] = useState<Record<string, CategoryStat>>({});
  const [statsLoaded, setStatsLoaded] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${env.apiBaseUrl}/v1/total-number-of-cars`)
      .then(r => r.json())
      .then((data: CarClassData[]) => {
        const stats: Record<string, CategoryStat> = {};
        data.forEach(item => {
          stats[item.car_category] = {
            total: item['total number of cars'],
            price: item['lowset price'],
          };
        });
        setCategoryStats(stats);
        setStatsLoaded(true);
      })
      .catch(() => { setStatsLoaded(true); });
  }, []);

  useEffect(() => {
    const check = () => setIsLoggedIn(!!localStorage.getItem('refresh_token'));
    check();
    window.addEventListener('auth-change', check);
    return () => window.removeEventListener('auth-change', check);
  }, []);

  const handleLogout = async () => {
    const token = localStorage.getItem('refresh_token');
    try {
      await fetch(`${env.apiBaseUrl}/v1/user/logout`, {
        method: 'POST',
        headers: { token: token || '' },
      });
    } catch {
      // logout even if the request fails
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setIsLoggedIn(false);
    navigate('/');
  };

  return (
    <div className="home-page">
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <h1 className="hero-title">Find Your Perfect Ride</h1>
            <p className="hero-subtitle">
              Explore our wide selection of quality vehicles at unbeatable prices.
              Book online in minutes and hit the road with confidence.
            </p>

            <div className="hero-auth">
              {isLoggedIn ? (
                <button className="hero-auth-link" onClick={handleLogout}>
                  Logout
                </button>
              ) : (
                <>
                  <span className="hero-auth-text">New here?</span>
                  <Link to="/register" className="hero-auth-link">Create an account</Link>
                  <span className="hero-auth-divider"></span>
                  <Link to="/login" className="hero-auth-link">Sign in</Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
      <section className="categories">
        <div className="container">
          <div className="categories-row">
            {CATEGORIES.map(({ key, label, img }) => {
              const stat = categoryStats[key];
              return (
                <div
                  key={key}
                  className="category-card"
                  style={{ backgroundImage: `url(${img})`, cursor: 'pointer' }}
                  onClick={() => {
                    const pad = (n: number) => String(n).padStart(2, '0');
                    const fmt = (d: Date) =>
                      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
                    const now = new Date();
                    const twoDaysLater = new Date(now);
                    twoDaysLater.setDate(twoDaysLater.getDate() + 2);
                    navigate(`/cars?car_class=${key}&start_date=${encodeURIComponent(fmt(now))}&end_date=${encodeURIComponent(fmt(twoDaysLater))}`);
                  }}
                >
                  <div className="category-card__overlay" />
                  <div className="category-card__content">
                    <p className="category-card__name">{label}</p>
                    {!statsLoaded ? (
                      <p className="category-card__total">Loading...</p>
                    ) : stat ? (
                      <>
                        <p className="category-card__total">{stat.total} {stat.total === 1 ? 'car' : 'cars'} available</p>
                        {stat.price != null && (
                          <p className="category-card__price">From ${stat.price}/day</p>
                        )}
                      </>
                    ) : (
                      <p className="category-card__total">0 cars available</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <section className="offers">
        <div className="container">
          <h2 className="section-title">Today's car rental and van rental offers</h2>
          <div className="offers-row">
            <div className="offer-card offer-card--protect">
              <div className="offer-card__content">
                <h3 className="offer-card__title">Book<br />Now</h3>
                <p className="offer-card__desc">Relax, you're fully protected.</p>
                <Link to="/cars" className="offer-card__btn">Book now</Link>
              </div>
            </div>
            <div className="offer-card offer-card--business">
              <div className="offer-card__content">
                <span className="offer-card__label">UP TO</span>
                <h3 className="offer-card__discount">20%<br /><span>OFF</span></h3>
                <p className="offer-card__desc">Enjoy our business deals</p>
                <Link to="/cars" className="offer-card__btn">Subscribe now and benefit from special discount</Link>
              </div>
            </div>
            <div className="offer-card offer-card--italy">
              <div className="offer-card__content">
                <span className="offer-card__label">SAVE UP TO</span>
                <h3 className="offer-card__discount">15%<br /><span>NOW</span></h3>
                <p className="offer-card__desc">Rent a car in Italy</p>
                <p className="offer-card__sub">and discover this marvelous country on the road!</p>
              </div>
            </div>
            <div className="offer-card offer-card--france">
              <div className="offer-card__content">
                <span className="offer-card__label">UP TO</span>
                <h3 className="offer-card__discount">10%<br /><span>OFF</span></h3>
                <p className="offer-card__desc">Discover France</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="places">
        <a
          href="https://www.europcar.com/editorial/places-to-see/the-top-10-destinations-to-visit-in-the-usa"
          target="_blank"
          rel="noopener noreferrer"
          className="places-inner"
        >
          <div className="places-text">
            <h3 className="places-title">
              Places to see<br />
              <span>Where are you going to spend your holidays in the US?</span>
            </h3>
            <p className="places-desc">
              Discover our top 10 destinations in the USA for your breaks. It is a wonderful time to
              enjoy the United States of America with your family, as a couple or with friends.
            </p>
          </div>
          <div className="places-image" />
        </a>
      </section>




      <section className="why-us">
        <div className="container">
          <h2 className="section-title">Why Eurocars?</h2>
          <div className="why-us-grid">
            <div className="why-us-card">
              <h3 className="why-us-card__title">Reduce Excess To Zero, Care Free</h3>
              <p className="why-us-card__desc">We offer the lowest excess, zero excess with full protection.</p>
            </div>
            <div className="why-us-card">
              <h3 className="why-us-card__title">Lowest Insurance, Save Money</h3>
              <p className="why-us-card__desc">Direct insurance from provider, no extra protection at desk.</p>
            </div>
            <div className="why-us-card">
              <h3 className="why-us-card__title">15 Years Experience</h3>
              <p className="why-us-card__desc">Express satisfaction for well run services.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="fleet">
        <div className="container">
          <h3 className="fleet-title">A fleet that meets your needs</h3>
          <p className="fleet-subtitle">Take the opportunity to test the new models</p>
          <div className="fleet-grid">

            <div className="fleet-item">
              <h4 className="fleet-card__name">City car</h4>
              <Link to="/car-rental" className="fleet-card__link">
                <p className="fleet-card__desc">
                  These range from compact and fuel-efficient city to eco-friendly model
                </p>
                <div className="fleet-card fleet-card--city">
                  <div className="fleet-card__content">
                  </div>
                </div>

              </Link>
            </div>

            <div className="fleet-item">
              <h4 className="fleet-card__name">Premium</h4>
              <a href="#" className="fleet-card__link">
                <p className="fleet-card__desc">
                  You can choose from a wide range of premium vehicles made by legendary manufacturers
                </p>
                <div className="fleet-card fleet-card--premium">
                  <div className="fleet-card__content">

                  </div>
                </div>
              </a>
            </div>

            <div className="fleet-item">
              <h4 className="fleet-card__name">Electric</h4>
              <a href="#" className="fleet-card__link">
                <p className="fleet-card__desc">
                  Discover our models of electric, hybrid or plug-in vehicles
                </p>
                <div className="fleet-card fleet-card--electric">
                  <div className="fleet-card__content">

                  </div>
                </div>
              </a>
            </div>

            <div className="fleet-item">
              <h4 className="fleet-card__name">Vans & Trucks</h4>
              <a href="#" className="fleet-card__link">
                <p className="fleet-card__desc">
                  You're looking for a SUV for your business or leisure trip?
                </p>
                <div className="fleet-card fleet-card--van">
                  <div className="fleet-card__content">

                  </div>
                </div>
              </a>
            </div>

          </div>

        </div>
      </section >



      <section className="cta">
        <div className="container">
          <div className="cta-content">
            <h2>Ready to Get Started?</h2>
            <p>Browse our collection and book your perfect car today.</p>
            <Link to="/cars" className="cta-btn">View All Cars</Link>
          </div>
        </div>
      </section>
    </div >
  );
};

export default Home;
