import { useState, useEffect, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import env from "../config/env";
import "./ManageFleet.css";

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

const brands = ["Ford", "BMW", "Audi", "Skoda", "Dacia", "Renault"];
const locations = ["Bucuresti", "Galati", "Constanta", "Iasi", "Suceava", "Cluj-Napoca", "Timisoara", "Brasov", "Oradea", "Sibiu", "Craiova"];
const transmissions = ["manual", "automatic"];
const fuelTypes = ["petrol", "diesel", "electric", "hybrid"];
const carClasses = ["economy", "compact", "suv", "luxury", "standard"];
const doorOptions = [2, 3, 4, 5];
const capacityOptions = [2, 5, 7];

const ManageFleet = () => {
    const [isAdmin, setIsAdmin] = useState(false);
    const [checking, setChecking] = useState(true);

    const [form, setForm] = useState({
        registration_number: "",
        brand: brands[0],
        model: "",
        transmission_type: transmissions[0],
        doors: "4",
        passenger_capacity: "5",
        fuel_type: fuelTypes[0],
        car_class: carClasses[0],
        trunk_size: "",
        price_per_day: "",
        has_ac: "true",
        location: locations[0],
        car_status: "active",
    });
    const [images, setImages] = useState<File[]>([]);
    const [loading, setLoading] = useState(false);

    const [priceForm, setPriceForm] = useState({ registration_number: "", new_price: "" });
    const [priceLoading, setPriceLoading] = useState(false);

    const [removeReg, setRemoveReg] = useState("");
    const [removeLoading, setRemoveLoading] = useState(false);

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

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleImageAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;

        const newFiles = Array.from(files);
        const combined = [...images, ...newFiles];

        if (combined.length > 5) {
            toast.error("You can upload a maximum of 5 images.");
            e.target.value = "";
            return;
        }
        setImages(combined);
        e.target.value = "";
    };

    const removeImage = (index: number) => {
        setImages(images.filter((_, i) => i !== index));
    };

    const handlePriceUpdate = async (e: FormEvent) => {
        e.preventDefault();
        setPriceLoading(true);

        try {
            const token = localStorage.getItem("access_token");
            const response = await fetch(
                `${env.apiBaseUrl}/v1/admin/update-car-price/${encodeURIComponent(priceForm.registration_number)}`,
                {
                    method: "PATCH",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(parseFloat(priceForm.new_price)),
                }
            );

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

            toast.success(data.detail || JSON.stringify(data));
            setPriceForm({ registration_number: "", new_price: "" });
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setPriceLoading(false);
        }
    };

    const handleRemoveCar = async (e: FormEvent) => {
        e.preventDefault();
        setRemoveLoading(true);

        try {
            const token = localStorage.getItem("access_token");
            const response = await fetch(
                `${env.apiBaseUrl}/v1/admin/remove-car/${encodeURIComponent(removeReg)}`,
                {
                    method: "DELETE",
                    headers: { Authorization: `Bearer ${token}` },
                }
            );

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

            toast.success(data.detail || JSON.stringify(data));
            setRemoveReg("");
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setRemoveLoading(false);
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);

        if (images.length === 0) {
            toast.error("Please add at least one image.");
            setLoading(false);
            return;
        }

        try {
            const token = localStorage.getItem("access_token");
            const formData = new FormData();

            Object.entries(form).forEach(([key, value]) => {
                formData.append(key, value);
            });

            for (const image of images) {
                formData.append("images", image);
            }

            const response = await fetch(`${env.apiBaseUrl}/v1/admin/save-car`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
                body: formData,
            });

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

            toast.success(data.detail || JSON.stringify(data));
            setForm({
                registration_number: "",
                brand: brands[0],
                model: "",
                transmission_type: transmissions[0],
                doors: "4",
                passenger_capacity: "5",
                fuel_type: fuelTypes[0],
                car_class: carClasses[0],
                trunk_size: "",
                price_per_day: "",
                has_ac: "true",
                location: locations[0],
                car_status: "active",
            });
            setImages([]);
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    if (checking) {
        return (
            <div className="fleet-page">
                <div className="spinner"></div>
            </div>
        );
    }

    if (!isAdmin) {
        return (
            <div className="fleet-page">
                <div className="fleet-denied">
                    <h2>Access Denied</h2>
                    <p>You must be an admin to access this page.</p>
                    <Link to="/admin" className="fleet-back-link">Go to Admin Login</Link>
                </div>
            </div>
        );
    }

    return (
        <div className="fleet-page">
            <div className="fleet-header">
                <Link to="/admin" className="fleet-back-link">Back to Dashboard</Link>
                <h1>Manage Fleet</h1>
                <p>Add new vehicles to your rental fleet</p>
            </div>

            <div className="fleet-form-card">
                <h2>Add New Car</h2>

                <form className="fleet-form" onSubmit={handleSubmit}>
                    <div className="fleet-form-grid">
                        <div className="form-group">
                            <label htmlFor="registration_number">Registration Number</label>
                            <input
                                id="registration_number"
                                name="registration_number"
                                type="text"
                                placeholder="e.g. B-123-ABC"
                                value={form.registration_number}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="brand">Brand</label>
                            <select id="brand" name="brand" value={form.brand} onChange={handleChange}>
                                {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="model">Model</label>
                            <input
                                id="model"
                                name="model"
                                type="text"
                                placeholder="e.g. Focus"
                                value={form.model}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="transmission_type">Transmission</label>
                            <select id="transmission_type" name="transmission_type" value={form.transmission_type} onChange={handleChange}>
                                {transmissions.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="doors">Doors</label>
                            <select id="doors" name="doors" value={form.doors} onChange={handleChange}>
                                {doorOptions.map((d) => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="passenger_capacity">Passenger Capacity</label>
                            <select id="passenger_capacity" name="passenger_capacity" value={form.passenger_capacity} onChange={handleChange}>
                                {capacityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="fuel_type">Fuel Type</label>
                            <select id="fuel_type" name="fuel_type" value={form.fuel_type} onChange={handleChange}>
                                {fuelTypes.map((f) => <option key={f} value={f}>{f}</option>)}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="car_class">Car Class</label>
                            <select id="car_class" name="car_class" value={form.car_class} onChange={handleChange}>
                                {carClasses.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="trunk_size">Trunk Size (L)</label>
                            <input
                                id="trunk_size"
                                name="trunk_size"
                                type="number"
                                placeholder="50 - 500"
                                min={50}
                                max={500}
                                value={form.trunk_size}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="price_per_day">Price / Day</label>
                            <input
                                id="price_per_day"
                                name="price_per_day"
                                type="number"
                                step="0.01"
                                min="0.01"
                                placeholder="e.g. 49.99"
                                value={form.price_per_day}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="location">Location</label>
                            <select id="location" name="location" value={form.location} onChange={handleChange}>
                                {locations.map((l) => <option key={l} value={l}>{l}</option>)}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="car_status">Status</label>
                            <select id="car_status" name="car_status" value={form.car_status} onChange={handleChange}>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                                <option value="maintenance">Maintenance</option>

                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="has_ac">Air Conditioning</label>
                            <select id="has_ac" name="has_ac" value={form.has_ac} onChange={handleChange}>
                                <option value="true">Yes</option>
                                <option value="false">No</option>
                            </select>
                        </div>

                        <div className="form-group form-group--full">
                            <label>Images ({images.length}/5)</label>
                            <div className="fleet-images-area">
                                {images.map((file, i) => (
                                    <div key={i} className="fleet-image-preview">
                                        <img src={URL.createObjectURL(file)} alt={file.name} />
                                        <button type="button" className="fleet-image-remove" onClick={() => removeImage(i)}>x</button>
                                    </div>
                                ))}
                                {images.length < 5 && (
                                    <label className="fleet-image-add" htmlFor="images">
                                        <span>+</span>
                                        <input
                                            id="images"
                                            type="file"
                                            accept=".jpg,.jpeg,.png"
                                            multiple
                                            onChange={handleImageAdd}
                                        />
                                    </label>
                                )}
                            </div>
                        </div>
                    </div>

                    <button type="submit" className="fleet-submit-btn" disabled={loading}>
                        {loading ? "Saving..." : "Add Car"}
                    </button>
                </form>
            </div>

            <div className="fleet-form-card fleet-update-card">
                <h2>Update Car Price</h2>

                <form className="fleet-form" onSubmit={handlePriceUpdate}>
                    <div className="fleet-form-grid">
                        <div className="form-group">
                            <label htmlFor="update_reg">Registration Number</label>
                            <input
                                id="update_reg"
                                type="text"
                                placeholder="e.g. B-123-ABC"
                                value={priceForm.registration_number}
                                onChange={(e) => setPriceForm({ ...priceForm, registration_number: e.target.value })}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="update_price">New Price / Day</label>
                            <input
                                id="update_price"
                                type="number"
                                step="0.01"
                                min="0.01"
                                placeholder="e.g. 59.99"
                                value={priceForm.new_price}
                                onChange={(e) => setPriceForm({ ...priceForm, new_price: e.target.value })}
                                required
                            />
                        </div>
                    </div>
                    <button type="submit" className="fleet-submit-btn" disabled={priceLoading}>
                        {priceLoading ? "Updating..." : "Update Price"}
                    </button>
                </form>
            </div>

            <div className="fleet-form-card fleet-update-card">
                <h2>Remove Car</h2>

                <form className="fleet-form" onSubmit={handleRemoveCar}>
                    <div className="fleet-form-grid">
                        <div className="form-group">
                            <label htmlFor="remove_reg">Registration Number</label>
                            <input
                                id="remove_reg"
                                type="text"
                                placeholder="e.g. B-123-ABC"
                                value={removeReg}
                                onChange={(e) => setRemoveReg(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <button type="submit" className="fleet-submit-btn fleet-remove-btn" disabled={removeLoading}>
                        {removeLoading ? "Removing..." : "Remove Car"}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ManageFleet;
