import { useState, useEffect, type FormEvent } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "react-toastify";
import env from "../config/env";
import DateTimePicker from "../components/DateTimePicker";
import { PiDoorOpen } from "react-icons/pi";
import { MdAirlineSeatReclineNormal, MdLuggage } from "react-icons/md";
import { TbSnowflake, TbManualGearbox } from "react-icons/tb";
import { BsFuelPump } from "react-icons/bs";
import { IoCarSportOutline } from "react-icons/io5";
import { FiFilter, FiX, FiZoomIn, FiChevronLeft, FiChevronRight, FiStar, FiSend } from "react-icons/fi";
import { IoIosGitCompare } from "react-icons/io";
import { GiCarKey } from "react-icons/gi";
import { MdRateReview } from "react-icons/md";
import "./Cars.css";

const locations = [
  "Bucuresti", "Galati", "Constanta", "Iasi", "Suceava",
  "Cluj-Napoca", "Timisoara", "Brasov", "Oradea", "Sibiu", "Craiova",
];

const transmissions = ["manual", "automatic"];
const carClasses = ["economy", "compact", "suv", "luxury", "standard"];
const seatOptions = [2, 5, 7];
const limitOptions = [10, 20, 30];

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

interface Review {
  review_id: string;
  user_id: string;
  car_id: string;
  rating: number;
  description: string;
}

const fetchReviews = async (carId: string): Promise<Review[]> => {
  const token = localStorage.getItem("access_token");
  const response = await fetch(`${env.apiBaseUrl}/v1/reviews?car_id=${carId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await response.json();
  if (!response.ok) {
    const message = typeof data.detail === "string" ? data.detail : JSON.stringify(data);
    throw new Error(message);
  }
  return data;
};

const submitReview = async (carId: string, rating: number, description: string): Promise<void> => {
  const token = localStorage.getItem("access_token");
  const response = await fetch(`${env.apiBaseUrl}/v1/create-review`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ car_id: carId, rating, description }),
  });
  const data = await response.json();
  if (!response.ok) {
    const message = typeof data.detail === "string" ? data.detail : JSON.stringify(data);
    throw new Error(message);
  }
};

interface SearchParams {
  location: string;
  start_date: string;
  end_date: string;
  transmission_type: string;
  car_class: string;
  seats: string;
  min_price: string;
  max_price: string;
  sort_by: string;
  limit: number;
  offset: number;
}

const fetchCars = async (searchParams: SearchParams): Promise<Car[]> => {
  const params = new URLSearchParams({
    location: searchParams.location,
    start_date: searchParams.start_date,
    end_date: searchParams.end_date,
  });

  if (searchParams.transmission_type) params.append("transmission_type", searchParams.transmission_type);
  if (searchParams.car_class) params.append("car_class", searchParams.car_class);
  if (searchParams.seats) params.append("seats", searchParams.seats);
  if (searchParams.min_price) params.append("min_price", searchParams.min_price);
  if (searchParams.max_price) params.append("max_price", searchParams.max_price);
  if (searchParams.sort_by) params.append("sort_by", searchParams.sort_by);
  params.append("limit", String(searchParams.limit));
  params.append("offset", String(searchParams.offset));

  const response = await fetch(`${env.apiBaseUrl}/v1/cars?${params}`);
  const data = await response.json();

  if (!response.ok) {
    let message: string;
    if (Array.isArray(data.detail)) {
      message = data.detail.map((err: { msg: string }) => err.msg).join(", ");
    } else if (typeof data.detail === "string") {
      message = data.detail;
    } else {
      message = JSON.stringify(data);
    }
    throw new Error(message);
  }

  return data;
};

const Cars = () => {
  const navigate = useNavigate();
  const [urlParams] = useSearchParams();
  const [location, setLocation] = useState(locations[0]);
  const [startDate, setStartDate] = useState(urlParams.get("start_date") ?? "");
  const [endDate, setEndDate] = useState(urlParams.get("end_date") ?? "");

  // Sidebar filters
  const [transmission, setTransmission] = useState("");
  const [carClass, setCarClass] = useState(urlParams.get("car_class") ?? "");
  const [seats, setSeats] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [limit, setLimit] = useState(3);
  const [offset, setOffset] = useState(0);

  // Gallery state
  const [galleryCarId, setGalleryCarId] = useState<string | null>(null);

  // Committed search params that trigger the query
  const [searchParams, setSearchParams] = useState<SearchParams | null>(null);

  // Auto-search when navigated from category cards
  useEffect(() => {
    const sd = urlParams.get("start_date");
    const ed = urlParams.get("end_date");
    const cc = urlParams.get("car_class");
    if (sd && ed) {
      setSearchParams({
        location,
        start_date: sd,
        end_date: ed,
        transmission_type: "",
        car_class: cc ?? "",
        seats: "",
        min_price: "",
        max_price: "",
        sort_by: "",
        limit,
        offset: 0,
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data: cars = [], error, isLoading } = useQuery<Car[], Error>({
    queryKey: ["cars", searchParams],
    queryFn: () => fetchCars(searchParams!),
    enabled: !!searchParams,
  });

  const hasNextPage = cars.length > limit;

  // Only show `limit` cars
  const visibleCars = hasNextPage ? cars.slice(0, limit) : cars;

  const triggerSearch = (overrides?: Partial<SearchParams>) => {
    const currentStartDate = overrides?.start_date ?? startDate;
    const currentEndDate = overrides?.end_date ?? endDate;

    if (!currentStartDate || !currentEndDate) return;

    setSearchParams({
      location: overrides?.location ?? location,
      start_date: currentStartDate,
      end_date: currentEndDate,
      transmission_type: overrides?.transmission_type ?? transmission,
      car_class: overrides?.car_class ?? carClass,
      seats: overrides?.seats ?? seats,
      min_price: overrides?.min_price ?? minPrice,
      max_price: overrides?.max_price ?? maxPrice,
      sort_by: overrides?.sort_by ?? sortBy,
      limit: overrides?.limit ?? limit,
      offset: overrides?.offset ?? offset,
    });
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) return;
    setOffset(0);
    triggerSearch({ offset: 0 });
  };

  const handleApplyFilters = () => {
    setOffset(0);
    triggerSearch({ offset: 0 });
  };

  const handleClearFilters = () => {
    setTransmission("");
    setCarClass("");
    setSeats("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("");
    setOffset(0);
    triggerSearch({
      transmission_type: "",
      car_class: "",
      seats: "",
      min_price: "",
      max_price: "",
      sort_by: "",
      offset: 0,
    });
  };

  useEffect(() => {
    if (error) toast.error(error.message);
  }, [error]);

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setOffset(0);
    triggerSearch({ limit: newLimit, offset: 0 });
  };

  const handlePrevPage = () => {
    const newOffset = Math.max(0, offset - limit);
    setOffset(newOffset);
    triggerSearch({ offset: newOffset });
  };

  const handleNextPage = () => {
    const newOffset = offset + limit;
    setOffset(newOffset);
    triggerSearch({ offset: newOffset });
  };

  const currentPage = Math.floor(offset / limit) + 1;

  const hasActiveFilters = transmission || carClass || seats || minPrice || maxPrice || sortBy;
  const searched = !!searchParams;

  const selectedCar = galleryCarId ? cars.find(c => c.car_id === galleryCarId) : null;


  // Reviews state
  const [reviewCarId, setReviewCarId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newDescription, setNewDescription] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const reviewCar = reviewCarId ? cars.find(c => c.car_id === reviewCarId) : null;

  const openReviews = async (carId: string) => {
    setReviewCarId(carId);
    setReviewsLoading(true);
    try {
      const data = await fetchReviews(carId);
      setReviews(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load reviews");
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  const closeReviews = () => {
    setReviewCarId(null);
    setReviews([]);
    setNewRating(5);
    setNewDescription("");
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewCarId) return;
    setSubmittingReview(true);
    try {
      await submitReview(reviewCarId, newRating, newDescription);
      toast.success("Review submitted!");
      setNewRating(5);
      setNewDescription("");
      const data = await fetchReviews(reviewCarId);
      setReviews(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="cars-page">
      <div className="cars-header">
        <h1>Adventure not just a simple car</h1>
        <GiCarKey size={32} />
        <p>Find available vehicles for your trip</p>
      </div>

      <div className="cars-filter-card">
        <form className="cars-filter-form" onSubmit={handleSearch}>
          <div className="cars-filter-group">
            <label htmlFor="filter-location">Location</label>
            <select
              id="filter-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            >
              {locations.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          <DateTimePicker
            label="Pick-up Date"
            value={startDate}
            onChange={setStartDate}
          />

          <DateTimePicker
            label="Return Date"
            value={endDate}
            onChange={setEndDate}
            minDate={startDate ? startDate.split("T")[0] : undefined}
          />

          <button type="submit" className="cars-search-btn" disabled={isLoading}>
            {isLoading ? "Searching..." : "Search"}
          </button>
        </form>
      </div>

      {searched && !isLoading && !error && cars.length === 0 && (
        <div className="cars-empty">
          <p>No cars available for the selected dates and location.</p>
        </div>
      )}

      {searched && (
        <div className="cars-content">
          {/* Mobile filter toggle */}
          <button
            className="cars-filter-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <FiFilter size={16} />
            Filters {hasActiveFilters ? "(active)" : ""}
          </button>

          {/* Sidebar */}
          <aside className={`cars-sidebar${sidebarOpen ? " cars-sidebar--open" : ""}`}>
            <div className="sidebar-header">
              <h3><IoIosGitCompare size={16} />Filters</h3>
              <button className="sidebar-close" onClick={() => setSidebarOpen(false)}>
                <FiX size={18} />
              </button>
            </div>

            <div className="sidebar-group">
              <label>Sort By</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="">Default</option>
                <option value="lower_price">Price: Low to High</option>
                <option value="higher_price">Price: High to Low</option>
              </select>
            </div>

            <div className="sidebar-group">
              <label>Transmission</label>
              <select value={transmission} onChange={(e) => setTransmission(e.target.value)}>
                <option value="">All</option>
                {transmissions.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="sidebar-group">
              <label>Vehicle Type</label>
              <select value={carClass} onChange={(e) => setCarClass(e.target.value)}>
                <option value="">All</option>
                {carClasses.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="sidebar-group">
              <label>Min. Seats</label>
              <select value={seats} onChange={(e) => setSeats(e.target.value)}>
                <option value="">Any</option>
                {seatOptions.map((s) => (
                  <option key={s} value={s}>{s}+</option>
                ))}
              </select>
            </div>

            <div className="sidebar-group">
              <label>Min Price (&euro;)</label>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
              />
            </div>

            <div className="sidebar-group">
              <label>Max Price (&euro;)</label>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="9000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
              />
            </div>

            <div className="sidebar-actions">
              <button className="sidebar-apply-btn" onClick={handleApplyFilters} disabled={isLoading}>
                Apply Filters
              </button>
              {hasActiveFilters && (
                <button className="sidebar-clear-btn" onClick={handleClearFilters}>
                  Clear All
                </button>
              )}
            </div>
          </aside>

          {/* Car grid */}
          <div className="cars-results">
            {cars.length > 0 && (
              <>
                <div className="cars-grid">
                  {visibleCars.map((car) => (
                    <div key={car.car_id} className="car-card">
                      <div className="car-card-image">
                        {car.images && car.images.length > 0 ? (
                          <>
                            <img src={car.images[0]} alt={`${car.brand} ${car.model}`} />
                            <div className="car-image-actions">
                              <button
                                className="car-image-magnifier"
                                onClick={() => setGalleryCarId(car.car_id)}
                                aria-label="View all images"
                              >
                                <FiZoomIn size={20} />
                              </button>
                              <button
                                className="car-image-compare"
                                onClick={() => openReviews(car.car_id)}
                                aria-label="Review car"
                              >
                                <MdRateReview size={20} />
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="car-card-no-image">No Image</div>
                        )}
                      </div>
                      <div className="car-card-body">
                        <h3>{car.brand} {car.model}</h3>
                        <div className="car-card-details">
                          <span className="car-detail"><PiDoorOpen size={16} />{car.doors} doors</span>
                          <span className="car-detail"><MdAirlineSeatReclineNormal size={16} />{car.passenger_capacity} seats</span>
                          <span className="car-detail"><MdLuggage size={16} />{car.trunk_size}L</span>
                          {car.has_ac && <span className="car-detail"><TbSnowflake size={16} />A/C</span>}
                          <span className="car-detail"><TbManualGearbox size={16} />{car.transmission_type}</span>
                          <span className="car-detail"><BsFuelPump size={16} />{car.fuel_type}</span>
                          <span className="car-detail"><IoCarSportOutline size={16} />{car.car_class}</span>
                        </div>
                        <div className="car-card-footer">
                          <span className="car-card-location">{car.location}</span>
                          <div className="car-card-pricing">
                            <span className="car-card-price">{car.price_per_day} &euro;/day</span>
                            <span className="car-card-total">
                              Total: {car.total_price} &euro;
                            </span>
                          </div>
                        </div>
                        <button
                          className="car-select-btn"
                          onClick={() =>
                            navigate("/booking", {
                              state: {
                                car,
                                start_date: startDate,
                                end_date: endDate,
                              },
                            })
                          }
                        >
                          Select
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cars-pagination">
                  <div className="pagination-limit">
                    <span>Show</span>
                    {limitOptions.map((opt) => (
                      <button
                        key={opt}
                        className={`pagination-limit-btn${opt === limit ? " pagination-limit-btn--active" : ""}`}
                        onClick={() => handleLimitChange(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  <div className="pagination-nav">
                    <button
                      className="pagination-nav-btn"
                      onClick={handlePrevPage}
                      disabled={offset === 0}
                    >
                      <FiChevronLeft size={18} /> Prev
                    </button>
                    <span className="pagination-page">Page {currentPage}</span>
                    <button
                      className="pagination-nav-btn"
                      onClick={handleNextPage}
                      disabled={!hasNextPage}
                    >
                      Next <FiChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Image Gallery Modal */}
      {selectedCar && (
        <div className="gallery-modal" onClick={() => setGalleryCarId(null)}>
          <div className="gallery-modal-content" onClick={(e) => e.stopPropagation()}>
            <button
              className="gallery-close-btn"
              onClick={() => setGalleryCarId(null)}
              aria-label="Close gallery"
            >
              <FiX size={24} />
            </button>
            <h2 className="gallery-title">
              {selectedCar.brand} {selectedCar.model} - Gallery
            </h2>
            <div className="gallery-grid">
              {selectedCar.images.map((imageUrl, index) => (
                <div key={index} className="gallery-image-wrapper">
                  <img
                    src={imageUrl}
                    alt={`${selectedCar.brand} ${selectedCar.model} - Image ${index + 1}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reviews Modal */}
      {reviewCar && (
        <div className="review-modal" onClick={closeReviews}>
          <div className="review-modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="review-close-btn" onClick={closeReviews} aria-label="Close reviews">
              <FiX size={24} />
            </button>
            <h2 className="review-modal-title">
              {reviewCar.brand} {reviewCar.model} - Reviews
            </h2>

            <div className="review-list">
              {reviewsLoading && <p className="review-loading">Loading reviews...</p>}
              {!reviewsLoading && reviews.length === 0 && (
                <p className="review-empty">No reviews yet. Be the first to review!</p>
              )}
              {reviews.map((r) => (
                <div key={r.review_id} className="review-item">
                  <div className="review-item-header">
                    <div className="review-stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <FiStar
                          key={i}
                          size={14}
                          className={i < r.rating ? "review-star--filled" : "review-star--empty"}
                        />
                      ))}
                    </div>
                    <span className="review-rating-text">{r.rating}/5</span>
                  </div>
                  <p className="review-description">{r.description}</p>
                </div>
              ))}
            </div>

            <form className="review-form" onSubmit={handleSubmitReview}>
              <h3 className="review-form-title">Write a Review</h3>
              <div className="review-form-rating">
                <label>Rating</label>
                <div className="review-star-picker">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <button
                      type="button"
                      key={i}
                      className={`review-star-btn${i < newRating ? " review-star-btn--active" : ""}`}
                      onClick={() => setNewRating(i + 1)}
                    >
                      <FiStar size={20} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="review-form-group">
                <label htmlFor="review-desc">Your Review</label>
                <textarea
                  id="review-desc"
                  rows={3}
                  placeholder="Share your experience..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="review-submit-btn" disabled={submittingReview}>
                <FiSend size={16} />
                {submittingReview ? "Submitting..." : "Submit Review"}
              </button>
            </form>
          </div>
        </div>
      )}






    </div>
  );
};

export default Cars;
