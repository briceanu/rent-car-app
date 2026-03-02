import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import env from "../config/env";
import { FiUser, FiLock, FiMail } from "react-icons/fi";
import "./Update.css";

function getToken() {
  return localStorage.getItem("access_token");
}

async function patchRequest(endpoint: string, body: Record<string, string>) {
  const token = getToken();
  const response = await fetch(`${env.apiBaseUrl}/v1/user/${endpoint}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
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

  return data;
}

/* ── Username Section ── */
const UpdateUsername = () => {
  const [newUsername, setNewUsername] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await patchRequest("update-username", { new_username: newUsername });
      toast.success(data.detail || JSON.stringify(data));
      setNewUsername("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="update-section">
      <div className="update-section-icon">
        <FiUser size={24} />
        <h2>Update Username</h2>
      </div>
      <p className="update-section-desc">Choose a new username for your account.</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="new_username">New Username</label>
          <input
            id="new_username"
            type="text"
            placeholder="Enter new username"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="update-btn" disabled={loading}>
          {loading ? "Updating..." : "Update Username"}
        </button>
      </form>
    </div>
  );
};

/* ── Password Section ── */
const UpdatePassword = () => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await patchRequest("update-password", {
        new_password: newPassword,
        confirm_new_password: confirmNewPassword,
      });
      toast.success(data.detail || JSON.stringify(data));
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="update-section">
      <div className="update-section-icon">
        <FiLock size={24} />
        <h2>Update Password</h2>
      </div>
      <p className="update-section-desc">Secure your account with a new password.</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="new_password">New Password</label>
          <input
            id="new_password"
            type="password"
            placeholder="Min. 6 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>
        <div className="form-group">
          <label htmlFor="confirm_new_password">Confirm New Password</label>
          <input
            id="confirm_new_password"
            type="password"
            placeholder="Re-enter new password"
            value={confirmNewPassword}
            onChange={(e) => setConfirmNewPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>
        <button type="submit" className="update-btn" disabled={loading}>
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
};

/* ── Email Section ── */
const UpdateEmail = () => {
  const [newEmail, setNewEmail] = useState("");
  const [emailConfirmation, setEmailConfirmation] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await patchRequest("update-email", {
        new_email: newEmail,
        email_confirmation: emailConfirmation,
      });
      toast.success(data.detail || JSON.stringify(data));
      setNewEmail("");
      setEmailConfirmation("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="update-section">
      <div className="update-section-icon">
        <FiMail size={24} />
        <h2>Update Email</h2>
      </div>
      <p className="update-section-desc">Change the email address linked to your account.</p>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="new_email">New Email</label>
          <input
            id="new_email"
            type="email"
            placeholder="you@example.com"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="email_confirmation">Confirm Email</label>
          <input
            id="email_confirmation"
            type="email"
            placeholder="Re-enter new email"
            value={emailConfirmation}
            onChange={(e) => setEmailConfirmation(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="update-btn" disabled={loading}>
          {loading ? "Updating..." : "Update Email"}
        </button>
      </form>
    </div>
  );
};

/* ── Main Update Page ── */
const Update = () => {
  return (
    <div className="update-page">
      <div className="update-banner">
        <div className="update-banner-overlay">
          <div className="update-header">
            <h1>Account Settings</h1>
            <p>Manage your profile information</p>
          </div>
        </div>
      </div>
      <div className="update-grid">
        <UpdateUsername />
        <UpdatePassword />
        <UpdateEmail />
      </div>
    </div>
  );
};

export default Update;
