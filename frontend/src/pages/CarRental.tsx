import { FiMapPin, FiZap, FiCpu } from 'react-icons/fi';
import { GoCodeReview } from "react-icons/go";
import './CarRental.css';

const CarRental = () => {
  return (
    <div className="carrental-page">
      <section className="carrental-hero">
        <div className="container">
          <h2 className="carrental-hero__title">Car Rental with Rentcar</h2>
        </div>
      </section>

      <section className="carrental-about">
        <div className="container">
          <img
            className="carrental-about__img"
            src="https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?auto=format&fit=crop&w=1200&q=80"
            alt="Woman wearing sunglasses looking through car window"

          />
          <div className="carrental-about__body">
            <h3 className="carrental-about__title">Car Hire with Rentcar</h3>
            <p className="carrental-about__desc">
              European leader in car rental, Rentcar, is present in more than 140 countries thanks
              to a solid network of agencies to adapt to all the needs of hiring a car. You'll find
              Europcar right here in America, and in over 160 countries around the globe. With
              thousands of stations in easily accessible locations in both the popular cities and
              quieter suburbs of the world; it will be hard for you to miss us. You will find many
              of our stations waiting for you upon arrival at the airports or railway stations, or
              as you decide to begin an impromptu road trip from the city, in popular locations such
              as Barcelona and London.
            </p>
          </div>
        </div>
      </section>

      <section className="carrental-stats">
        <div className="container">
          <div className="carrental-stats__row">
            <div className="carrental-stats__item">
              <FiMapPin className="carrental-stats__icon" />
              <p>3835 Rentcar locations in over 140 countries</p>
            </div>
            <div className="carrental-stats__item">
              <GoCodeReview className="carrental-stats__icon" />
              <p>The alliance between performance and ecology</p>
            </div>
            <div className="carrental-stats__item">
              <FiZap className="carrental-stats__icon" />
              <p>The largest fast charging network in Europe</p>
            </div>
            <div className="carrental-stats__item">
              <FiCpu className="carrental-stats__icon" />
              <p>Vehicles with the latest technology</p>
            </div>
          </div>
        </div>
      </section>

      <section className="carrental-rental">
        <div className="container">
          <div className="carrental-rental__inner">
            <div className="carrental-rental__text">
              <h3 className="carrental-rental__title">Long & Short-Term Car Rental</h3>
              <p>
                To ensure that your trip runs smoothly, you can rent a car from us for as long as
                you want. Need a car for a day or two to help you get around for the weekend? No
                worries, our daily rental service will have you on the road in no time.
              </p>
              <p>
                Whether you want to rent a car for a weekend or for a longer period of time,
                Europcar offers you the possibility to rent a car by duration in order to adapt
                your needs to your stay.
              </p>
              <p>
                A more popular option is our weekly car hire, these rentals are spot on for a
                family road trip or holiday. If you are after a vehicle for a longer period but
                don't want to commit to buying a car, give our monthly rentals a go.
              </p>
            </div>
            <img
              className="carrental-rental__img"
              src="https://images.unsplash.com/photo-1517947424316-44ea5adf6493?auto=format&fit=crop&w=900&q=80"

              alt="Man holding a car key"
            />
          </div>
        </div>
      </section>
    </div>
  );
};

export default CarRental;
