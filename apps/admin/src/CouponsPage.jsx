
import { useEffect, useState } from "react";
import {
  Plus, Pencil, Trash2, X, TicketPercent,
  ToggleLeft, ToggleRight, LoaderCircle
} from "lucide-react";
import { supabase } from "./lib/supabase";

const emptyForm = () => ({
  code: "",
  description: "",
  discount_type: "percentage",
  discount_value: "",
  min_order_amount: 0,
  max_discount_amount: "",
  applies_to: "all",
  starts_at: new Date().toISOString().slice(0, 16),
  expires_at: "",
  usage_limit: "",
  is_active: true,
  product_ids: [],
});

function toLocalDateTime(value) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function CouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError("");

    const [couponResult, productResult] = await Promise.all([
      supabase.from("coupons").select("*").order("created_at", {
        ascending: false,
      }),
      supabase.from("products").select("id, name").eq("is_active", true),
    ]);

    if (couponResult.error) {
      setError(couponResult.error.message);
    } else {
      const rows = couponResult.data || [];

      const mappingResult = rows.length
        ? await supabase
            .from("coupon_products")
            .select("coupon_id, product_id")
            .in("coupon_id", rows.map(c => c.id))
        : { data: [], error: null };

      if (mappingResult.error) {
        setError(mappingResult.error.message);
      } else {
        const mappings = mappingResult.data || [];
        setCoupons(rows.map(coupon => ({
          ...coupon,
          product_ids: mappings
            .filter(item => item.coupon_id === coupon.id)
            .map(item => item.product_id),
        })));
      }
    }

    if (productResult.error) {
      setError(productResult.error.message);
    } else {
      setProducts(productResult.data || []);
    }

    setLoading(false);
  }

  function updateField(name, value) {
    setForm(previous => ({ ...previous, [name]: value }));
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
    setShowForm(true);
  }

  function openEditForm(coupon) {
    setEditingId(coupon.id);
    setForm({
      code: coupon.code,
      description: coupon.description || "",
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      min_order_amount: coupon.min_order_amount,
      max_discount_amount: coupon.max_discount_amount ?? "",
      applies_to: coupon.applies_to,
      starts_at: toLocalDateTime(coupon.starts_at),
      expires_at: toLocalDateTime(coupon.expires_at),
      usage_limit: coupon.usage_limit ?? "",
      is_active: coupon.is_active,
      product_ids: coupon.product_ids || [],
    });
    setError("");
    setShowForm(true);
  }

  async function saveCoupon(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    if (
      form.applies_to === "selected" &&
      form.product_ids.length === 0
    ) {
      setError("Select at least one product for this coupon.");
      setSaving(false);
      return;
    }

    if (new Date(form.expires_at) <= new Date(form.starts_at)) {
      setError("Expiry date must be after the start date.");
      setSaving(false);
      return;
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim() || null,
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      min_order_amount: Number(form.min_order_amount || 0),
      max_discount_amount:
        form.discount_type === "percentage" && form.max_discount_amount !== ""
          ? Number(form.max_discount_amount)
          : null,
      applies_to: form.applies_to,
      starts_at: new Date(form.starts_at).toISOString(),
      expires_at: new Date(form.expires_at).toISOString(),
      usage_limit: form.usage_limit === "" ? null : Number(form.usage_limit),
      is_active: form.is_active,
    };

    let couponId = editingId;
    let result;

    if (editingId) {
      result = await supabase
        .from("coupons")
        .update(payload)
        .eq("id", editingId)
        .select("id")
        .single();
    } else {
      result = await supabase
        .from("coupons")
        .insert(payload)
        .select("id")
        .single();
    }

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    couponId = result.data.id;

    const deleteResult = await supabase
      .from("coupon_products")
      .delete()
      .eq("coupon_id", couponId);

    if (deleteResult.error) {
      setError(deleteResult.error.message);
      setSaving(false);
      return;
    }

    if (form.applies_to === "selected") {
      const productRows = form.product_ids.map(productId => ({
        coupon_id: couponId,
        product_id: productId,
      }));

      const insertResult = await supabase
        .from("coupon_products")
        .insert(productRows);

      if (insertResult.error) {
        setError(insertResult.error.message);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setShowForm(false);
    await loadData();
  }

  async function toggleCoupon(coupon) {
    setError("");

    const { error: updateError } = await supabase
      .from("coupons")
      .update({ is_active: !coupon.is_active })
      .eq("id", coupon.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    await loadData();
  }

  async function deleteCoupon(coupon) {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;

    setError("");

    const { error: deleteError } = await supabase
      .from("coupons")
      .delete()
      .eq("id", coupon.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    await loadData();
  }

  function formatDiscount(coupon) {
    return coupon.discount_type === "percentage"
      ? `${coupon.discount_value}%`
      : `₹${coupon.discount_value}`;
  }

  return (
    <section className="coupons-page">
      <div className="coupons-heading">
        <div>
          <h1>Coupons & Offers</h1>
          <p>Create and manage promotional discounts for your customers.</p>
        </div>

        <button className="primary-button" onClick={openCreateForm}>
          <Plus size={18} /> Create Coupon
        </button>
      </div>

      {error && <div className="coupon-error">{error}</div>}

      {loading ? (
        <div className="coupon-loading">
          <LoaderCircle className="spin" /> Loading coupons...
        </div>
      ) : coupons.length === 0 ? (
        <div className="coupon-empty">
          <TicketPercent size={42} />
          <h3>No coupons created yet</h3>
          <p>Create your first coupon to offer discounts to customers.</p>
          <button className="primary-button" onClick={openCreateForm}>
            <Plus size={18} /> Create your first coupon
          </button>
        </div>
      ) : (
        <div className="coupon-table-wrap">
          <table className="coupon-table">
            <thead>
              <tr>
                <th>Coupon</th>
                <th>Discount</th>
                <th>Minimum Order</th>
                <th>Valid Until</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map(coupon => (
                <tr key={coupon.id}>
                  <td>
                    <strong>{coupon.code}</strong>
                    <small>{coupon.description || "No description"}</small>
                  </td>
                  <td>{formatDiscount(coupon)}</td>
                  <td>₹{coupon.min_order_amount}</td>
                  <td>{new Date(coupon.expires_at).toLocaleDateString()}</td>
                  <td>
                    <span className={`coupon-status ${coupon.is_active ? "active" : "inactive"}`}>
                      {coupon.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="coupon-actions">
                      <button title="Edit" onClick={() => openEditForm(coupon)}>
                        <Pencil size={17} />
                      </button>
                      <button
                        title={coupon.is_active ? "Deactivate" : "Activate"}
                        onClick={() => toggleCoupon(coupon)}
                      >
                        {coupon.is_active
                          ? <ToggleRight size={19} />
                          : <ToggleLeft size={19} />}
                      </button>
                      <button title="Delete" onClick={() => deleteCoupon(coupon)}>
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="coupon-modal-backdrop">
          <div className="coupon-modal">
            <div className="coupon-modal-header">
              <div>
                <h2>{editingId ? "Edit Coupon" : "Create Coupon"}</h2>
                <p>Configure the discount and its conditions.</p>
              </div>
              <button type="button" className="modal-close" onClick={() => setShowForm(false)}>
                <X />
              </button>
            </div>

            <form onSubmit={saveCoupon}>
              <div className="coupon-form-grid">
                <label>
                  Coupon Code *
                  <input
                    required
                    maxLength={40}
                    value={form.code}
                    onChange={e => updateField("code", e.target.value.toUpperCase())}
                    placeholder="e.g. WELCOME10"
                  />
                </label>

                <label>
                  Description
                  <input
                    value={form.description}
                    onChange={e => updateField("description", e.target.value)}
                    placeholder="New customer offer"
                  />
                </label>

                <label>
                  Discount Type *
                  <select
                    value={form.discount_type}
                    onChange={e => updateField("discount_type", e.target.value)}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed amount (₹)</option>
                  </select>
                </label>

                <label>
                  Discount Value *
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.discount_value}
                    onChange={e => updateField("discount_value", e.target.value)}
                    placeholder="10"
                  />
                </label>

                <label>
                  Minimum Order Amount (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.min_order_amount}
                    onChange={e => updateField("min_order_amount", e.target.value)}
                  />
                </label>

                {form.discount_type === "percentage" && (
                  <label>
                    Maximum Discount (₹)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.max_discount_amount}
                      onChange={e => updateField("max_discount_amount", e.target.value)}
                      placeholder="Optional"
                    />
                  </label>
                )}

                <label>
                  Applies To *
                  <select
                    value={form.applies_to}
                    onChange={e => updateField("applies_to", e.target.value)}
                  >
                    <option value="all">All Products</option>
                    <option value="selected">Selected Products</option>
                  </select>
                </label>

                <label>
                  Total Usage Limit
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.usage_limit}
                    onChange={e => updateField("usage_limit", e.target.value)}
                    placeholder="Unlimited"
                  />
                </label>

                <label>
                  Start Date & Time *
                  <input
                    required
                    type="datetime-local"
                    value={form.starts_at}
                    onChange={e => updateField("starts_at", e.target.value)}
                  />
                </label>

                <label>
                  Expiry Date & Time *
                  <input
                    required
                    type="datetime-local"
                    value={form.expires_at}
                    onChange={e => updateField("expires_at", e.target.value)}
                  />
                </label>
              </div>

              {form.applies_to === "selected" && (
                <div className="coupon-product-picker">
                  <strong>Select eligible products *</strong>
                  {products.length === 0 ? (
                    <p>No active products found. Add products first.</p>
                  ) : (
                    <div className="coupon-product-list">
                      {products.map(product => (
                        <label key={product.id}>
                          <input
                            type="checkbox"
                            checked={form.product_ids.includes(product.id)}
                            onChange={e => {
                              const nextIds = e.target.checked
                                ? [...form.product_ids, product.id]
                                : form.product_ids.filter(id => id !== product.id);
                              updateField("product_ids", nextIds);
                            }}
                          />
                          {product.name}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <label className="coupon-active-check">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={e => updateField("is_active", e.target.checked)}
                />
                Activate this coupon
              </label>

              {error && <div className="coupon-error">{error}</div>}

              <div className="coupon-form-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button className="primary-button" type="submit" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Create Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
