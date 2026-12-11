import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Leaf, LogOut, Plus, Store, Package, Inbox, Bell,
  MapPin, Calendar, Clock, Trash2, Edit3, CheckCircle,
  XCircle, Upload, AlertCircle, Check
} from "lucide-react";
import { supabase } from "../supabase";
import { useAuth } from "../context/AuthContext";

const CATEGORIES = [
  "Cooked Meals",
  "Raw Ingredients",
  "Bakery & Confectionery",
  "Fruits & Vegetables",
  "Dairy & Beverages",
  "Packaged Food",
];

export default function DonorDashboard() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("donations");
  const [restaurant, setRestaurant] = useState(null);
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState({ type: "", text: "" });

  const [restForm, setRestForm] = useState({
    name: "",
    description: "",
    address: "",
    city: "",
    phone: "",
    fssai_license: "",
  });

  const [showDonationModal, setShowDonationModal] = useState(false);
  const [editingDonationId, setEditingDonationId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [donationForm, setDonationForm] = useState({
    food_name: "",
    description: "",
    category: "Cooked Meals",
    quantity: "",
    prepared_date: new Date().toISOString().split("T")[0],
    expiry_datetime: "",
    pickup_location: "",
    image_url: "",
  });

  function showToast(type, text) {
    setToast({ type, text });
    setTimeout(() => setToast({ type: "", text: "" }), 4000);
  }

  async function loadAllData() {
    if (!user) return;
    setLoadingData(true);

    const [restRes, donRes, reqRes, notifRes] = await Promise.all([
      supabase.from("restaurants").select("*").eq("owner_id", user.id).maybeSingle(),
      supabase.from("donations").select("*").eq("donor_id", user.id).order("created_at", { ascending: false }),
      supabase
        .from("donation_requests")
        .select(`
          *,
          donations (id, food_name, quantity, pickup_location, status),
          ngo:profiles!ngo_id (full_name, email, phone, organization_name)
        `)
        .eq("donor_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    if (restRes.data) {
      setRestaurant(restRes.data);
      setRestForm({
        name: restRes.data.name || "",
        description: restRes.data.description || "",
        address: restRes.data.address || "",
        city: restRes.data.city || "",
        phone: restRes.data.phone || "",
        fssai_license: restRes.data.fssai_license || "",
      });
    }

    setDonations(donRes.data || []);
    setRequests(reqRes.data || []);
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

  async function handleSaveRestaurant(e) {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      owner_id: user.id,
      ...restForm,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = restaurant
      ? await supabase.from("restaurants").update(payload).eq("id", restaurant.id).select().single()
      : await supabase.from("restaurants").insert(payload).select().single();

    setSubmitting(false);

    if (error) {
      showToast("error", error.message);
    } else {
      setRestaurant(data);
      showToast("success", "Restaurant profile saved!");
    }
  }

  function openNewDonationModal() {
    setEditingDonationId(null);
    setImageFile(null);
    setDonationForm({
      food_name: "",
      description: "",
      category: "Cooked Meals",
      quantity: "",
      prepared_date: new Date().toISOString().split("T")[0],
      expiry_datetime: "",
      pickup_location: restaurant ? `${restaurant.address}, ${restaurant.city}` : "",
      image_url: "",
    });
    setShowDonationModal(true);
  }

  function openEditDonationModal(item) {
    setEditingDonationId(item.id);
    setImageFile(null);
    const localExpiry = item.expiry_datetime
      ? new Date(item.expiry_datetime).toISOString().slice(0, 16)
      : "";
    setDonationForm({
      food_name: item.food_name,
      description: item.description || "",
      category: item.category,
      quantity: item.quantity,
      prepared_date: item.prepared_date,
      expiry_datetime: localExpiry,
      pickup_location: item.pickup_location,
      image_url: item.image_url || "",
    });
    setShowDonationModal(true);
  }

  async function uploadFoodImage(file) {
    const fileExt = file.name.split(".").pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("food-images")
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from("food-images").getPublicUrl(fileName);
    return data.publicUrl;
  }

  async function handleSaveDonation(e) {
    e.preventDefault();
    setSubmitting(true);

    try {
      let finalImageUrl = donationForm.image_url;
      if (imageFile) {
        finalImageUrl = await uploadFoodImage(imageFile);
      }

      const payload = {
        donor_id: user.id,
        restaurant_id: restaurant?.id || null,
        food_name: donationForm.food_name,
        description: donationForm.description,
        category: donationForm.category,
        quantity: donationForm.quantity,
        prepared_date: donationForm.prepared_date,
        expiry_datetime: new Date(donationForm.expiry_datetime).toISOString(),
        pickup_location: donationForm.pickup_location,
        image_url: finalImageUrl,
        updated_at: new Date().toISOString(),
      };

      const { error } = editingDonationId
        ? await supabase.from("donations").update(payload).eq("id", editingDonationId)
        : await supabase.from("donations").insert({ ...payload, status: "available" });

      if (error) throw error;

      setShowDonationModal(false);
      showToast("success", editingDonationId ? "Donation updated!" : "Food donation listed!");
      await loadAllData();
    } catch (err) {
      showToast("error", err.message || "Failed to save donation.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteDonation(id) {
    if (!window.confirm("Delete this food donation listing?")) return;

    const { error } = await supabase.from("donations").delete().eq("id", id);
    if (error) {
      showToast("error", error.message);
    } else {
      showToast("success", "Donation deleted.");
      loadAllData();
    }
  }

  async function handleRequestAction(requestId, action) {
    setSubmitting(true);
    const rpcName =
      action === "approve"
        ? "approve_donation_request"
        : action === "reject"
        ? "reject_donation_request"
        : "complete_donation_request";

    const { error } = await supabase.rpc(rpcName, { p_request_id: requestId });
    setSubmitting(false);

    if (error) {
      showToast("error", error.message);
    } else {
      showToast(
        "success",
        action === "approve"
          ? "Request approved and donation reserved!"
          : action === "reject"
          ? "Request rejected."
          : "Donation marked as completed!"
      );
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

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const pendingRequests = requests.filter((r) => r.status === "pending");
  const activeDonations = donations.filter((d) => d.status === "available" || d.status === "reserved");
  const completedCount = donations.filter((d) => d.status === "completed").length;

  return (
    <div className="dash-shell">
      <header className="dash-header">
        <Link to="/" className="logo">
          <span className="logo-icon"><Leaf size={23} /></span>
          FoodBridge
        </Link>

        <div className="dash-header-right">
          <span className="role-pill donor">Donor Portal</span>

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
            <h1>Welcome, {restaurant?.name || profile?.full_name || "Partner"}!</h1>
            <p className="muted-text">Manage your surplus food listings and coordinate pickups with verified NGOs.</p>
          </div>
          <button className="primary-button" onClick={openNewDonationModal}>
            <Plus size={18} /> Add Food Donation
          </button>
        </div>

        {!loadingData && !restaurant && (
          <div className="alert-card">
            <Store size={22} />
            <div>
              <strong>Complete your Restaurant / Business Profile</strong>
              <p>NGOs trust listings more when your restaurant name, address, and contact details are filled in.</p>
            </div>
            <button className="outline-btn" onClick={() => setActiveTab("profile")}>
              Setup Profile
            </button>
          </div>
        )}

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Active Listings</span>
            <strong className="stat-value">{activeDonations.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Pending NGO Requests</span>
            <strong className="stat-value">{pendingRequests.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Completed Donations</span>
            <strong className="stat-value">{completedCount}</strong>
          </div>
        </div>

        <div className="dash-tabs">
          <button
            className={activeTab === "donations" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("donations")}
          >
            <Package size={17} /> My Donations ({donations.length})
          </button>
          <button
            className={activeTab === "requests" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("requests")}
          >
            <Inbox size={17} /> Incoming Requests ({requests.length})
            {pendingRequests.length > 0 && <span className="pill-count">{pendingRequests.length}</span>}
          </button>
          <button
            className={activeTab === "profile" ? "tab-btn active" : "tab-btn"}
            onClick={() => setActiveTab("profile")}
          >
            <Store size={17} /> Restaurant Profile
          </button>
        </div>

        {activeTab === "donations" && (
          <section>
            {loadingData ? (
              <p className="muted-text">Loading your donations...</p>
            ) : donations.length === 0 ? (
              <div className="empty-state">
                <Package size={42} />
                <h3>No food donations yet</h3>
                <p>Click "Add Food Donation" to list your first surplus meal batch.</p>
                <button className="primary-button" onClick={openNewDonationModal}>
                  <Plus size={17} /> Create Donation
                </button>
              </div>
            ) : (
              <div className="cards-grid">
                {donations.map((item) => (
                  <article key={item.id} className="item-card">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.food_name} className="item-img" />
                    ) : (
                      <div className="item-img-placeholder">🍲 {item.category}</div>
                    )}

                    <div className="item-body">
                      <div className="item-top-meta">
                        <span className="category-tag">{item.category}</span>
                        <span className={`status-badge status-${item.status}`}>{item.status}</span>
                      </div>

                      <h3>{item.food_name}</h3>
                      {item.description && <p className="item-desc">{item.description}</p>}

                      <div className="item-details">
                        <span><strong>Quantity:</strong> {item.quantity}</span>
                        <span><Calendar size={14} /> Prepared: {item.prepared_date}</span>
                        <span><Clock size={14} /> Expires: {new Date(item.expiry_datetime).toLocaleString()}</span>
                        <span><MapPin size={14} /> {item.pickup_location}</span>
                      </div>

                      {item.status === "available" && (
                        <div className="item-actions">
                          <button className="outline-btn" onClick={() => openEditDonationModal(item)}>
                            <Edit3 size={15} /> Edit
                          </button>
                          <button className="danger-btn" onClick={() => handleDeleteDonation(item.id)}>
                            <Trash2 size={15} /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "requests" && (
          <section>
            {requests.length === 0 ? (
              <div className="empty-state">
                <Inbox size={42} />
                <h3>No NGO requests yet</h3>
                <p>When an NGO requests one of your available donations, it will appear here.</p>
              </div>
            ) : (
              <div className="requests-list">
                {requests.map((req) => (
                  <div key={req.id} className="request-card">
                    <div className="request-main">
                      <div className="request-header">
                        <h3>{req.donations?.food_name || "Food Donation"}</h3>
                        <span className={`status-badge status-${req.status}`}>{req.status}</span>
                      </div>
                      <p>
                        <strong>Requested by:</strong>{" "}
                        {req.ngo?.organization_name || req.ngo?.full_name} ({req.ngo?.email})
                      </p>
                      {req.ngo?.phone && <p><strong>Phone:</strong> {req.ngo.phone}</p>}
                      {req.pickup_eta && <p><strong>Estimated Pickup:</strong> {req.pickup_eta}</p>}
                      {req.message && <p className="req-note">"{req.message}"</p>}
                      <small className="muted-text">
                        Requested on {new Date(req.created_at).toLocaleString()}
                      </small>
                    </div>

                    <div className="request-actions">
                      {req.status === "pending" && (
                        <>
                          <button
                            className="primary-button"
                            disabled={submitting}
                            onClick={() => handleRequestAction(req.id, "approve")}
                          >
                            <CheckCircle size={16} /> Approve
                          </button>
                          <button
                            className="danger-btn"
                            disabled={submitting}
                            onClick={() => handleRequestAction(req.id, "reject")}
                          >
                            <XCircle size={16} /> Reject
                          </button>
                        </>
                      )}

                      {req.status === "approved" && (
                        <button
                          className="primary-button"
                          disabled={submitting}
                          onClick={() => handleRequestAction(req.id, "complete")}
                        >
                          <CheckCircle size={16} /> Mark Handed Over / Completed
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "profile" && (
          <section className="form-panel">
            <h2>Restaurant / Donor Profile</h2>
            <p className="muted-text" style={{ marginBottom: "20px" }}>
              This information is displayed to NGOs when they inspect your food donations.
            </p>

            <form onSubmit={handleSaveRestaurant} className="dash-form">
              <div className="form-grid">
                <div>
                  <label>Restaurant / Business Name *</label>
                  <input
                    type="text"
                    required
                    value={restForm.name}
                    onChange={(e) => setRestForm({ ...restForm, name: e.target.value })}
                    placeholder="e.g., Green Leaf Bistro"
                  />
                </div>
                <div>
                  <label>Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={restForm.phone}
                    onChange={(e) => setRestForm({ ...restForm, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div>
                  <label>City *</label>
                  <input
                    type="text"
                    required
                    value={restForm.city}
                    onChange={(e) => setRestForm({ ...restForm, city: e.target.value })}
                    placeholder="e.g., Bengaluru"
                  />
                </div>
                <div>
                  <label>FSSAI License Number (Optional)</label>
                  <input
                    type="text"
                    value={restForm.fssai_license}
                    onChange={(e) => setRestForm({ ...restForm, fssai_license: e.target.value })}
                    placeholder="14-digit FSSAI number"
                  />
                </div>
              </div>

              <label>Full Pickup Address *</label>
              <input
                type="text"
                required
                value={restForm.address}
                onChange={(e) => setRestForm({ ...restForm, address: e.target.value })}
                placeholder="Street, Landmark, Area, Pincode"
              />

              <label>About Your Kitchen / Organization</label>
              <textarea
                rows={3}
                value={restForm.description}
                onChange={(e) => setRestForm({ ...restForm, description: e.target.value })}
                placeholder="Briefly describe the type of food you usually donate..."
              />

              <button type="submit" className="primary-button" disabled={submitting} style={{ marginTop: "16px" }}>
                {submitting ? "Saving..." : "Save Restaurant Profile"}
              </button>
            </form>
          </section>
        )}
      </main>

      {showDonationModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h2>{editingDonationId ? "Edit Food Donation" : "Add Surplus Food Donation"}</h2>
              <button className="icon-btn" onClick={() => setShowDonationModal(false)}>
                <XCircle size={22} />
              </button>
            </div>

            <form onSubmit={handleSaveDonation} className="dash-form">
              <div className="form-grid">
                <div>
                  <label>Food Name *</label>
                  <input
                    type="text"
                    required
                    value={donationForm.food_name}
                    onChange={(e) => setDonationForm({ ...donationForm, food_name: e.target.value })}
                    placeholder="e.g., Veg Biryani & Dal Tadka"
                  />
                </div>

                <div>
                  <label>Category *</label>
                  <select
                    value={donationForm.category}
                    onChange={(e) => setDonationForm({ ...donationForm, category: e.target.value })}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label>Quantity (Servings / Weight) *</label>
                  <input
                    type="text"
                    required
                    value={donationForm.quantity}
                    onChange={(e) => setDonationForm({ ...donationForm, quantity: e.target.value })}
                    placeholder="e.g., 35 meals / 12 kg"
                  />
                </div>

                <div>
                  <label>Preparation Date *</label>
                  <input
                    type="date"
                    required
                    value={donationForm.prepared_date}
                    onChange={(e) => setDonationForm({ ...donationForm, prepared_date: e.target.value })}
                  />
                </div>

                <div>
                  <label>Expiry Date & Time *</label>
                  <input
                    type="datetime-local"
                    required
                    value={donationForm.expiry_datetime}
                    onChange={(e) => setDonationForm({ ...donationForm, expiry_datetime: e.target.value })}
                  />
                </div>

                <div>
                  <label>Food Photo (Optional)</label>
                  <label className="file-upload-box">
                    <Upload size={16} />
                    <span>{imageFile ? imageFile.name : "Choose image file"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>

              <label>Pickup Location *</label>
              <input
                type="text"
                required
                value={donationForm.pickup_location}
                onChange={(e) => setDonationForm({ ...donationForm, pickup_location: e.target.value })}
                placeholder="Complete address for NGO pickup"
              />

              <label>Description & Storage Notes</label>
              <textarea
                rows={2}
                value={donationForm.description}
                onChange={(e) => setDonationForm({ ...donationForm, description: e.target.value })}
                placeholder="Packaging details, vegetarian/non-veg note, allergens..."
              />

              <div className="modal-footer">
                <button type="button" className="outline-btn" onClick={() => setShowDonationModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="primary-button" disabled={submitting}>
                  {submitting ? "Saving..." : editingDonationId ? "Update Donation" : "Publish Donation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}