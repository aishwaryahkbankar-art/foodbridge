import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Leaf, ArrowLeft } from "lucide-react";
import { supabase } from "../supabase";
export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();

    setLoading(true);
    setError("");

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    setLoading(false);

    if (profileError || !profile) {
      setError("Account profile not found. Please contact support.");
      await supabase.auth.signOut();
      return;
    }

    if (profile.role === "donor") {
      navigate("/donor-dashboard");
    } else if (profile.role === "ngo") {
      navigate("/ngo-dashboard");
    } else {
      setError("Invalid account role.");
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

        <h1>Welcome back!</h1>

        <p className="auth-subtitle">
          Sign in to continue making a difference.
        </p>

        <form onSubmit={handleLogin}>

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
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <p style={{ color: "red", marginTop: "12px" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            className="primary-button full-button"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>

      </div>
    </main>
  );
}