import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Leaf, LogOut, Search, MapPin, Calendar, Clock,
  Store, Send, CheckCircle, Bell, Package, ClipboardList,
  XCircle, AlertCircle, Check, Phone
} from "lucide-react";
import { supabase } from "../supabase";
import { useAuth } from "../context/AuthContext";

const CATEGORIES = [
  "All",
  "Cooked Meals",
  "Raw Ingredients",
  "Bakery & Confectionery",
  "Fruits & Vegetables",
  "Dairy & Beverages",
  "Packaged Food",
];

export default function NGODashboard() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("browse");
  const [donations, setDonations] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ type: "", text: "" });

  const [selectedDonation, setSelectedDonation] = useState(null);
  const [requestForm, setRequestForm] = useState({
    pickup_eta: "",
    message: "",
  });

  function showToast(type, text) {
    setToast({ type, text });
    setTimeout(() => setToast({ type: "", text: "" }), 4000);
  }

  async function loadAllData() {
    if (!user) return;
    setLoadingData(true);

    const [donRes, reqRes, notifRes] = await Promise.all([
      supabase
        .from("donations")
        .select(`
          *,
          restaurants (name, description, address, city, phone, fssai_license),
          donor:profiles!donor_id (full_name, email, phone)
        `)
        .eq("status", "available")
        .gt("expiry_datetime", new Date().toISOString())
        .order("created_at", { ascending: false }),
      supabase
        .from("donation_requests")
        .select(`
          *,
          donations (
            id, food_name, category, quantity, pickup_location, expiry_datetime, image_url, status,
            restaurants (name, address, city, phone)
          ),
          donor:profiles!donor_id (full_name, email, phone)
        `)
        .eq("ngo_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    if (donRes.error) console.error("Donations error:", donRes.error);
    if (reqRes.error) console.error("Requests error:", reqRes.error);

    setDonations(donRes.data || []);
    setMyRequests(reqRes.data || []);
    setNotifications(notifRes.data || []);
    setLoadingData(false);
  }

  useEffect(() => {
    loadAllData();
  }, [user]);

  async function handleLogout() {
    await signOut();
    navigate("/login");
  }

  async function handleSubmitRequest(e) {
    e.preventDefault();
    if (!selectedDonation) return;
    setSubmitting(true);

    const { error } = await supabase.from("donation_requests").insert({
      donation_id: selectedDonation.id,
      ngo_id: user.id,
      donor_id: selectedDonation.donor_id,
      pickup_eta: requestForm.pickup_eta,
      message: requestForm.message,
      status: "pending",
    });

    if (error) {
      setSubmitting(false);
      if (error.code === "23505") {
        showToast("error", "You have already requested this donation.");
      } else {
        showToast("error", error.message);
      }
      return;
    }

    await supabase.from("notifications").insert({
      user_id: selectedDonation.donor_id,
      title: "New Food Request",
      message: `${profile?.full_name || "An NGO"} requested "${selectedDonation.food_name}".`,
      type: "new_request",
    });

    setSubmitting(false);
    setSelectedDonation(null);
    setRequestForm({ pickup_eta: "", message: "" });
    showToast("success", "Food request sent! The donor has been notified.");
    loadAllData();
  }

  async function handleCompletePickup(requestId) {
    setSubmitting(true);
    const { error } = await supabase.rpc("complete_donation_request", {
      p_request_id: requestId,
    });
    setSubmitting(false);

    if (error) {
      showToast("error", error.message);
    } else {
      showToast("success", "Pickup marked as completed!");
      loadAllData();
    }
  }

  async function markNotificationsRead() {
    setShowNotifs(!showNotifs);
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length > 0) {
      await supabase.from("notifications").update({ is_read: true }).in("id", unreadIds);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  }

  const requestedDonationIds = new Set(myRequests.map((r) => r.donation_id));

  const filteredDonations = donations.filter((item) => {
    const matchesCategory =
      selectedCategory === "All" || item.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      item.food_name.toLowerCase().includes(q) ||
      item.pickup_location.toLowerCase().includes(q) ||
      (item.restaurants?.name || "").toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const approvedCount = myRequests.filter((r) => r.status === "approved").length;
  const completedCount = myRequests.filter((r) => r.status === "completed").length;

  return (
    <div className="dash-shell">
      <header className="dash-header">
        <Link to="/" className="logo">
          <span className="logo-icon"><Leaf size={23} /></span>
          FoodBridge
        </Link>

        <div className="dash-header-right">
          <span className="role-pill ngo">NGO Portal</span>

          <div className="notif-wrapper">
            <button className="icon-btn" onClick={markNotificationsRead} title="Notifications">
              <Bell size={20} />
              {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
            </button>

            {showNotifs && (
              <div className="notif-dropdown">
                <h4>Notifications</h4>
                {notifications.length === 0 ? (
                  <p className="muted-text">No notifications yet.</p>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className={`notif-item ${!n.is_read ? "unread" : ""}`}>
                      <strong>{n.title}</strong>
                      <p>{n.message}</p>
                      <small>{new Date(n.created_at).toLocaleString()}</small>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <button onClick={handleLogout} className="outline-btn">
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      <main className="dash-container">
        {toast.text && (
          <div className={`toast-banner ${toast.type}`}>
            {toast.type === "error" ? <AlertCircle size={18} /> : <Check size={18} />}
            <span>{toast.text}</span>
          </div>
        )}

        <div className="dash-top-row">
          <div>
            <h1>Welcome, {profile?.full_name || "NGO Partner"}!</h1>
            <p className="muted-text">Discover fresh surplus donations near you and coordinate timely pickups.</p>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Available Donations</span>
            <strong className="stat-value">{donations.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Approved Pickups</span>
            <strong className="stat-value">{approvedCount}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completed Collections</span>
            <strong className="stat-value">{completedCount}</strong>
          </div>
        </div>

        <div className="dash-tabs">
          <button
            className={activeTab === "browse" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("browse")}
          >
            <Package size={17} /> Available Food ({filteredDonations.length})
          </button>
          <button
            className={activeTab === "requests" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("requests")}
          >
            <ClipboardList size={17} /> My Requests & Pickups ({myRequests.length})
          </button>
        </div>

        {activeTab === "browse" && (
          <section>
            <div className="filter-bar">
              <div className="search-box">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search by food item, restaurant, or pickup area..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="category-select"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {loadingData ? (
              <p className="muted-text">Loading available food donations...</p>
            ) : filteredDonations.length === 0 ? (
              <div className="empty-state">
                <Package size={42} />
                <h3>No matching donations available right now</h3>
                <p>Try clearing your search filters or check back shortly for new restaurant listings.</p>
              </div>
            ) : (
              <div className="cards-grid">
                {filteredDonations.map((item) => {
                  const alreadyRequested = requestedDonationIds.has(item.id);
                  const donorName = item.restaurants?.name || item.donor?.full_name || "Verified Donor";

                  return (
                    <article key={item.id} className="item-card">
                      {item.image_url ? (
                        <img src={item.image_url} alt={item.food_name} className="item-img" />
                      ) : (
                        <div className="item-img-placeholder">🍱 {item.category}</div>
                      )}

                      <div className="item-body">
                        <div className="item-top-meta">
                          <span className="category-tag">{item.category}</span>
                          <span className="status-badge status-available">Available</span>
                        </div>

                        <h3>{item.food_name}</h3>
                        <p className="donor-sub">
                          <Store size={14} /> {donorName}
                        </p>

                        {item.description && <p className="item-desc">{item.description}</p>}

                        <div className="item-details">
                          <span><strong>Quantity:</strong> {item.quantity}</span>
                          <span><Calendar size={14} /> Prepared: {item.prepared_date}</span>
                          <span><Clock size={14} /> Best Before: {new Date(item.expiry_datetime).toLocaleString()}</span>
                          <span><MapPin size={14} /> {item.pickup_location}</span>
                        </div>

                        <div className="item-actions">
                          {alreadyRequested ? (
                            <button className="outline-btn full-width" disabled>
                              <CheckCircle size={16} /> Already Requested
                            </button>
                          ) : (
                            <button
                              className="primary-button full-width"
                              onClick={() => setSelectedDonation(item)}
                            >
                              <Send size={16} /> View Details & Request
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === "requests" && (
          <section>
            {myRequests.length === 0 ? (
              <div className="empty-state">
                <ClipboardList size={42} />
                <h3>No requests submitted yet</h3>
                <p>Browse available donations and submit a pickup request to see it tracked here.</p>
              </div>
            ) : (
              <div className="requests-list">
                {myRequests.map((req) => (
                  <div key={req.id} className="request-card">
                    <div className="request-main">
                      <div className="request-header">
                        <h3>{req.donations?.food_name}</h3>
                        <span className={`status-badge status-${req.status}`}>{req.status}</span>
                      </div>

                      <p>
                        <strong>Donor:</strong>{" "}
                        {req.donations?.restaurants?.name || req.donor?.full_name}
                      </p>
                      <p>
                        <strong>Quantity:</strong> {req.donations?.quantity}
                      </p>
                      <p>
                        <strong>Pickup Location:</strong> {req.donations?.pickup_location}
                      </p>

                      {(req.status === "approved" || req.status === "completed") && (
                        <p style={{ color: "#1e7049", fontWeight: 600 }}>
                          <Phone size={14} style={{ verticalAlign: "middle" }} /> Donor Contact:{" "}
                          {req.donations?.restaurants?.phone || req.donor?.phone || req.donor?.email}
                        </p>
                      )}

                      {req.pickup_eta && <p><strong>Your Pickup ETA:</strong> {req.pickup_eta}</p>}
                      <small className="muted-text">
                        Submitted on {new Date(req.created_at).toLocaleString()}
                      </small>
                    </div>

                    <div className="request-actions">
                      {req.status === "approved" && (
                        <button
                          className="primary-button"
                          disabled={submitting}
                          onClick={() => handleCompletePickup(req.id)}
                        >
                          <CheckCircle size={16} /> Confirm Pickup Completed
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {selectedDonation && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h2>Request Food Donation</h2>
              <button className="icon-btn" onClick={() => setSelectedDonation(null)}>
                <XCircle size={22} />
              </button>
            </div>

            <div className="restaurant-info-box">
              <h4><Store size={16} /> Restaurant / Donor Details</h4>
              <p><strong>Name:</strong> {selectedDonation.restaurants?.name || selectedDonation.donor?.full_name}</p>
              <p><strong>Pickup Address:</strong> {selectedDonation.pickup_location}</p>
              {selectedDonation.restaurants?.phone && (
                <p><strong>Contact:</strong> {selectedDonation.restaurants.phone}</p>
              )}
              {selectedDonation.restaurants?.fssai_license && (
                <p><strong>FSSAI License:</strong> {selectedDonation.restaurants.fssai_license}</p>
              )}
              <p><strong>Food Item:</strong> {selectedDonation.food_name} ({selectedDonation.quantity})</p>
            </div>

            <form onSubmit={handleSubmitRequest} className="dash-form">
              <label>Estimated Pickup Time *</label>
              <input
                type="text"
                required
                value={requestForm.pickup_eta}
                onChange={(e) => setRequestForm({ ...requestForm, pickup_eta: e.target.value })}
                placeholder="e.g., Today by 8:30 PM (within 45 mins)"
              />

              <label>Note to Donor (Volunteer/Vehicle details)</label>
              <textarea
                rows={3}
                value={requestForm.message}
                onChange={(e) => setRequestForm({ ...requestForm, message: e.target.value })}
                placeholder="Let the restaurant know who is coming to collect the food..."
              />

              <div className="modal-footer">
                <button type="button" className="outline-btn" onClick={() => setSelectedDonation(null)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={submitting}>
                  {submitting ? "Sending Request..." : "Submit Pickup Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}