
import { useEffect, useMemo, useState } from "react";
import {
  IndianRupee,
  ShoppingBag,
  TrendingUp,
  Package,
  RefreshCw,
  BarChart3,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./ReportsPage.css";

const PERIODS = [
  { label: "Last 7 days", value: "7" },
  { label: "Last 30 days", value: "30" },
  { label: "Last 90 days", value: "90" },
  { label: "All time", value: "all" },
];

const formatCurrency = value =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function ReportsPage() {
  const [orders, setOrders] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [period, setPeriod] = useState("30");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReports() {
    setLoading(true);
    setError("");

    try {
      const [ordersResult, itemsResult] = await Promise.all([
        supabase
          .from("orders")
          .select("id, order_number, total_amount, status, created_at")
          .order("created_at", { ascending: false }),

        supabase
          .from("order_items")
          .select("order_id, product_name, quantity, line_total"),
      ]);

      if (ordersResult.error) throw ordersResult.error;
      if (itemsResult.error) throw itemsResult.error;

      setOrders(ordersResult.data || []);
      setOrderItems(itemsResult.data || []);
    } catch (err) {
      setError(err.message || "Unable to load reports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  const reportData = useMemo(() => {
    const now = new Date();
    let startDate = null;

    if (period !== "all") {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - Number(period) + 1);
      startDate.setHours(0, 0, 0, 0);
    }

    const filteredOrders = orders.filter(order => {
      if (!startDate) return true;
      return new Date(order.created_at) >= startDate;
    });

    const filteredOrderIds = new Set(
      filteredOrders.map(order => order.id)
    );

    // Cancelled orders are excluded from revenue calculations.
    const validOrders = filteredOrders.filter(
      order => (order.status || "").toLowerCase() !== "cancelled"
    );

    const validOrderIds = new Set(
      validOrders.map(order => order.id)
    );

    const revenue = validOrders.reduce(
      (sum, order) => sum + Number(order.total_amount || 0),
      0
    );

    const averageOrderValue = validOrders.length
      ? revenue / validOrders.length
      : 0;

    const filteredItems = orderItems.filter(item =>
      validOrderIds.has(item.order_id)
    );

    const productMap = {};

    filteredItems.forEach(item => {
      const name = item.product_name || "Unknown product";

      if (!productMap[name]) {
        productMap[name] = {
          name,
          quantity: 0,
          revenue: 0,
        };
      }

      productMap[name].quantity += Number(item.quantity || 0);
      productMap[name].revenue += Number(item.line_total || 0);
    });

    const allProducts = Object.values(productMap);

    const topProducts = [...allProducts]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    // Count units across ALL products, not only the top five.
    const totalUnitsSold = allProducts.reduce(
      (sum, product) => sum + product.quantity,
      0
    );

    const statusMap = {};

    filteredOrders.forEach(order => {
      const status = order.status || "Unknown";
      statusMap[status] = (statusMap[status] || 0) + 1;
    });

    const dailyMap = {};

    validOrders.forEach(order => {
      const date = new Date(order.created_at);
      const key = date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });

      if (!dailyMap[key]) {
        dailyMap[key] = {
          date: key,
          revenue: 0,
          orders: 0,
        };
      }

      dailyMap[key].revenue += Number(order.total_amount || 0);
      dailyMap[key].orders += 1;
    });

    const dailySales = Object.values(dailyMap).reverse();

    return {
      filteredOrders,
      validOrders,
      revenue,
      averageOrderValue,
      topProducts,
      totalUnitsSold,
      statusMap,
      dailySales,
    };
  }, [orders, orderItems, period]);

  const maxDailyRevenue = Math.max(
    ...reportData.dailySales.map(day => day.revenue),
    1
  );

  return (
    <section className="reports-page">
      <div className="reports-heading">
        <div>
          <h1>Reports & Analytics</h1>
          <p>Track your store performance and sales insights.</p>
        </div>

        <div className="reports-controls">
          <select
            value={period}
            onChange={e => setPeriod(e.target.value)}
          >
            {PERIODS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <button onClick={loadReports} disabled={loading}>
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="reports-error">
          {error}
        </div>
      )}

      {loading ? (
        <div className="reports-loading">
          Loading reports...
        </div>
      ) : (
        <>
          <div className="reports-stats">
            <div className="report-stat-card">
              <div className="report-stat-icon green">
                <IndianRupee />
              </div>
              <p>Total Revenue</p>
              <h2>{formatCurrency(reportData.revenue)}</h2>
              <small>Excludes cancelled orders</small>
            </div>

            <div className="report-stat-card">
              <div className="report-stat-icon orange">
                <ShoppingBag />
              </div>
              <p>Total Orders</p>
              <h2>{reportData.filteredOrders.length}</h2>
              <small>Orders in selected period</small>
            </div>

            <div className="report-stat-card">
              <div className="report-stat-icon blue">
                <TrendingUp />
              </div>
              <p>Average Order Value</p>
              <h2>
                {formatCurrency(reportData.averageOrderValue)}
              </h2>
              <small>Revenue per non-cancelled order</small>
            </div>

            <div className="report-stat-card">
              <div className="report-stat-icon purple">
                <Package />
              </div>
              <p>Units Sold</p>
              <h2>{reportData.totalUnitsSold}</h2>
              <small>All products combined</small>
            </div>
          </div>

          <div className="reports-main-grid">
            <div className="reports-panel sales-panel">
              <div className="reports-panel-heading">
                <div>
                  <h3>Sales Performance</h3>
                  <p>Daily revenue from non-cancelled orders.</p>
                </div>
                <BarChart3 />
              </div>

              {reportData.dailySales.length === 0 ? (
                <div className="reports-empty">
                  No sales data available for this period.
                </div>
              ) : (
                <div className="sales-chart">
                  {reportData.dailySales.map((day, index) => (
                    <div
                      className="sales-bar-item"
                      key={`${day.date}-${index}`}
                    >
                      <span className="sales-bar-value">
                        {formatCurrency(day.revenue)}
                      </span>

                      <div className="sales-bar-track">
                        <div
                          className="sales-bar"
                          style={{
                            height: `${Math.max(
                              (day.revenue / maxDailyRevenue) * 100,
                              3
                            )}%`,
                          }}
                        />
                      </div>

                      <span className="sales-bar-label">
                        {day.date}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="reports-panel">
              <h3>Order Status Breakdown</h3>
              <p className="reports-panel-subtitle">
                Orders by current status.
              </p>

              {Object.keys(reportData.statusMap).length === 0 ? (
                <div className="reports-empty">
                  No orders available.
                </div>
              ) : (
                <div className="status-list">
                  {Object.entries(reportData.statusMap).map(
                    ([status, count]) => (
                      <div className="status-row" key={status}>
                        <span className="status-name">
                          <span
                            className={`status-dot ${status
                              .toLowerCase()
                              .replace(/\s+/g, "-")}`}
                          />
                          {status.replace(/_/g, " ")}
                        </span>
                        <strong>{count}</strong>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="reports-panel top-products-panel">
            <h3>Best-Selling Products</h3>
            <p className="reports-panel-subtitle">
              Products ranked by total quantity sold.
            </p>

            {reportData.topProducts.length === 0 ? (
              <div className="reports-empty">
                Product sales will appear here after orders are placed.
              </div>
            ) : (
              <div className="reports-table-wrap">
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Quantity Sold</th>
                      <th>Sales Revenue</th>
                    </tr>
                  </thead>

                  <tbody>
                    {reportData.topProducts.map((product, index) => (
                      <tr key={product.name}>
                        <td>
                          <span className="product-rank">
                            {index + 1}
                          </span>
                          {product.name}
                        </td>
                        <td>{product.quantity}</td>
                        <td>{formatCurrency(product.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
