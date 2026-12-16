
import { useEffect, useState } from "react";

import {
    Plus, Search, Pencil, Trash2, Tags, X, Image as ImageIcon
} from "lucide-react";
import "./CategoriesPage.css";
import { supabase } from "./lib/supabase";

export default function CategoriesPage() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState("");
    const [selectedImage, setSelectedImage] = useState(null);
    const [imagePreview, setImagePreview] = useState("");
    const emptyForm = {
        name: "",
        slug: "",
        description: "",
        image_url: "",
        is_active: true,
        sort_order: 0
    };

    const [form, setForm] = useState(emptyForm);

    useEffect(() => {
        loadCategories();
    }, []);

    async function loadCategories() {
        setLoading(true);
        setError("");

        const { data, error } = await supabase
            .from("categories")
            .select("*")
            .order("sort_order", { ascending: true });

        if (error) {
            setError(error.message);
        } else {
            setCategories(data || []);
        }

        setLoading(false);
    }

    function generateSlug(value) {
        return value
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
    }

    function openCreateForm() {
        setEditingId(null);
        setForm(emptyForm);
        setError("");
        setShowForm(true);
        setSelectedImage(null);
        setImagePreview("");
    }

    function openEditForm(category) {
        setEditingId(category.id);
        setForm({
            name: category.name || "",
            slug: category.slug || "",
            description: category.description || "",
            image_url: category.image_url || "",
            is_active: category.is_active,
            sort_order: category.sort_order ?? 0
        });
        setError("");
        setShowForm(true);
        setSelectedImage(null);
        setImagePreview(category.image_url || "");
    }
    function handleImageChange(e) {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            setError("Only JPG, PNG and WebP images are allowed.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5 MB.");
            return;
        }

        setSelectedImage(file);
        setImagePreview(URL.createObjectURL(file));
        setError("");
    }
    async function saveCategory(e) {
        e.preventDefault();

        if (!form.name.trim()) {
            setError("Category name is required.");
            return;
        }

        setSaving(true);
        setError("");
        let uploadedImageUrl = form.image_url;

        if (selectedImage) {
            const safeFileName = selectedImage.name.replace(/[^a-zA-Z0-9.-]/g, "-");
            const filePath = `${crypto.randomUUID()}-${safeFileName}`;

            const { error: uploadError } = await supabase.storage
                .from("category-images")
                .upload(filePath, selectedImage, {
                    cacheControl: "3600",
                    upsert: false
                });

            if (uploadError) {
                setError(uploadError.message);
                setSaving(false);
                return;
            }

            const { data } = supabase.storage
                .from("category-images")
                .getPublicUrl(filePath);

            uploadedImageUrl = data.publicUrl;
        }
        const payload = {
            name: form.name.trim(),
            slug: form.slug.trim() || generateSlug(form.name),
            description: form.description.trim(),
            image_url: uploadedImageUrl?.trim() || null,
            is_active: form.is_active,
            sort_order: Number(form.sort_order) || 0,
            updated_at: new Date().toISOString()
        };

        const result = editingId
            ? await supabase
                .from("categories")
                .update(payload)
                .eq("id", editingId)
            : await supabase
                .from("categories")
                .insert([payload]);

        if (result.error) {
            setError(result.error.message);
            setSaving(false);
            return;
        }

        setShowForm(false);
        setForm(emptyForm);
        setEditingId(null);
        setSelectedImage(null);
        setImagePreview("");
        setSaving(false);
        await loadCategories();
    }

    async function toggleStatus(category) {
        const { error } = await supabase
            .from("categories")
            .update({
                is_active: !category.is_active,
                updated_at: new Date().toISOString()
            })
            .eq("id", category.id);

        if (error) {
            setError(error.message);
            return;
        }

        await loadCategories();
    }

    async function deleteCategory(category) {
        const confirmed = window.confirm(
            `Delete "${category.name}"? This cannot be undone.`
        );

        if (!confirmed) return;

        const { count, error: checkError } = await supabase
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("category_id", category.id);

        if (checkError) {
            setError(checkError.message);
            return;
        }

        if (count > 0) {
            setError(
                `Cannot delete "${category.name}" because ${count} product(s) use it. Deactivate it instead.`
            );
            return;
        }

        const { error } = await supabase
            .from("categories")
            .delete()
            .eq("id", category.id);

        if (error) {
            setError(error.message);
            return;
        }

        await loadCategories();
    }

    const filteredCategories = categories.filter(category =>
        category.name.toLowerCase().includes(search.toLowerCase()) ||
        (category.slug || "").toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="categories-page">
            <div className="categories-heading">
                <div>
                    <h1>Categories</h1>
                    <p>Organize and manage your product categories.</p>
                </div>

                <button className="primary-button" onClick={openCreateForm}>
                    <Plus size={18} /> Add Category
                </button>
            </div>

            {error && (
                <div className="category-error">
                    {error}
                    <button onClick={() => setError("")}><X size={16} /></button>
                </div>
            )}

            <div className="category-toolbar">
                <div className="category-search">
                    <Search size={18} />
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search categories..."
                    />
                </div>
                <span>{filteredCategories.length} categories</span>
            </div>

            {loading ? (
                <div className="category-empty">Loading categories...</div>
            ) : filteredCategories.length === 0 ? (
                <div className="category-empty">
                    <Tags size={38} />
                    <h3>No categories found</h3>
                    <p>Add your first product category.</p>
                    <button className="primary-button" onClick={openCreateForm}>
                        <Plus size={18} /> Add Category
                    </button>
                </div>
            ) : (
                <div className="category-grid">
                    {filteredCategories.map(category => (
                        <div className="category-card" key={category.id}>
                            <div className="category-image">
                                {category.image_url ? (
                                    <img src={category.image_url} alt={category.name} />
                                ) : (
                                    <ImageIcon size={34} />
                                )}
                            </div>

                            <div className="category-details">
                                <h3>{category.name}</h3>
                                <p>{category.description || "No description"}</p>
                                <small>Slug: {category.slug}</small>

                                <span className={
                                    category.is_active ? "category-active" : "category-inactive"
                                }>
                                    {category.is_active ? "Active" : "Inactive"}
                                </span>
                            </div>

                            <div className="category-actions">
                                <button
                                    title="Edit"
                                    onClick={() => openEditForm(category)}
                                >
                                    <Pencil size={17} />
                                </button>

                                <button
                                    title={category.is_active ? "Deactivate" : "Activate"}
                                    onClick={() => toggleStatus(category)}
                                >
                                    {category.is_active ? "Deactivate" : "Activate"}
                                </button>

                                <button
                                    title="Delete"
                                    onClick={() => deleteCategory(category)}
                                >
                                    <Trash2 size={17} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showForm && (
                <div className="category-modal-overlay">
                    <form className="category-modal" onSubmit={saveCategory}>
                        <div className="category-modal-header">
                            <h2>{editingId ? "Edit Category" : "Add Category"}</h2>
                            <button type="button" onClick={() => setShowForm(false)}>
                                <X size={21} />
                            </button>
                        </div>

                        <label>Category Name *</label>
                        <input
                            required
                            value={form.name}
                            onChange={e => {
                                const name = e.target.value;
                                setForm(prev => ({
                                    ...prev,
                                    name,
                                    slug: editingId ? prev.slug : generateSlug(name)
                                }));
                            }}
                            placeholder="Example: Vegetables"
                        />

                        <label>Slug</label>
                        <input
                            value={form.slug}
                            onChange={e =>
                                setForm(prev => ({ ...prev, slug: e.target.value }))
                            }
                            placeholder="vegetables"
                        />

                        <label>Description</label>
                        <textarea
                            value={form.description}
                            onChange={e =>
                                setForm(prev => ({ ...prev, description: e.target.value }))
                            }
                            placeholder="Category description"
                            rows={3}
                        />

                        <label>Category Image</label>

                        <div className="category-upload">
                            {imagePreview && (
                                <img
                                    src={imagePreview}
                                    alt="Category preview"
                                    className="category-image-preview"
                                />
                            )}

                            <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleImageChange}
                            />

                            <small>JPG, PNG or WebP. Maximum size: 5 MB.</small>
                        </div>

                        <label>Sort Order</label>
                        <input
                            type="number"
                            min="0"
                            value={form.sort_order}
                            onChange={e =>
                                setForm(prev => ({ ...prev, sort_order: e.target.value }))
                            }
                        />

                        <label className="category-checkbox">
                            <input
                                type="checkbox"
                                checked={form.is_active}
                                onChange={e =>
                                    setForm(prev => ({
                                        ...prev,
                                        is_active: e.target.checked
                                    }))
                                }
                            />
                            Active category
                        </label>

                        <div className="category-modal-actions">
                            <button
                                type="button"
                                className="secondary-button"
                                onClick={() => setShowForm(false)}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="primary-button"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : editingId ? "Save Changes" : "Add Category"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}
