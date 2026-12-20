
import { useState, useEffect } from "react";
import {
  LayoutDashboard, Package, Tags, Warehouse,
  ShoppingCart, Users, BarChart3, Settings,
  Menu, Bell, Leaf, ChevronDown,
  TicketPercent, Plus, Pencil, Trash2, X
} from "lucide-react";
import { supabase } from "./lib/supabase";
import CategoriesPage from "./CategoriesPage";
import InventoryPage from "./InventoryPage";
import OrdersPage from "./OrdersPage";
import CustomersPage from "./CustomersPage";
import ReportsPage from "./ReportsPage";
import SettingsPage from "./SettingsPage";
import "./App.css";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Products", icon: Package },
  { name: "Categories", icon: Tags },
  { name: "Coupons & Offers", icon: TicketPercent },
  { name: "Inventory", icon: Warehouse },
  { name: "Orders", icon: ShoppingCart },
  { name: "Customers", icon: Users },
  { name: "Reports", icon: BarChart3 },
  { name: "Settings", icon: Settings },
];

function CouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const emptyForm = {
    code: "",
    description: "",
    discount_type: "percentage",
    discount_value: "",
    min_order_amount: "0",
    max_discount_amount: "",
    applies_to: "all",
    usage_limit: "",
    per_customer_usage_limit: "1",
    starts_at: new Date().toISOString().slice(0, 16),
    expires_at: "",
    is_active: true,
  };

  const [form, setForm] = useState(emptyForm);

  async function loadCoupons() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) setError(error.message);
    else setCoupons(data || []);

    setLoading(false);
  }

  useEffect(() => {
    loadCoupons();
  }, []);


  function updateField(e) {
    const { name, value, type, checked } = e.target;

    setForm(prev => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : name === "code"
            ? value.toUpperCase()
            : value,
    }));
  }


  function openCreateForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError("");
    setShowForm(true);
  }

  function openEditForm(coupon) {
    setEditingId(coupon.id);
    setForm({
      ...emptyForm,
      ...coupon,
      discount_value: String(coupon.discount_value),
      min_order_amount: String(coupon.min_order_amount ?? 0),
      max_discount_amount: coupon.max_discount_amount ?? "",
      usage_limit: coupon.usage_limit ?? "",
      per_customer_usage_limit:
        coupon.per_customer_usage_limit ?? "",
      starts_at: coupon.starts_at
        ? new Date(coupon.starts_at).toISOString().slice(0, 16)
        : "",
      expires_at: coupon.expires_at
        ? new Date(coupon.expires_at).toISOString().slice(0, 16)
        : "",
    });
    setError("");
    setShowForm(true);
  }

  async function saveCoupon(e) {
    e.preventDefault();
    setError("");

    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim() || null,
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      min_order_amount: Number(form.min_order_amount || 0),
      max_discount_amount:
        form.max_discount_amount === ""
          ? null
          : Number(form.max_discount_amount),
      applies_to: form.applies_to,
      usage_limit:
        form.usage_limit === "" ? null : Number(form.usage_limit),
      per_customer_usage_limit:
        form.per_customer_usage_limit === ""
          ? null
          : Number(form.per_customer_usage_limit),
      starts_at: new Date(form.starts_at).toISOString(),
      expires_at: form.expires_at
        ? new Date(form.expires_at).toISOString()
        : null,
      is_active: form.is_active,
    };

    if (
      !payload.code ||
      !payload.starts_at ||
      !Number.isFinite(payload.discount_value) ||
      payload.discount_value <= 0
    ) {
      setError("Enter a valid coupon code, start date and discount value.");
      return;
    }

    if (
      payload.discount_type === "percentage" &&
      payload.discount_value > 100
    ) {
      setError("Percentage discount cannot exceed 100.");
      return;
    }

    if (
      payload.expires_at &&
      new Date(payload.expires_at) <= new Date(payload.starts_at)
    ) {
      setError("Expiry date must be later than the start date.");
      return;
    }

    const query = editingId
      ? supabase.from("coupons").update(payload).eq("id", editingId)
      : supabase.from("coupons").insert(payload);

    const { error } = await query;

    if (error) {
      setError(error.message);
      return;
    }

    setShowForm(false);
    setForm({ ...emptyForm });
    setEditingId(null);
    await loadCoupons();
  }

  async function deleteCoupon(id) {
    if (!window.confirm("Delete this coupon?")) return;

    const { error } = await supabase
      .from("coupons")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    await loadCoupons();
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
        <div className="coupon-empty">Loading coupons...</div>
      ) : coupons.length === 0 ? (
        <div className="coupon-empty">
          <TicketPercent size={38} />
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
                <th>Usage</th>
                <th>Expiry</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map(coupon => (
                <tr key={coupon.id}>
                  <td>
                    <strong>{coupon.code}</strong>
                    <small>{coupon.description}</small>
                  </td>
                  <td>
                    {coupon.discount_type === "percentage"
                      ? `${coupon.discount_value}%`
                      : `₹${coupon.discount_value}`}
                  </td>
                  <td>
                    {coupon.usage_count} / {coupon.usage_limit ?? "∞"}
                  </td>
                  <td>
                    {coupon.expires_at
                      ? new Date(coupon.expires_at).toLocaleDateString()
                      : "No expiry"}
                  </td>
                  <td>
                    <span className={coupon.is_active ? "coupon-active" : "coupon-inactive"}>
                      {coupon.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <button onClick={() => openEditForm(coupon)} title="Edit">
                      <Pencil size={17} />
                    </button>
                    <button onClick={() => deleteCoupon(coupon.id)} title="Delete">
                      <Trash2 size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="coupon-modal-backdrop">
          <form className="coupon-modal" onSubmit={saveCoupon}>
            <div className="coupon-modal-heading">
              <div>
                <h2>{editingId ? "Edit Coupon" : "Create Coupon"}</h2>
                <p>Configure the discount and its conditions.</p>
              </div>
              <button type="button" onClick={() => setShowForm(false)}>
                <X />
              </button>
            </div>


            <div className="coupon-form-grid">
              <label>
                Coupon Code *

                <input
                  name="code"
                  value={form.code}
                  onChange={updateField}
                  placeholder="e.g. WELCOME10"
                  style={{ textTransform: "uppercase" }}
                  required
                />

                <small className="coupon-help">Customers enter this code at checkout.</small>
              </label>

              <label>
                Description
                <input
                  name="description"
                  value={form.description || ""}
                  onChange={updateField}
                  placeholder="e.g. 10% off for new customers"
                />
              </label>

              <label>
                Discount Type *
                <select name="discount_type" value={form.discount_type} onChange={updateField}>
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                </select>
              </label>

              <label>
                Discount Value *
                <input
                  name="discount_value"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.discount_value}
                  onChange={updateField}
                  placeholder="Enter discount value"
                  required
                />
                <small className="coupon-help">Enter a percentage or rupee amount based on discount type.</small>
              </label>

              <label>
                Minimum Order Amount (₹)
                <input
                  name="min_order_amount"
                  type="number"
                  min="0"
                  value={form.min_order_amount}
                  onChange={updateField}
                  placeholder="e.g. 199"
                />
                <small className="coupon-help">Minimum cart value required to use this coupon.</small>
              </label>

              <label>
                Maximum Discount (₹)
                <input
                  name="max_discount_amount"
                  type="number"
                  min="0"
                  value={form.max_discount_amount}
                  onChange={updateField}
                  placeholder="Optional — e.g. 100"
                />
                <small className="coupon-help">Useful for limiting percentage discounts.</small>
              </label>

              <label>
                Applies To
                <select name="applies_to" value={form.applies_to} onChange={updateField}>
                  <option value="all">All Products</option>
                  <option value="specific">Selected Products</option>
                </select>
              </label>

              <label>
                Total Usage Limit
                <input
                  name="usage_limit"
                  type="number"
                  min="1"
                  value={form.usage_limit}
                  onChange={updateField}
                  placeholder="Leave empty for unlimited"
                />
                <small className="coupon-help">Maximum total redemptions across all customers.</small>
              </label>

              <label>
                Per-Customer Usage Limit
                <input
                  name="per_customer_usage_limit"
                  type="number"
                  min="1"
                  value={form.per_customer_usage_limit}
                  onChange={updateField}
                  placeholder="e.g. 1"
                />
                <small className="coupon-help">Maximum redemptions allowed for each customer.</small>
              </label>

              <label>
                Start Date & Time *
                <input
                  name="starts_at"
                  type="datetime-local"
                  value={form.starts_at}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                Expiry Date & Time
                <input
                  name="expires_at"
                  type="datetime-local"
                  value={form.expires_at || ""}
                  onChange={updateField}
                />
                <small className="coupon-help">Leave empty if the coupon should never expire automatically.</small>
              </label>
            </div>

            <div className="coupon-info-note">
              <strong>How coupon usage limits work</strong>
              <p>
                Total Usage Limit controls how many times all customers combined
                can redeem this coupon.
              </p>
              <p>
                Per-Customer Usage Limit controls how many times an individual
                customer can redeem it.
              </p>
              <p>
                Leave Total Usage Limit empty for unlimited redemptions.
                Leave Expiry Date empty for a lifetime coupon.
              </p>
            </div>


            <label className="coupon-checkbox">
              <input name="is_active" type="checkbox" checked={form.is_active} onChange={updateField} />
              Activate this coupon
            </label>

            {error && <div className="coupon-error">{error}</div>}

            <div className="coupon-modal-actions">
              <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="primary-button" type="submit">
                {editingId ? "Save Changes" : "Create Coupon"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    onLogin(data.user);
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      background: "#f3f7f3",
      padding: "20px"
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "#fff",
          padding: "36px",
          borderRadius: "16px",
          boxShadow: "0 8px 35px rgba(0,0,0,0.08)"
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <Leaf size={38} color="#1b6547" />
          <h2 style={{ color: "#174f3b", marginBottom: "8px" }}>
            VeggyMart Admin
          </h2>
          <p style={{ color: "#7b8580" }}>
            Sign in to manage your store
          </p>
        </div>

        <label style={{ display: "block", marginBottom: "16px" }}>
          Email Address
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Enter your admin email"
            required
            style={{
              display: "block",
              width: "100%",
              padding: "13px",
              marginTop: "8px",
              border: "1px solid #dce3de",
              borderRadius: "8px",
              boxSizing: "border-box"
            }}
          />
        </label>

        <label style={{ display: "block", marginBottom: "20px" }}>
          Password
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
            style={{
              display: "block",
              width: "100%",
              padding: "13px",
              marginTop: "8px",
              border: "1px solid #dce3de",
              borderRadius: "8px",
              boxSizing: "border-box"
            }}
          />
        </label>

        {error && (
          <div style={{
            background: "#fff0ef",
            color: "#b33b32",
            padding: "12px",
            borderRadius: "8px",
            marginBottom: "16px",
            fontSize: "14px"
          }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "14px",
            border: "none",
            borderRadius: "8px",
            background: "#185b41",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer"
          }}
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}


function ProductsPage() {
  const emptyForm = {
    name: "",
    slug: "",
    category_id: "",
    brand: "",
    description: "",
    price: "",
    compare_at_price: "",
    unit: "kg",
    quantity: "1",
    stock_quantity: "0",
    is_active: true,
    is_featured: false,
  };

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [variantId, setVariantId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadProducts() {
    setLoading(true);
    setError("");

    const [
      productResult,
      categoryResult,
      variantResult,
      imageResult,
    ] = await Promise.all([
      supabase.from("products").select("*").order("created_at", {
        ascending: false,
      }),
      supabase.from("categories").select("id, name").order("name"),
      supabase.from("product_variants").select("*"),
      supabase.from("product_images").select("*"),
    ]);

    const loadError =
      productResult.error ||
      categoryResult.error ||
      variantResult.error ||
      imageResult.error;

    if (loadError) {
      setError(loadError.message);
      setLoading(false);
      return;
    }

    const variants = variantResult.data || [];
    const images = imageResult.data || [];

    setProducts(
      (productResult.data || []).map(product => ({
        ...product,
        variant:
          variants.find(v => v.product_id === product.id) || null,
        image:
          images.find(
            img =>
              img.product_id === product.id && img.is_primary
          ) ||
          images.find(img => img.product_id === product.id) ||
          null,
      }))
    );

    setCategories(categoryResult.data || []);
    setLoading(false);
  }
  useEffect(() => {
    loadProducts();
  }, []);

  function updateField(e) {
    const { name, value, checked, type } = e.target;

    setForm(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "name" && !editingId
        ? {
          slug: value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, ""),
        }
        : {}),
    }));
  }

  function handleImageChange(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function openCreateForm() {
    setEditingId(null);
    setVariantId(null);
    setForm({ ...emptyForm });
    setImageFile(null);
    setImagePreview("");
    setError("");
    setShowForm(true);
  }

  function openEditForm(product) {
    setEditingId(product.id);
    setVariantId(product.variant?.id || null);
    setImageFile(null);
    setImagePreview(product.image?.image_url || "");

    setForm({
      name: product.name || "",
      slug: product.slug || "",
      category_id: product.category_id || "",
      brand: product.brand || "",
      description: product.description || "",
      price: String(product.variant?.price ?? ""),
      compare_at_price: String(
        product.variant?.compare_at_price ?? ""
      ),
      unit: product.variant?.unit || "kg",
      quantity: String(product.variant?.quantity ?? "1"),
      stock_quantity: String(
        product.variant?.stock_quantity ?? "0"
      ),
      is_active: product.is_active,
      is_featured: product.is_featured,
    });

    setError("");
    setShowForm(true);
  }

  async function saveProduct(e) {
    e.preventDefault();
    setError("");

    if (
      !form.name.trim() ||
      !form.slug.trim() ||
      !form.price ||
      Number(form.price) <= 0
    ) {
      setError("Enter a product name, valid slug and price.");
      return;
    }

    setSaving(true);

    const productPayload = {
      name: form.name.trim(),
      slug: form.slug.trim(),
      category_id: form.category_id || null,
      brand: form.brand.trim() || null,
      description: form.description.trim() || null,
      is_active: form.is_active,
      is_featured: form.is_featured,
      updated_at: new Date().toISOString(),
    };

    let productId = editingId;

    if (editingId) {
      const { error } = await supabase
        .from("products")
        .update(productPayload)
        .eq("id", editingId);

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }
    } else {
      const { data, error } = await supabase
        .from("products")
        .insert(productPayload)
        .select("id")
        .single();

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }

      productId = data.id;
    }

    // Upload image to Supabase Storage
    if (imageFile) {
      const safeFileName = imageFile.name.replace(
        /[^a-zA-Z0-9.-]/g,
        "-"
      );

      const filePath =
        `${productId}/${crypto.randomUUID()}-${safeFileName}`;

      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(filePath, imageFile, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        setError(
          "Product saved, but image upload failed: " +
          uploadError.message
        );
        setSaving(false);
        await loadProducts();
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from("product-images")
        .getPublicUrl(filePath);

      const imagePayload = {
        product_id: productId,
        image_url: publicUrlData.publicUrl,
        alt_text: form.name.trim(),
        is_primary: true,
        sort_order: 0,
      };

      const existingImage = products.find(
        p => p.id === productId
      )?.image;

      const imageQuery = existingImage?.id
        ? supabase
          .from("product_images")
          .update(imagePayload)
          .eq("id", existingImage.id)
        : supabase
          .from("product_images")
          .insert(imagePayload);

      const { error: imageError } = await imageQuery;

      if (imageError) {
        setError(
          "Image uploaded, but image details could not be saved: " +
          imageError.message
        );
        setSaving(false);
        await loadProducts();
        return;
      }
    }

    // Save product price and stock
    const variantPayload = {
      product_id: productId,
      name: form.quantity + " " + form.unit,
      unit: form.unit,
      quantity: Number(form.quantity),
      price: Number(form.price),
      compare_at_price: form.compare_at_price
        ? Number(form.compare_at_price)
        : null,
      stock_quantity: Number(form.stock_quantity || 0),
      is_active: form.is_active,
    };

    const variantQuery = variantId
      ? supabase
        .from("product_variants")
        .update(variantPayload)
        .eq("id", variantId)
      : supabase
        .from("product_variants")
        .insert(variantPayload);

    const { error: variantError } = await variantQuery;

    if (variantError) {
      setError(
        "Product was saved, but its price/stock could not be saved: " +
        variantError.message
      );
      setSaving(false);
      await loadProducts();
      return;
    }

    setShowForm(false);
    setForm({ ...emptyForm });
    setEditingId(null);
    setVariantId(null);
    setImageFile(null);
    setImagePreview("");
    setSaving(false);

    await loadProducts();
  }

  async function deleteProduct(id) {
    if (!window.confirm("Delete this product?")) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    await loadProducts();
  }

  return (
    <section className="coupons-page">
      <div className="coupons-heading">
        <div>
          <h1>Products</h1>
          <p>Add and manage your store products.</p>
        </div>

        <button className="primary-button" onClick={openCreateForm}>
          <Plus size={18} /> Add Product
        </button>
      </div>

      {error && <div className="coupon-error">{error}</div>}

      {loading ? (
        <div className="coupon-empty">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="coupon-empty">
          <Package size={38} />
          <h3>No products added yet</h3>
          <p>Add your first product to the catalogue.</p>
          <button className="primary-button" onClick={openCreateForm}>
            <Plus size={18} /> Add First Product
          </button>
        </div>
      ) : (
        <div className="coupon-table-wrap">
          <table className="coupon-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {products.map(product => (
                <tr key={product.id}>
                  <td>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                      }}
                    >
                      {product.image?.image_url ? (
                        <img
                          src={product.image.image_url}
                          alt={product.name}
                          style={{
                            width: "48px",
                            height: "48px",
                            objectFit: "cover",
                            borderRadius: "8px",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "48px",
                            height: "48px",
                            borderRadius: "8px",
                            background: "#edf3ee",
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          <Package size={20} />
                        </div>
                      )}

                      <div>
                        <strong>{product.name}</strong>
                        <small>{product.brand || product.slug}</small>
                      </div>
                    </div>
                  </td>

                  <td>
                    {categories.find(
                      c => c.id === product.category_id
                    )?.name || "—"}
                  </td>

                  <td>
                    {product.variant
                      ? `₹${product.variant.price} / ${product.variant.quantity} ${product.variant.unit}`
                      : "No price"}
                  </td>

                  <td>
                    {product.variant?.stock_quantity ?? "—"}
                  </td>

                  <td>
                    <span
                      className={
                        product.is_active
                          ? "coupon-active"
                          : "coupon-inactive"
                      }
                    >
                      {product.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    <button
                      onClick={() => openEditForm(product)}
                      title="Edit"
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      onClick={() => deleteProduct(product.id)}
                      title="Delete"
                    >
                      <Trash2 size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="coupon-modal-backdrop">
          <form className="coupon-modal" onSubmit={saveProduct}>
            <div className="coupon-modal-heading">
              <div>
                <h2>{editingId ? "Edit Product" : "Add Product"}</h2>
                <p>Enter product information, pricing and stock.</p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                <X />
              </button>
            </div>

            <div className="coupon-form-grid">
              <label>
                Product Name *
                <input
                  name="name"
                  value={form.name}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                Product Slug *
                <input
                  name="slug"
                  value={form.slug}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                Category
                <select
                  name="category_id"
                  value={form.category_id}
                  onChange={updateField}
                >
                  <option value="">Select category</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Brand
                <input
                  name="brand"
                  value={form.brand}
                  onChange={updateField}
                />
              </label>

              <label>
                Price (₹) *
                <input
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                Compare-at Price (₹)
                <input
                  name="compare_at_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.compare_at_price}
                  onChange={updateField}
                />
              </label>

              <label>
                Unit
                <select
                  name="unit"
                  value={form.unit}
                  onChange={updateField}
                >
                  <option value="kg">kg</option>
                  <option value="g">g</option>
                  <option value="piece">piece</option>
                  <option value="pack">pack</option>
                  <option value="bunch">bunch</option>
                </select>
              </label>

              <label>
                Quantity
                <input
                  name="quantity"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.quantity}
                  onChange={updateField}
                  required
                />
              </label>

              <label>
                Stock Quantity
                <input
                  name="stock_quantity"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.stock_quantity}
                  onChange={updateField}
                />
              </label>

              {/* Product image upload */}
              <label style={{ gridColumn: "1 / -1" }}>
                Product Image

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                />

                <small>
                  Upload JPG, PNG or WebP. Maximum size: 5 MB.
                </small>

                {imagePreview && (
                  <div style={{ marginTop: "12px" }}>
                    <img
                      src={imagePreview}
                      alt="Product preview"
                      style={{
                        width: "140px",
                        height: "120px",
                        objectFit: "cover",
                        borderRadius: "10px",
                        border: "1px solid #dce3de",
                      }}
                    />
                  </div>
                )}
              </label>

              <label style={{ gridColumn: "1 / -1" }}>
                Description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={updateField}
                  rows="3"
                />
              </label>
            </div>

            <label className="coupon-checkbox">
              <input
                name="is_active"
                type="checkbox"
                checked={form.is_active}
                onChange={updateField}
              />
              Active product
            </label>

            <label className="coupon-checkbox">
              <input
                name="is_featured"
                type="checkbox"
                checked={form.is_featured}
                onChange={updateField}
              />
              Featured product
            </label>

            {error && <div className="coupon-error">{error}</div>}

            <div className="coupon-modal-actions">
              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>

              <button
                className="primary-button"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Add Product"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}



function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [session, setSession] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  async function loadAdminProfile(user) {
    if (!user) {
      setAdminProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", user.id)
      .single();

    if (error) {
      setAuthError("Unable to load your admin profile: " + error.message);
      setAdminProfile(null);
      return;
    }

    if (!["admin", "manager"].includes(data.role)) {
      setAuthError("This account does not have admin access.");
      setAdminProfile(null);
      await supabase.auth.signOut();
      return;
    }

    setAuthError("");
    setAdminProfile({
      ...data,
      email: user.email,
      displayName:
        data.full_name ||
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "Administrator"
    });
  }

  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setAuthError(error.message);
      }

      const currentSession = data?.session || null;
      setSession(currentSession);

      if (currentSession?.user) {
        await loadAdminProfile(currentSession.user);
      }

      if (mounted) setAuthLoading(false);
    }

    initializeAuth();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return;

      setSession(newSession);

      if (newSession?.user) {
        Promise.resolve().then(() => {
          if (mounted) loadAdminProfile(newSession.user);
        });
      } else {
        setAdminProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogin(user) {
    setAuthError("");
    await loadAdminProfile(user);
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthError(error.message);
      return;
    }

    setSession(null);
    setAdminProfile(null);
    setActivePage("Dashboard");
  }

  if (authLoading) {
    return <div style={{ padding: "40px" }}>Checking admin session...</div>;
  }

  if (!session) {
    return (
      <>
        <AdminLogin onLogin={handleLogin} />
        {authError && (
          <p style={{ textAlign: "center", color: "red" }}>{authError}</p>
        )}
      </>
    );
  }

  if (!adminProfile) {
    return (
      <div style={{ padding: "40px" }}>
        <h2>Admin access unavailable</h2>
        <p>{authError || "Loading your admin profile..."}</p>
        <button onClick={handleLogout}>Sign out</button>
      </div>
    );
  }

  return (
    <div className="admin-app">
      <aside className={`sidebar ${sidebarOpen ? "" : "collapsed"}`}>
        <div className="admin-brand">
          <Leaf size={27} />
          {sidebarOpen && <span>Veggy<span>Mart</span></span>}
        </div>

        <div className="sidebar-label">
          {sidebarOpen && "MAIN MENU"}
        </div>

        <nav>
          {menuItems.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={activePage === item.name ? "active" : ""}
                onClick={() => setActivePage(item.name)}
                title={item.name}
              >
                <Icon size={20} />
                {sidebarOpen && <span>{item.name}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-avatar">
            {adminProfile.displayName.charAt(0).toUpperCase()}
          </div>
          {sidebarOpen && (
            <div>
              <strong>{adminProfile.displayName}</strong>
              <small>{adminProfile.email}</small>
            </div>
          )}
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="header-left">
            <button
              className="icon-button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu size={21} />
            </button>
            <div>
              <h2>{activePage}</h2>
              <small>VeggyMart / {activePage}</small>
            </div>
          </div>

          <div className="header-right">
            <button className="icon-button">
              <Bell size={20} />
            </button>

            <div className="header-profile">
              <div className="admin-avatar">
                {adminProfile.displayName.charAt(0).toUpperCase()}
              </div>
              <span>{adminProfile.displayName}</span>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  padding: "8px"
                }}
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="dashboard-content">
          {activePage === "Dashboard" ? (
            <>
              <div className="welcome-section">
                <div>
                  <h1>Welcome to VeggyMart 👋</h1>
                  <p>Here's what's happening with your store today.</p>
                </div>
                <span className="store-status">
                  <i /> Store Dashboard
                </span>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon green"><Package /></div>
                  <p>Total Products</p>
                  <h2>0</h2>
                  <small>Products in catalogue</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange"><ShoppingCart /></div>
                  <p>Total Orders</p>
                  <h2>0</h2>
                  <small>Orders received</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon blue"><Users /></div>
                  <p>Total Customers</p>
                  <h2>0</h2>
                  <small>Registered customers</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple"><Warehouse /></div>
                  <p>Low Stock Products</p>
                  <h2>0</h2>
                  <small>Products requiring attention</small>
                </div>
              </div>

              <div className="dashboard-grid">
                <section className="panel quick-actions">
                  <h3>Quick Actions</h3>
                  <p>Manage your store efficiently.</p>

                  <button onClick={() => setActivePage("Products")}>
                    <Package size={19} />
                    <span>
                      <strong>Manage Products</strong>
                      <small>Add, edit and delete products</small>
                    </span>
                  </button>

                  <button onClick={() => setActivePage("Categories")}>
                    <Tags size={19} />
                    <span>
                      <strong>Manage Categories</strong>
                      <small>Organize your product categories</small>
                    </span>
                  </button>

                  <button onClick={() => setActivePage("Coupons & Offers")}>
                    <TicketPercent size={19} />
                    <span>
                      <strong>Manage Coupons & Offers</strong>
                      <small>Create and manage promotional discounts</small>
                    </span>
                  </button>

                  <button onClick={() => setActivePage("Inventory")}>
                    <Warehouse size={19} />
                    <span>
                      <strong>Manage Inventory</strong>
                      <small>Update product stock</small>
                    </span>
                  </button>
                </section>

                <section className="panel store-overview">
                  <h3>Store Overview</h3>
                  <p>Your VeggyMart store configuration.</p>
                  <div><span>Store Location</span><strong>Warangal</strong></div>
                  <div><span>Operating Hours</span><strong>9 AM – 9 PM</strong></div>
                  <div><span>Product Categories</span><strong>2</strong></div>
                  <div><span>Store Status</span><strong className="online">Active</strong></div>
                </section>
              </div>
            </>
          ) : activePage === "Categories" ? (
            <CategoriesPage />
          ) : activePage === "Products" ? (
            <ProductsPage />
          ) : activePage === "Coupons & Offers" ? (
  <CouponsPage />
) : activePage === "Inventory" ? (
  <InventoryPage />
  ) : activePage === "Orders" ? (
  <OrdersPage />
  ) : activePage === "Customers" ? (
  <CustomersPage />
  ) : activePage === "Reports" ? (
  <ReportsPage />
  ) : activePage === "Settings" ? (
  <SettingsPage />
) : (
  <section className="panel page-placeholder">
              <div className="placeholder-icon">
                {(() => {
                  const Icon = menuItems.find(
                    item => item.name === activePage
                  )?.icon || Package;
                  return <Icon size={32} />;
                })()}
              </div>
              <h2>{activePage} Management</h2>
              <p>This module will be implemented in the next development step.</p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
