import { useEffect, useState } from 'react';
import { FiCalendar, FiMapPin, FiClock, FiXCircle } from 'react-icons/fi';
import { toast } from 'react-toastify';
import env from '../config/env';
import './ActiveReservations.css';

interface Reservation {
  reservation_id: string;
  car_id: string;
  start_datetime: string;
  end_datetime: string;
  pickup_location: string;
  dropoff_location: string;
  price_per_day: number;
  total_price: number;
  status: string;
  payment_status: string;
  stripe_payment_intent_id: string | null;
  created_at: string;
}

const fmt = (dt: string) =>
  new Date(dt).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const ActiveReservations = () => {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const handleCancelConfirm = async () => {
    if (!confirmCancelId) return;
    setCancelling(true);
    const token = localStorage.getItem('access_token');
    try {
      const res = await fetch(
        `${env.apiBaseUrl}/v1/cancel-reservation?reservation_id=${confirmCancelId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.detail ?? 'Failed to cancel reservation.');
      }
      setReservations((prev) =>
        prev.map((r) =>
          r.reservation_id === confirmCancelId ? { ...r, status: 'cancelled' } : r
        )
      );
      toast.success('Reservation cancelled successfully.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setCancelling(false);
      setConfirmCancelId(null);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    fetch(`${env.apiBaseUrl}/v1/user/reservations`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load reservations.');
        return res.json();
      })
      .then((data: Reservation[]) => setReservations(data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="reservations-page">
      <div className="reservations-header">
        <h1>Active Reservations</h1>
        <p>Your currently rented vehicles</p>
      </div>

      {loading && <div className="reservations-loading">Loading reservations...</div>}

      {error && <div className="reservations-loading">{error}</div>}

      {!loading && !error && reservations.length === 0 && (
        <div className="reservations-empty">
          <FiCalendar size={64} strokeWidth={1} />
          <h2>No active reservations</h2>
          <p>When you rent a car, your active bookings will appear here.</p>
        </div>
      )}

      {!loading && !error && reservations.length > 0 && (
        <div className="reservations-list">
          {reservations.map((r) => {
            const isActive = r.status.toLowerCase() === 'active';
            return (
              <div
                key={r.reservation_id}
                className={`reservation-card ${isActive ? 'reservation-card-green' : 'reservation-card-red'}`}
              >
                <div className="reservation-card-header">
                  <div className="reservation-status">
                    <span className={`status-badge ${isActive ? 'status-badge-green' : 'status-badge-red'}`}>
                      {r.status}
                    </span>
                    <span className={`status-badge ${isActive ? 'status-badge-green' : 'status-badge-red'}`}>
                      {r.payment_status}
                    </span>
                    <span className="reservation-id">#{r.reservation_id.slice(0, 8)}</span>
                  </div>
                  <span className="reservation-price-highlight">{r.total_price.toFixed(2)} €</span>
                </div>

                <div className="reservation-details">
                  <div className="reservation-detail-item">
                    <FiClock size={16} className="detail-icon" />
                    <div className="detail-content">
                      <span className="detail-label">Pick-up</span>
                      <span className="detail-value">{fmt(r.start_datetime)}</span>
                    </div>
                  </div>
                  <div className="reservation-detail-item">
                    <FiClock size={16} className="detail-icon" />
                    <div className="detail-content">
                      <span className="detail-label">Return</span>
                      <span className="detail-value">{fmt(r.end_datetime)}</span>
                    </div>
                  </div>
                  <div className="reservation-detail-item">
                    <FiMapPin size={16} className="detail-icon" />
                    <div className="detail-content">
                      <span className="detail-label">Pick-up location</span>
                      <span className="detail-value">{r.pickup_location}</span>
                    </div>
                  </div>
                  <div className="reservation-detail-item">
                    <FiMapPin size={16} className="detail-icon" />
                    <div className="detail-content">
                      <span className="detail-label">Drop-off location</span>
                      <span className="detail-value">{r.dropoff_location}</span>
                    </div>
                  </div>
                </div>

                <div className="reservation-footer">
                  <div className="reservation-meta">
                    <span>{r.price_per_day.toFixed(2)} €/day</span>
                  </div>
                  <span className="reservation-created">
                    Booked on {fmt(r.created_at)}
                  </span>
                  {r.status !== 'cancelled' && (
                    <button
                      className="cancel-btn"
                      onClick={() => setConfirmCancelId(r.reservation_id)}
                    >
                      <FiXCircle size={15} />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {confirmCancelId && (
        <div className="modal-overlay">
          <div className="modal">
            <FiXCircle size={40} className="modal-icon" />
            <h2>Cancel Reservation</h2>
            <p>Are you sure you want to cancel this booking? This action cannot be undone.</p>
            <div className="modal-actions">
              <button
                className="modal-btn-secondary"
                onClick={() => setConfirmCancelId(null)}
                disabled={cancelling}
              >
                Keep Booking
              </button>
              <button
                className="modal-btn-danger"
                onClick={handleCancelConfirm}
                disabled={cancelling}
              >
                {cancelling ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActiveReservations;
