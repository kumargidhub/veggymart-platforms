
import { useState } from "react";
import {
  Search, ShoppingCart, MapPin, Menu, User,
  ChevronDown, Heart, Plus, Minus, Leaf, Truck,
  ShieldCheck, Clock
} from "lucide-react";
import "./App.css";

const categories = [
  { name: "Vegetables", icon: "🥦" },
  { name: "Greeny Leafs", icon: "🥬" },
];

const products = [
  { id: 1, name: "Fresh Tomatoes", unit: "500 g", price: 35, oldPrice: 45, emoji: "🍅", category: "Vegetables", tag: "BESTSELLER" },
  { id: 2, name: "Green Spinach", unit: "250 g", price: 25, oldPrice: 30, emoji: "🥬", category: "Greeny Leafs", tag: "FRESH" },
  { id: 3, name: "Fresh Carrots", unit: "500 g", price: 40, oldPrice: 50, emoji: "🥕", category: "Vegetables", tag: "POPULAR" },
  { id: 4, name: "Green Capsicum", unit: "500 g", price: 45, oldPrice: 55, emoji: "🫑", category: "Vegetables", tag: "FRESH" },
  { id: 5, name: "Fresh Broccoli", unit: "1 piece", price: 65, oldPrice: 80, emoji: "🥦", category: "Vegetables", tag: "HEALTHY" },
  { id: 6, name: "Green Coriander", unit: "100 g", price: 15, oldPrice: 20, emoji: "🌿", category: "Greeny Leafs", tag: "FRESH" },
  { id: 7, name: "Red Onion", unit: "1 kg", price: 40, oldPrice: 48, emoji: "🧅", category: "Vegetables", tag: "POPULAR" },
  { id: 8, name: "Fresh Cucumber", unit: "500 g", price: 30, oldPrice: 38, emoji: "🥒", category: "Vegetables", tag: "FRESH" }
];

function App() {
  const [cart, setCart] = useState({});
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [location, setLocation] = useState("Warangal");

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const cartTotal = products.reduce(
    (sum, p) => sum + p.price * (cart[p.id] || 0), 0
  );

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "All" || p.category === category;
    return matchesSearch && matchesCategory;
  });

  const updateCart = (id, change) => {
    setCart(previous => ({
      ...previous,
      [id]: Math.max(0, (previous[id] || 0) + change)
    }));
  };

  const selectCategory = (selectedCategory) => {
    setCategory(selectedCategory);
    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth"
    });
  };

  return (
    <div className="app">
      <div className="top-strip">
        Fresh groceries delivered to your doorstep in Warangal
      </div>

      <header className="header">
        <div className="header-main">
          <a className="brand" href="#">
            <span className="brand-icon"><Leaf size={25} /></span>
            <span>Veggy<span>Mart</span></span>
          </a>

          <button
            className="location"
            onClick={() => setLocation(
              location === "Warangal" ? "Select location" : "Warangal"
            )}
          >
            <MapPin size={19} />
            <span>
              <small>Delivering to</small>
              <strong>{location}</strong>
            </span>
            <ChevronDown size={16} />
          </button>

          <div className="search-box">
            <Search size={20} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search vegetables, leafy greens..."
            />
          </div>

          <button className="account">
            <User size={21} />
            <span>Account</span>
          </button>

          <button className="cart-button">
            <ShoppingCart size={22} />
            <span>Cart</span>
            <b>{cartCount}</b>
          </button>
        </div>

        <nav className="nav">
          <a href="#categories">
            <Menu size={18} /> Shop by Category
          </a>

          <button onClick={() => selectCategory("Vegetables")}>
            Vegetables
          </button>

          <button onClick={() => selectCategory("Greeny Leafs")}>
            Greeny Leafs
          </button>
          <a href="#offers" className="nav-offer">Special Offers</a>

        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="hero-label">FRESHNESS YOU CAN TRUST</span>
            <h1>Good Food.<br /><span>Better Living.</span></h1>
            <p>
              Fresh vegetables and leafy greens, carefully selected
              and delivered to your doorstep.
            </p>
            <a href="#products" className="shop-button">
              Shop Fresh Produce →
            </a>
            <div className="hero-note">
              🌱 Freshness delivered every day
            </div>
          </div>

          <div className="hero-art">
            <div className="hero-circle">🥬</div>
            <span className="floating fruit-one">🍅</span>
            <span className="floating fruit-two">🥕</span>
            <span className="floating fruit-three">🥦</span>
            <span className="floating fruit-four">🥒</span>
          </div>
        </section>

        <section className="benefits">
          <div>
            <Truck />
            <span>
              <strong>Home Delivery</strong>
              <small>Convenient doorstep delivery</small>
            </span>
          </div>
          <div>
            <Leaf />
            <span>
              <strong>Fresh Produce</strong>
              <small>Freshness in every order</small>
            </span>
          </div>
          <div>
            <ShieldCheck />
            <span>
              <strong>Quality Assured</strong>
              <small>Carefully selected products</small>
            </span>
          </div>
          <div>
            <Clock />
            <span>
              <strong>9 AM – 9 PM</strong>
              <small>Daily store operations</small>
            </span>
          </div>
        </section>

        <section className="categories-section" id="categories">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EXPLORE OUR COLLECTION</span>
              <h2>Shop by Category</h2>
            </div>
            <button
              className="clear-filter"
              onClick={() => {
                setCategory("All");
                document.getElementById("products")?.scrollIntoView({
                  behavior: "smooth"
                });
              }}
            >
              View all →
            </button>
          </div>

          <div className="category-grid">
            {categories.map(item => (
              <button
                key={item.name}
                className={`category-card ${category === item.name ? "selected" : ""
                  }`}
                onClick={() => selectCategory(item.name)}
              >
                <span>{item.icon}</span>
                <strong>{item.name}</strong>
              </button>
            ))}
          </div>
        </section>

        <section className="products-section" id="products">
          <div className="section-heading">
            <div>
              <span className="eyebrow">HANDPICKED FOR YOU</span>
              <h2>
                {category === "All" ? "Fresh Picks for You" : category}
              </h2>
            </div>

            <button
              className="clear-filter"
              onClick={() => setCategory("All")}
            >
              View all products →
            </button>
          </div>

          <div className="product-grid">
            {filteredProducts.map(product => (
              <article className="product-card" key={product.id}>
                <span className="product-tag">{product.tag}</span>

                <button className="wishlist">
                  <Heart size={18} />
                </button>

                <div className="product-image">{product.emoji}</div>

                <div className="product-info">
                  <h3>{product.name}</h3>
                  <p>{product.unit}</p>

                  <div className="product-bottom">
                    <div>
                      <strong>₹{product.price}</strong>
                      <del>₹{product.oldPrice}</del>
                    </div>

                    {cart[product.id] ? (
                      <div className="quantity-control">
                        <button onClick={() => updateCart(product.id, -1)}>
                          <Minus size={15} />
                        </button>
                        <b>{cart[product.id]}</b>
                        <button onClick={() => updateCart(product.id, 1)}>
                          <Plus size={15} />
                        </button>
                      </div>
                    ) : (
                      <button
                        className="add-button"
                        onClick={() => updateCart(product.id, 1)}
                      >
                        <Plus size={15} /> ADD
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}

            {filteredProducts.length === 0 && (
              <p>No matching products found.</p>
            )}
          </div>
        </section>

        <section className="delivery-banner" id="offers">
          <div>
            <span>FRESHNESS AT YOUR DOORSTEP</span>
            <h2>Your daily vegetables, made easy.</h2>
            <p>Explore fresh produce with VeggyMart.</p>
          </div>
          <a href="#products">Explore Products →</a>
        </section>
      </main>

      <footer>
        <div className="footer-brand">🌱 VeggyMart</div>
        <p>Freshness you can trust. Good food for better living.</p>
        <p>© 2026 VeggyMart. All rights reserved.</p>
      </footer>

      {cartCount > 0 && (
        <div className="cart-summary">
          <span>{cartCount} items · ₹{cartTotal}</span>
          <button onClick={() => alert(
            "Cart checkout will be implemented in the next phase."
          )}>
            View Cart →
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
