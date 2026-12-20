
import { useEffect, useMemo, useState } from "react";
import {
  Users, Search, RefreshCw, ShoppingBag,
  IndianRupee, Eye, X, UserRound
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./CustomersPage.css";

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  async function loadCustomers() {
    setLoading(true);
    setError("");

    const [profileResult, orderResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, phone, role, created_at")
        .eq("role", "customer")
        .order("created_at", { ascending: false }),

      supabase
        .from("orders")
        .select("id, user_id, order_number, total_amount, status, created_at")
        .order("created_at", { ascending: false })
    ]);

    if (profileResult.error || orderResult.error) {
      setError(
        profileResult.error?.message ||
        orderResult.error?.message
      );
      setLoading(false);
      return;
    }

    setCustomers(profileResult.data || []);
    setOrders(orderResult.data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  const customerData = useMemo(() => {
    return customers.map(customer => {
      const customerOrders = orders.filter(
        order => order.user_id === customer.id
      );

      return {
        ...customer,
        orderCount: customerOrders.length,
        totalSpent: customerOrders.reduce(
          (sum, order) => sum + Number(order.total_amount || 0),
          0
        ),
        recentOrders: customerOrders
      };
    });
  }, [customers, orders]);

  const filteredCustomers = customerData.filter(customer => {
    const term = search.toLowerCase();

    return (
      (customer.full_name || "").toLowerCase().includes(term) ||
      (customer.phone || "").toLowerCase().includes(term) ||
      customer.id.toLowerCase().includes(term)
    );
  });

  const totalOrders = orders.length;
  const totalRevenue = orders.reduce(
    (sum, order) => sum + Number(order.total_amount || 0),
    0
  );

  return (
    <section className="customers-page">
      <div className="customers-heading">
        <div>
          <h1>Customers</h1>
          <p>View and manage your registered customers.</p>
        </div>

        <button
          className="customers-refresh"
          onClick={loadCustomers}
          disabled={loading}
        >
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      <div className="customers-stats">
        <div className="customer-stat-card">
          <Users />
          <p>Total Customers</p>
          <h2>{customers.length}</h2>
        </div>

        <div className="customer-stat-card">
          <ShoppingBag />
          <p>Total Orders</p>
          <h2>{totalOrders}</h2>
        </div>

        <div className="customer-stat-card">
          <IndianRupee />
          <p>Total Order Value</p>
          <h2>₹{totalRevenue.toFixed(2)}</h2>
        </div>
      </div>

      <div className="customers-list-panel">
        <div className="customers-list-heading">
          <div>
            <h3>All Customers</h3>
            <p>Registered customer accounts and their purchase activity.</p>
          </div>

          <div className="customers-search">
            <Search size={18} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, phone or ID..."
            />
          </div>
        </div>

        {error && <div className="customers-error">{error}</div>}

        {loading ? (
          <div className="customers-empty">Loading customers...</div>
        ) : filteredCustomers.length === 0 ? (
          <div className="customers-empty">
            <Users size={38} />
            <h3>No customers found</h3>
            <p>
              {search
                ? "Try another search."
                : "Customer registrations will appear here."}
            </p>
          </div>
        ) : (
          <div className="customers-table-wrap">
            <table className="customers-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Joined</th>
                  <th>Orders</th>
                  <th>Total Spent</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map(customer => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-name-cell">
                        <div className="customer-avatar">
                          {(customer.full_name || "C")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                        <div>
                          <strong>
                            {customer.full_name || "Unnamed Customer"}
                          </strong>
                          <small>{customer.id.slice(0, 8)}...</small>
                        </div>
                      </div>
                    </td>

                    <td>{customer.phone || "—"}</td>

                    <td>
                      {customer.created_at
                        ? new Date(customer.created_at).toLocaleDateString()
                        : "—"}
                    </td>

                    <td>{customer.orderCount}</td>

                    <td>₹{customer.totalSpent.toFixed(2)}</td>

                    <td>
                      <button
                        className="customer-view-button"
                        onClick={() => setSelectedCustomer(customer)}
                        title="View customer"
                      >
                        <Eye size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedCustomer && (
        <div
          className="customer-modal-backdrop"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="customer-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="customer-modal-heading">
              <div>
                <h2>Customer Details</h2>
                <p>Customer profile and purchase history</p>
              </div>

              <button onClick={() => setSelectedCustomer(null)}>
                <X />
              </button>
            </div>

            <div className="customer-detail-profile">
              <div className="customer-detail-avatar">
                <UserRound size={28} />
              </div>
              <div>
                <h3>{selectedCustomer.full_name || "Unnamed Customer"}</h3>
                <p>{selectedCustomer.phone || "No phone number"}</p>
              </div>
            </div>

            <div className="customer-detail-grid">
              <div>
                <small>Customer ID</small>
                <strong>{selectedCustomer.id}</strong>
              </div>
              <div>
                <small>Registration Date</small>
                <strong>
                  {selectedCustomer.created_at
                    ? new Date(selectedCustomer.created_at).toLocaleDateString()
                    : "—"}
                </strong>
              </div>
              <div>
                <small>Total Orders</small>
                <strong>{selectedCustomer.orderCount}</strong>
              </div>
              <div>
                <small>Total Spent</small>
                <strong>₹{selectedCustomer.totalSpent.toFixed(2)}</strong>
              </div>
            </div>

            <h3 className="customer-order-title">Order History</h3>

            {selectedCustomer.recentOrders.length === 0 ? (
              <p className="customer-no-orders">No orders placed yet.</p>
            ) : (
              <div className="customer-order-list">
                {selectedCustomer.recentOrders.map(order => (
                  <div key={order.id} className="customer-order-row">
                    <div>
                      <strong>{order.order_number || order.id.slice(0, 8)}</strong>
                      <small>
                        {new Date(order.created_at).toLocaleDateString()}
                      </small>
                    </div>
                    <div>
                      <strong>₹{Number(order.total_amount || 0).toFixed(2)}</strong>
                      <small>{order.status || "—"}</small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
