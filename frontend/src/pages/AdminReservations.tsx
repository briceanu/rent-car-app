import { useEffect, useState } from 'react';
import { FiCalendar, FiMapPin, FiClock, FiDollarSign } from 'react-icons/fi';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import env from '../config/env';
import { Reservation } from '../types';
import './ActiveReservations.css';

async function verifyAdmin(token: string): Promise<boolean> {
    try {
        const response = await fetch(`${env.apiBaseUrl}/v1/admin/check`, {
            headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) return false;
        const data = await response.json();
        return Array.isArray(data.scopes) && data.scopes.includes("admin");
    } catch {
        return false;
    }
}

function getReservationStatusColor(reservation: Reservation): 'red' | 'green' {
    const now = new Date();
    const end = new Date(reservation.end_datetime);
    if (end < now) return 'red';
    else return 'green';
}

function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

async function fetchReservations(): Promise<Reservation[]> {
    const token = localStorage.getItem('access_token');

    if (!token) {
        throw new Error('No access token found');
    }

    const response = await fetch(`${env.apiBaseUrl}/v1/admin/reservations`, {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `Failed to fetch reservations: ${response.statusText}`);
    }

    return response.json();
}

const AdminReservations = () => {
    const [isAdmin, setIsAdmin] = useState(false);
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem("access_token");
        if (token) {
            verifyAdmin(token).then((valid) => {
                setIsAdmin(valid);
                setChecking(false);
            });
        } else {
            setChecking(false);
        }
    }, []);

    const { data: reservations, isLoading, error } = useQuery<Reservation[]>({
        queryKey: ['admin-reservations'],
        queryFn: fetchReservations,
        enabled: isAdmin,
        retry: 1,
    });

    useEffect(() => {
        if (error) {
            toast.error(error instanceof Error ? error.message : 'Failed to load reservations');
        }
    }, [error]);

    if (checking) {
        return (
            <div className="admin-page">
                <div className="spinner"></div>
            </div>
        );
    }

    if (!isAdmin) {
        return (
            <div className="reservations-page">
                <div className="reservations-empty">
                    <h2>Access Denied</h2>
                    <p>You must be an admin to view reservations.</p>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="reservations-page">
                <div className="reservations-header">
                    <h1>All Reservations</h1>
                    <p>Manage all customer bookings</p>
                </div>
                <div className="reservations-loading">
                    <p>Loading reservations...</p>
                </div>
            </div>
        );
    }

    if (!reservations || reservations.length === 0) {
        return (
            <div className="reservations-page">
                <div className="reservations-header">
                    <h1>All Reservations</h1>
                    <p>Manage all customer bookings</p>
                </div>
                <div className="reservations-empty">
                    <FiCalendar size={64} strokeWidth={1} />
                    <h2>No reservations found</h2>
                    <p>Customer reservations will appear here when bookings are made.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="reservations-page">
            <div className="reservations-header">
                <h1>All Reservations</h1>
                <p>Manage all customer bookings ({reservations.length} total)</p>
            </div>

            <div className="reservations-list">
                {reservations.map((reservation) => {
                    const statusColor = getReservationStatusColor(reservation);
                    const isExpired = statusColor === 'red';

                    return (
                        <div
                            key={reservation.reservation_id}
                            className={`reservation-card reservation-card-${statusColor}`}
                        >
                            <div className="reservation-card-header">
                                <div className="reservation-status">
                                    <span className={`status-badge status-badge-${statusColor}`}>
                                        {isExpired ? 'Expired' : 'Active'}
                                    </span>
                                    <span className="reservation-id">ID: {reservation.reservation_id.substring(0, 8)}</span>
                                </div>
                                <div className="reservation-price-highlight">
                                    ${reservation.total_price.toFixed(2)}
                                </div>
                            </div>

                            <div className="reservation-details">
                                <div className="reservation-detail-item">
                                    <FiClock className="detail-icon" />
                                    <div className="detail-content">
                                        <span className="detail-label">Start</span>
                                        <span className="detail-value">{formatDate(reservation.start_datetime)}</span>
                                    </div>
                                </div>

                                <div className="reservation-detail-item">
                                    <FiClock className="detail-icon" />
                                    <div className="detail-content">
                                        <span className="detail-label">End</span>
                                        <span className="detail-value">{formatDate(reservation.end_datetime)}</span>
                                    </div>
                                </div>

                                <div className="reservation-detail-item">
                                    <FiMapPin className="detail-icon" />
                                    <div className="detail-content">
                                        <span className="detail-label">Pickup</span>
                                        <span className="detail-value">{reservation.pickup_location}</span>
                                    </div>
                                </div>

                                <div className="reservation-detail-item">
                                    <FiMapPin className="detail-icon" />
                                    <div className="detail-content">
                                        <span className="detail-label">Dropoff</span>
                                        <span className="detail-value">{reservation.dropoff_location}</span>
                                    </div>
                                </div>

                                <div className="reservation-detail-item">
                                    <FiDollarSign className="detail-icon" />
                                    <div className="detail-content">
                                        <span className="detail-label">Price per day</span>
                                        <span className="detail-value">${reservation.price_per_day.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="reservation-footer">
                                <div className="reservation-meta">
                                    <span>Status: {reservation.status}</span>
                                    <span>Car ID: {reservation.car_id.substring(0, 8)}</span>
                                    <span>User ID: {reservation.user_id.substring(0, 8)}</span>
                                </div>
                                <div className="reservation-created">
                                    Created: {formatDate(reservation.created_at)}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default AdminReservations;
