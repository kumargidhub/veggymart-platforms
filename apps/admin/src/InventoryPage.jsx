
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";

const LOW_STOCK_LIMIT = 10;

const styles = {
  page: { width: "100%", color: "#173e30" },
  heading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    marginBottom: 28,
    flexWrap: "wrap",
  },
  subtitle: { color: "#84908b", marginTop: 7 },
  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 18,
    marginBottom: 28,
  },
  card: {
    background: "#fff",
    border: "1px solid #e8eeea",
    borderRadius: 14,
    padding: 22,
  },
  cardLabel: { color: "#84908b", fontSize: 14 },
  cardValue: { fontSize: 29, fontWeight: 700, margin: "12px 0 5px" },
  panel: {
    background: "#fff",
    border: "1px solid #e8eeea",
    borderRadius: 14,
    padding: 22,
    marginBottom: 24,
  },
  toolbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
    marginBottom: 20,
  },
  input: {
    padding: "11px 13px",
    border: "1px solid #dce4df",
    borderRadius: 8,
    fontSize: 14,
    minWidth: 200,
    background: "#fff",
  },
  button: {
    background: "#17563f",
    color: "#fff",
    border: 0,
    borderRadius: 8,
    padding: "12px 18px",
    cursor: "pointer",
    fontWeight: 600,
  },
  secondaryButton: {
    background: "#edf5ef",
    color: "#17563f",
    border: 0,
    borderRadius: 8,
    padding: "10px 14px",
    cursor: "pointer",
    fontWeight: 600,
  },
  tableWrap: { width: "100%", overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 760 },
  th: {
    textAlign: "left",
    padding: 14,
    color: "#748078",
    fontSize: 13,
    borderBottom: "1px solid #edf0ee",
    whiteSpace: "nowrap",
  },
  td: {
    padding: 15,
    borderBottom: "1px solid #edf0ee",
    fontSize: 14,
    whiteSpace: "nowrap",
  },
  modalBackdrop: {
    position: "fixed",
    inset: 0,
    background: "#0007",
    zIndex: 1000,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modal: {
    width: "min(480px, 100%)",
    background: "#fff",
    borderRadius: 16,
    padding: 26,
    maxHeight: "90vh",
    overflowY: "auto",
  },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    marginTop: 18,
    fontSize: 13,
    fontWeight: 600,
    color: "#46534b",
  },
  error: {
    background: "#fff0ef",
    color: "#b33c35",
    padding: 12,
    borderRadius: 8,
    marginTop: 15,
    fontSize: 13,
  },
};

function getStockStatus(quantity) {
  const stock = Number(quantity || 0);

  if (stock <= 0) return { label: "Out of stock", color: "#b33c35", bg: "#fff0ef" };
  if (stock <= LOW_STOCK_LIMIT) return { label: "Low stock", color: "#a36a20", bg: "#fff5df" };

  return { label: "In stock", color: "#27834b", bg: "#e8f6ec" };
}

function StatusBadge({ quantity }) {
  const status = getStockStatus(quantity);

  return (
    <span
      style={{
        color: status.color,
        background: status.bg,
        padding: "6px 11px",
        borderRadius: 20,
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {status.label}
    </span>
  );
}

export default function InventoryPage() {
  const [variants, setVariants] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [adjustmentType, setAdjustmentType] = useState("add");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("Stock received");
  const [reference, setReference] = useState("");
  const [saving, setSaving] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data: variantData, error: variantError } = await supabase
        .from("product_variants")
        .select(`
          id,
          product_id,
          name,
          sku,
          unit,
          quantity,
          price,
          stock_quantity,
          is_active,
          products (
            name,
            categories (name)
          )
        `)
        .order("created_at", { ascending: false });

      if (variantError) throw variantError;

      const { data: movementData, error: movementError } = await supabase
        .from("inventory_movements")
        .select(`
          id,
          variant_id,
          quantity_change,
          reason,
          reference,
          created_at
        `)
        .order("created_at", { ascending: false })
        .limit(50);

      if (movementError) throw movementError;

      const movementVariantIds = [
        ...new Set((movementData || []).map((item) => item.variant_id)),
      ];

      let movementVariants = [];

      if (movementVariantIds.length > 0) {
        const { data, error: movementVariantError } = await supabase
          .from("product_variants")
          .select("id, name, products(name)")
          .in("id", movementVariantIds);

        if (movementVariantError) throw movementVariantError;
        movementVariants = data || [];
      }

      const variantMap = Object.fromEntries(
        movementVariants.map((item) => [item.id, item])
      );

      setVariants(variantData || []);

      setMovements(
        (movementData || []).map((item) => ({
          ...item,
          variant: variantMap[item.variant_id] || null,
        }))
      );
    } catch (err) {
      console.error("Inventory loading error:", err);
      setError(err.message || "Unable to load inventory.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const summary = useMemo(() => {
    const totalStock = variants.reduce(
      (sum, item) => sum + Number(item.stock_quantity || 0),
      0
    );

    const lowStock = variants.filter(
      (item) =>
        Number(item.stock_quantity || 0) > 0 &&
        Number(item.stock_quantity || 0) <= LOW_STOCK_LIMIT
    ).length;

    const outOfStock = variants.filter(
      (item) => Number(item.stock_quantity || 0) <= 0
    ).length;

    return {
      totalVariants: variants.length,
      totalStock,
      lowStock,
      outOfStock,
    };
  }, [variants]);

  const filteredVariants = useMemo(() => {
    return variants.filter((item) => {
      const productName = item.products?.name || "";
      const variantName = item.name || "";
      const categoryName = item.products?.categories?.name || "";

      const matchesSearch = `${productName} ${variantName} ${categoryName}`
        .toLowerCase()
        .includes(search.toLowerCase());

      const stock = Number(item.stock_quantity || 0);

      const matchesFilter =
        filter === "all" ||
        (filter === "low" && stock > 0 && stock <= LOW_STOCK_LIMIT) ||
        (filter === "out" && stock <= 0) ||
        (filter === "available" && stock > LOW_STOCK_LIMIT);

      return matchesSearch && matchesFilter;
    });
  }, [variants, search, filter]);

  function openAdjustment(variant, type) {
    setSelectedVariant(variant);
    setAdjustmentType(type);
    setQuantity("");
    setReason(type === "add" ? "Stock received" : "Stock correction");
    setReference("");
    setError("");
    setShowModal(true);
  }

  async function handleAdjustment(event) {
    event.preventDefault();

    const amount = Number(quantity);

    if (!selectedVariant || !Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid quantity greater than zero.");
      return;
    }

    if (!reason.trim()) {
      setError("Please enter a reason for this adjustment.");
      return;
    }

    if (
      adjustmentType === "remove" &&
      amount > Number(selectedVariant.stock_quantity || 0)
    ) {
      setError("You cannot remove more stock than is available.");
      return;
    }

    setSaving(true);
    setError("");

    const quantityChange =
      adjustmentType === "add" ? amount : -amount;

    try {
      const { error: adjustmentError } = await supabase.rpc(
        "adjust_inventory",
        {
          p_variant_id: selectedVariant.id,
          p_quantity_change: quantityChange,
          p_reason: reason.trim(),
          p_reference: reference.trim() || null,
        }
      );

      if (adjustmentError) throw adjustmentError;

      setShowModal(false);
      await loadInventory();
    } catch (err) {
      console.error("Stock adjustment error:", err);
      setError(err.message || "Unable to update stock.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section style={styles.page}>
      <div style={styles.heading}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>Inventory</h1>
          <p style={styles.subtitle}>
            Monitor stock levels and manage inventory movements.
          </p>
        </div>

        <button
          style={styles.secondaryButton}
          onClick={loadInventory}
          disabled={loading}
        >
          ↻ Refresh
        </button>
      </div>

      {error && !showModal && <div style={styles.error}>{error}</div>}

      <div style={styles.cards}>
        <div style={styles.card}>
          <div style={styles.cardLabel}>Total Variants</div>
          <div style={styles.cardValue}>{summary.totalVariants}</div>
          <small style={{ color: "#84908b" }}>Product variants</small>
        </div>

        <div style={styles.card}>
          <div style={styles.cardLabel}>Total Available Stock</div>
          <div style={styles.cardValue}>{summary.totalStock}</div>
          <small style={{ color: "#84908b" }}>Combined stock quantity</small>
        </div>

        <div style={styles.card}>
          <div style={styles.cardLabel}>Low Stock</div>
          <div style={{ ...styles.cardValue, color: "#bd842d" }}>
            {summary.lowStock}
          </div>
          <small style={{ color: "#84908b" }}>1 to {LOW_STOCK_LIMIT} units</small>
        </div>

        <div style={styles.card}>
          <div style={styles.cardLabel}>Out of Stock</div>
          <div style={{ ...styles.cardValue, color: "#c44d43" }}>
            {summary.outOfStock}
          </div>
          <small style={{ color: "#84908b" }}>Require restocking</small>
        </div>
      </div>

      <div style={styles.panel}>
        <div style={styles.toolbar}>
          <div>
            <h2 style={{ margin: 0, fontSize: 19 }}>Stock Overview</h2>
            <p style={{ ...styles.subtitle, marginBottom: 0 }}>
              Manage stock for each product variant.
            </p>
          </div>

          <input
            style={styles.input}
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div style={{ marginBottom: 18 }}>
          <select
            style={styles.input}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            <option value="all">All stock</option>
            <option value="available">In stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>
        </div>

        {loading ? (
          <p style={{ padding: 25, color: "#84908b" }}>
            Loading inventory...
          </p>
        ) : error ? (
          <p style={{ color: "#b33c35" }}>{error}</p>
        ) : filteredVariants.length === 0 ? (
          <div style={{ padding: 35, textAlign: "center", color: "#84908b" }}>
            No inventory records found.
          </div>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {[
                    "Product",
                    "Category",
                    "Variant",
                    "Price",
                    "Available Stock",
                    "Status",
                    "Actions",
                  ].map((heading) => (
                    <th key={heading} style={styles.th}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredVariants.map((item) => (
                  <tr key={item.id}>
                    <td style={styles.td}>
                      <strong>{item.products?.name || "Unknown product"}</strong>
                      {item.sku && (
                        <small style={{ display: "block", color: "#89938e" }}>
                          SKU: {item.sku}
                        </small>
                      )}
                    </td>

                    <td style={styles.td}>
                      {item.products?.categories?.name || "Uncategorized"}
                    </td>

                    <td style={styles.td}>
                      {item.name} ({item.unit})
                    </td>

                    <td style={styles.td}>
                      ₹{Number(item.price || 0).toFixed(2)}
                    </td>

                    <td style={styles.td}>
                      <strong>{Number(item.stock_quantity || 0)}</strong>
                    </td>

                    <td style={styles.td}>
                      <StatusBadge quantity={item.stock_quantity} />
                    </td>

                    <td style={styles.td}>
                      <div style={{ display: "flex", gap: 7 }}>
                        <button
                          style={styles.secondaryButton}
                          onClick={() => openAdjustment(item, "add")}
                        >
                          + Add
                        </button>

                        <button
                          style={{
                            ...styles.secondaryButton,
                            color: "#b33c35",
                            background: "#fff0ef",
                          }}
                          disabled={Number(item.stock_quantity || 0) <= 0}
                          onClick={() => openAdjustment(item, "remove")}
                        >
                          − Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={styles.panel}>
        <div style={styles.toolbar}>
          <div>
            <h2 style={{ margin: 0, fontSize: 19 }}>
              Recent Stock Movements
            </h2>
            <p style={{ ...styles.subtitle, marginBottom: 0 }}>
              Latest 50 inventory adjustments.
            </p>
          </div>
        </div>

        {loading ? (
          <p style={{ color: "#84908b" }}>Loading movements...</p>
        ) : movements.length === 0 ? (
          <p style={{ color: "#84908b", padding: 20 }}>
            No stock movements recorded yet.
          </p>
        ) : (
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Date</th>
                  <th style={styles.th}>Product</th>
                  <th style={styles.th}>Variant</th>
                  <th style={styles.th}>Quantity Change</th>
                  <th style={styles.th}>Reason</th>
                  <th style={styles.th}>Reference</th>
                </tr>
              </thead>

              <tbody>
                {movements.map((movement) => (
                  <tr key={movement.id}>
                    <td style={styles.td}>
                      {new Date(movement.created_at).toLocaleString()}
                    </td>

                    <td style={styles.td}>
                      {movement.variant?.products?.name || "Unknown"}
                    </td>

                    <td style={styles.td}>
                      {movement.variant?.name || "Unknown"}
                    </td>

                    <td
                      style={{
                        ...styles.td,
                        fontWeight: 700,
                        color:
                          Number(movement.quantity_change) >= 0
                            ? "#27834b"
                            : "#c44d43",
                      }}
                    >
                      {Number(movement.quantity_change) > 0 ? "+" : ""}
                      {Number(movement.quantity_change)}
                    </td>

                    <td style={styles.td}>{movement.reason}</td>
                    <td style={styles.td}>{movement.reference || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div
          style={styles.modalBackdrop}
          onClick={() => !saving && setShowModal(false)}
        >
          <div
            style={styles.modal}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 style={{ marginTop: 0 }}>
              {adjustmentType === "add" ? "Add Stock" : "Remove Stock"}
            </h2>

            <p style={styles.subtitle}>
              {selectedVariant?.products?.name} — {selectedVariant?.name}
            </p>

            <div
              style={{
                background: "#edf5ef",
                borderRadius: 9,
                padding: 13,
                marginTop: 18,
              }}
            >
              Current stock:{" "}
              <strong>{selectedVariant?.stock_quantity}</strong>
            </div>

            <form onSubmit={handleAdjustment}>
              <label style={styles.label}>
                Quantity
                <input
                  style={styles.input}
                  type="number"
                  min="0.001"
                  step="0.001"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder="Enter quantity"
                  required
                />
              </label>

              <label style={styles.label}>
                Reason
                <select
                  style={styles.input}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  required
                >
                  {(
                    adjustmentType === "add"
                      ? [
                          "Stock received",
                          "Purchase",
                          "Customer return",
                          "Stock correction",
                          "Other",
                        ]
                      : [
                          "Damaged goods",
                          "Expired stock",
                          "Stock correction",
                          "Internal use",
                          "Other",
                        ]
                  ).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label style={styles.label}>
                Reference (optional)
                <input
                  style={styles.input}
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder="Invoice number or note"
                />
              </label>

              {error && <div style={styles.error}>{error}</div>}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 12,
                  marginTop: 25,
                }}
              >
                <button
                  type="button"
                  style={styles.secondaryButton}
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  style={styles.button}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : adjustmentType === "add"
                      ? "Confirm Addition"
                      : "Confirm Removal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
