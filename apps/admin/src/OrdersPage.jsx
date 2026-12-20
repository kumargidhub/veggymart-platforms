
import { useEffect, useState } from "react";
import {
  ShoppingCart,
  RefreshCw,
  Search,
  Eye,
  X,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./OrdersPage.css";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatPrice(value) {
  return `₹${Number(value || 0).toFixed(2)}`;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderItems, setOrderItems] = useState([]);
  const [updating, setUpdating] = useState(false);

  async function loadOrders() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      setOrders([]);
    } else {
      setOrders(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function openOrder(order) {
    setSelectedOrder(order);
    setOrderItems([]);

    const { data, error } = await supabase
      .from("order_items")
      .select("*")
      .eq("order_id", order.id);

    if (error) {
      setError(error.message);
      return;
    }

    setOrderItems(data || []);
  }

  async function updateOrderStatus(orderId, newStatus) {
    setUpdating(true);
    setError("");

    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      setError(error.message);
    } else {
      await loadOrders();

      setSelectedOrder((current) =>
        current
          ? { ...current, status: newStatus }
          : null
      );
    }

    setUpdating(false);
  }

  const filteredOrders = orders.filter((order) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (order.order_number || "").toLowerCase().includes(searchText) ||
      (order.customer_name || "").toLowerCase().includes(searchText) ||
      (order.customer_phone || "").includes(searchText);

    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order.status === "pending"
  ).length;

  const deliveredOrders = orders.filter(
    (order) => order.status === "delivered"
  ).length;

  const totalRevenue = orders
    .filter((order) => order.status !== "cancelled")
    .reduce(
      (total, order) => total + Number(order.total_amount || 0),
      0
    );

  return (
    <section className="orders-page">
      <div className="orders-heading">
        <div>
          <h1>Orders</h1>
          <p>Manage customer orders and delivery status.</p>
        </div>

        <button
          className="orders-refresh"
          onClick={loadOrders}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="orders-error">{error}</div>
      )}

      <div className="orders-stats">
        <div className="orders-stat-card">
          <span>Total Orders</span>
          <h2>{totalOrders}</h2>
        </div>

        <div className="orders-stat-card">
          <span>Pending Orders</span>
          <h2>{pendingOrders}</h2>
        </div>

        <div className="orders-stat-card">
          <span>Delivered Orders</span>
          <h2>{deliveredOrders}</h2>
        </div>

        <div className="orders-stat-card">
          <span>Total Order Value</span>
          <h2>{formatPrice(totalRevenue)}</h2>
        </div>
      </div>

      <div className="orders-panel">
        <div className="orders-toolbar">
          <div>
            <h3>All Orders</h3>
            <p>View and manage customer purchases.</p>
          </div>

          <div className="orders-filters">
            <div className="orders-search">
              <Search size={17} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, customer or phone..."
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="orders-empty">Loading orders...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="orders-empty">
            <ShoppingCart size={38} />
            <h3>No orders found</h3>
            <p>Customer orders will appear here.</p>
          </div>
        ) : (
          <div className="orders-table-wrap">
            <table className="orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Date</th>
                  <th>Payment</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.order_number || "—"}</strong>
                    </td>

                    <td>{order.customer_name || "—"}</td>

                    <td>{order.customer_phone || "—"}</td>

                    <td>{formatDate(order.created_at)}</td>

                    <td>
                      <span className="orders-payment">
                        {order.payment_method || "—"}
                      </span>
                      <small>
                        {order.payment_status || "—"}
                      </small>
                    </td>

                    <td>
                      <strong>
                        {formatPrice(order.total_amount)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`orders-status ${order.status || "pending"}`}
                      >
                        {order.status || "pending"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="orders-view-button"
                        onClick={() => openOrder(order)}
                        title="View order"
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

      {selectedOrder && (
        <div className="orders-modal-backdrop">
          <div className="orders-modal">
            <div className="orders-modal-heading">
              <div>
                <h2>Order Details</h2>
                <p>{selectedOrder.order_number || selectedOrder.id}</p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="orders-close"
              >
                <X />
              </button>
            </div>

            <div className="orders-detail-grid">
              <div>
                <span>Customer</span>
                <strong>{selectedOrder.customer_name || "—"}</strong>
              </div>

              <div>
                <span>Phone</span>
                <strong>{selectedOrder.customer_phone || "—"}</strong>
              </div>

              <div>
                <span>Email</span>
                <strong>{selectedOrder.customer_email || "—"}</strong>
              </div>

              <div>
                <span>Order Date</span>
                <strong>{formatDate(selectedOrder.created_at)}</strong>
              </div>

              <div>
                <span>Payment Method</span>
                <strong>{selectedOrder.payment_method || "—"}</strong>
              </div>

              <div>
                <span>Payment Status</span>
                <strong>{selectedOrder.payment_status || "—"}</strong>
              </div>
            </div>

            <h3>Delivery Address</h3>
            <pre className="orders-address">
              {JSON.stringify(
                selectedOrder.delivery_address || {},
                null,
                2
              )}
            </pre>

            <h3>Order Items</h3>

            {orderItems.length === 0 ? (
              <p className="orders-no-items">
                No order items found.
              </p>
            ) : (
              <div className="orders-items">
                {orderItems.map((item) => (
                  <div key={item.id} className="orders-item">
                    <div>
                      <strong>{item.product_name}</strong>
                      <small>
                        {item.variant_name || item.sku || ""}
                      </small>
                    </div>

                    <span>
                      {item.quantity} {item.unit}
                    </span>

                    <strong>{formatPrice(item.line_total)}</strong>
                  </div>
                ))}
              </div>
            )}

            <div className="orders-total">
              <span>Subtotal</span>
              <strong>{formatPrice(selectedOrder.subtotal)}</strong>
            </div>

            <div className="orders-total">
              <span>Delivery Fee</span>
              <strong>{formatPrice(selectedOrder.delivery_fee)}</strong>
            </div>

            <div className="orders-total grand-total">
              <span>Total Amount</span>
              <strong>{formatPrice(selectedOrder.total_amount)}</strong>
            </div>

            <div className="orders-status-update">
              <label htmlFor="order-status">
                Update Order Status
              </label>

              <select
                id="order-status"
                value={selectedOrder.status || "pending"}
                onChange={(e) =>
                  updateOrderStatus(selectedOrder.id, e.target.value)
                }
                disabled={updating}
              >
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {selectedOrder.customer_notes && (
              <>
                <h3>Customer Notes</h3>
                <p>{selectedOrder.customer_notes}</p>
              </>
            )}

            {selectedOrder.admin_notes && (
              <>
                <h3>Admin Notes</h3>
                <p>{selectedOrder.admin_notes}</p>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
