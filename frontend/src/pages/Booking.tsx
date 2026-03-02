import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { PiDoorOpen } from "react-icons/pi";
import { MdAirlineSeatReclineNormal, MdLuggage } from "react-icons/md";
import { TbSnowflake, TbManualGearbox } from "react-icons/tb";
import { BsFuelPump } from "react-icons/bs";
import { IoCarSportOutline } from "react-icons/io5";
import env from "../config/env";
import "./Booking.css";

const stripePromise = loadStripe(env.stripePublicKey ?? "");

const LOCATIONS = ["Bucuresti", "Galati", "Constanta", "Iasi", "Suceava"];

interface Car {
  car_id: string;
  registration_number: string;
  brand: string;
  model: string;
  transmission_type: string;
  doors: number;
  passenger_capacity: number;
  fuel_type: string;
  car_class: string;
  trunk_size: number;
  price_per_day: number;
  has_ac: boolean;
  location: string;
  car_status: string;
  images: string[];
  total_price: number;
}

interface LocationState {
  car: Car;
  start_date: string;
  end_date: string;
}

interface BookingResponse {
  reservation_id: string;
  client_secret: string;
  total_price: number;
  currency: string;
}

const calcDays = (start: string, end: string): number => {
  if (!start || !end) return 0;
  const diff = new Date(end).getTime() - new Date(start).getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

// Must be rendered inside <Elements> to use stripe hooks
const PaymentStep = ({
  totalPrice,
}: {
  totalPrice: number;
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setPaying(true);
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/active-reservations`,
      },
      redirect: "if_required",
    });

    if (error) {
      toast.error(error.message ?? "Payment failed.");
      setPaying(false);
    } else {
      toast.success("Payment successful! Your car is booked.");
      navigate("/active-reservations");
    }
  };

  return (
    <form className="booking-form" onSubmit={handlePay}>
      <div className="booking-payment-header">
        <h3>Payment Details</h3>
        <p>
          Total:{" "}
          <strong>
            {totalPrice.toFixed(2)} {"EUR"}
          </strong>
        </p>
      </div>
      <PaymentElement />
      <button
        type="submit"
        className="booking-submit-btn"
        disabled={paying || !stripe}
      >
        {paying
          ? "Processing..."
          : `Pay ${totalPrice.toFixed(2)} ${"EUR"}`}
      </button>
    </form>
  );
};

const Booking = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState | null;
  const car = state?.car ?? null;

  const [startDate, setStartDate] = useState(state?.start_date ?? "");
  const [endDate, setEndDate] = useState(state?.end_date ?? "");
  const [pickupLocation, setPickupLocation] = useState(
    LOCATIONS.includes(car?.location ?? "") ? (car?.location ?? "") : ""
  );
  const [dropoffLocation, setDropoffLocation] = useState(
    LOCATIONS.includes(car?.location ?? "") ? (car?.location ?? "") : ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [bookingData, setBookingData] = useState<BookingResponse | null>(null);

  if (!car) {
    return (
      <div className="booking-page">
        <div className="booking-no-car">
          <p>No car selected. Please go back and choose a car.</p>
          <button className="booking-back-btn" onClick={() => navigate("/cars")}>
            Back to Cars
          </button>
        </div>
      </div>
    );
  }

  const days = calcDays(startDate, endDate);
  const estimatedTotal = days > 0 ? (car.price_per_day * days).toFixed(2) : "—";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!startDate || !endDate) {
      toast.error("Please select start and end dates.");
      return;
    }
    if (days <= 0) {
      toast.error("End date must be after start date.");
      return;
    }

    const token = localStorage.getItem("access_token");
    if (!token) {
      toast.error("You must be logged in to book a car.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${env.apiBaseUrl}/v1/book-car`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          car_id: car.car_id,
          start_datetime: startDate,
          end_datetime: endDate,
          pickup_location: pickupLocation,
          dropoff_location: dropoffLocation,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const message =
          typeof data.detail === "string"
            ? data.detail
            : Array.isArray(data.detail)
              ? data.detail.map((err: { msg: string }) => err.msg).join(", ")
              : JSON.stringify(data);
        throw new Error(message);
      }

      setBookingData(data as BookingResponse);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="booking-page">
      <div className="booking-container">
        <button
          className="booking-back-btn"
          onClick={() => (bookingData ? setBookingData(null) : navigate(-1))}
        >
          &larr; Back
        </button>

        <h1 className="booking-title">Book Your Car</h1>

        <div className="booking-layout">
          {/* Car summary — always visible */}
          <div className="booking-car-card">
            {car.images && car.images.length > 0 && (
              <img
                className="booking-car-image"
                src={car.images[0]}
                alt={`${car.brand} ${car.model}`}
              />
            )}
            <div className="booking-car-info">
              <h2 className="booking-car-name">
                {car.brand} {car.model}
              </h2>
              <div className="booking-car-details">
                <span className="car-detail">
                  <PiDoorOpen size={15} />
                  {car.doors} doors
                </span>
                <span className="car-detail">
                  <MdAirlineSeatReclineNormal size={15} />
                  {car.passenger_capacity} seats
                </span>
                <span className="car-detail">
                  <MdLuggage size={15} />
                  {car.trunk_size}L
                </span>
                {car.has_ac && (
                  <span className="car-detail">
                    <TbSnowflake size={15} />
                    A/C
                  </span>
                )}
                <span className="car-detail">
                  <TbManualGearbox size={15} />
                  {car.transmission_type}
                </span>
                <span className="car-detail">
                  <BsFuelPump size={15} />
                  {car.fuel_type}
                </span>
                <span className="car-detail">
                  <IoCarSportOutline size={15} />
                  {car.car_class}
                </span>
              </div>
              <div className="booking-car-price-row">
                <span className="booking-price-per-day">
                  {car.price_per_day} &euro;/day
                </span>
                {days > 0 && !bookingData && (
                  <span className="booking-estimated-total">
                    {days} day{days !== 1 ? "s" : ""} &mdash; Est. total:{" "}
                    <strong>{estimatedTotal} &euro;</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Step 1: booking form  |  Step 2: Stripe payment */}
          {bookingData ? (
            <Elements
              stripe={stripePromise}
              options={{ clientSecret: bookingData.client_secret }}
            >
              <PaymentStep
                totalPrice={bookingData.total_price}
              />
            </Elements>
          ) : (
            <form className="booking-form" onSubmit={handleSubmit}>
              <div className="booking-form-row">
                <div className="booking-form-group">
                  <label htmlFor="start_date">Pick-up Date &amp; Time</label>
                  <input
                    id="start_date"
                    type="datetime-local"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </div>
                <div className="booking-form-group">
                  <label htmlFor="end_date">Return Date &amp; Time</label>
                  <input
                    id="end_date"
                    type="datetime-local"
                    value={endDate}
                    min={startDate ? startDate.split("T")[0] : undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="booking-form-row">
                <div className="booking-form-group">
                  <label htmlFor="pickup_location">Pick-up Location</label>
                  <select
                    id="pickup_location"
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    required
                  >
                    <option value="">Select city...</option>
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </div>
                <div className="booking-form-group">
                  <label htmlFor="dropoff_location">Drop-off Location</label>
                  <select
                    id="dropoff_location"
                    value={dropoffLocation}
                    onChange={(e) => setDropoffLocation(e.target.value)}
                    required
                  >
                    <option value="">Select city...</option>
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="booking-summary">
                <span>Total</span>
                <span className="booking-summary-total">{estimatedTotal} &euro;</span>
              </div>

              <button
                type="submit"
                className="booking-submit-btn"
                disabled={submitting}
              >
                {submitting ? "Booking..." : "Book Now"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Booking;
