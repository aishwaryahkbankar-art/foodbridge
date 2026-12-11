import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Leaf, ArrowLeft } from "lucide-react";
import { supabase } from "../supabase";

export default function Register() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleRegister(e) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: role,
        },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (data.session) {
      navigate(
        role === "donor"
          ? "/donor-dashboard"
          : "/ngo-dashboard"
      );
    } else {
      setSuccess(
        "Account created! Please check your email to confirm your account before logging in."
      );
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">

        <Link to="/" className="back-link">
          <ArrowLeft size={17} /> Back to home
        </Link>

        <div className="auth-logo">
          <Leaf size={28} />
        </div>

        <h1>Join FoodBridge</h1>

        <p className="auth-subtitle">
          Create an account and become part of the change.
        </p>

        <form onSubmit={handleRegister}>

          <label>Full name / Organisation name</label>
          <input
            type="text"
            placeholder="Enter your name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <label>Email address</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />

          <label>I want to join as</label>

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            required
          >
            <option value="" disabled>
              Select your role
            </option>
            <option value="donor">Food Donor</option>
            <option value="ngo">
              NGO / Food Distribution Organisation
            </option>
          </select>

          {error && (
            <p style={{ color: "red", marginTop: "12px" }}>
              {error}
            </p>
          )}

          {success && (
            <p style={{ color: "green", marginTop: "12px" }}>
              {success}
            </p>
          )}

          <button
            type="submit"
            className="primary-button full-button"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Login</Link>
        </p>

      </div>
    </main>
  );
}