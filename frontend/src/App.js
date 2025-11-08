import React, { useState, useEffect } from 'react';
import { ShoppingCart, Trash2, Plus, Minus, CheckCircle, X, Loader } from 'lucide-react';
import axios from 'axios';

// API Configuration
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const USER_ID = 'guest';

function App() {
  // State Management
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [view, setView] = useState('products');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [checkoutForm, setCheckoutForm] = useState({ name: '', email: '' });

  // Fetch data on mount
  useEffect(() => {
    fetchProducts();
    fetchCart();
  }, []);

  // Auto-clear messages
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  // API Calls
  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE}/products`);
      setProducts(response.data.data);
      setError('');
    } catch (err) {
      setError('Failed to load products. Please ensure the backend is running.');
      console.error('Fetch products error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCart = async () => {
    try {
      const response = await axios.get(`${API_BASE}/cart`, {
        params: { userId: USER_ID }
      });
      setCart(response.data.data.items);
    } catch (err) {
      console.error('Failed to load cart:', err);
    }
  };

  const addToCart = async (productId, quantity = 1) => {
    try {
      setLoading(true);
      await axios.post(`${API_BASE}/cart`, {
        productId,
        quantity,
        userId: USER_ID
      });
      await fetchCart();
      setSuccess('Item added to cart!');
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add to cart');
    } finally {
      setLoading(false);
    }
  };

  const updateCartQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) {
      await removeFromCart(itemId);
      return;
    }

    try {
      await axios.put(`${API_BASE}/cart/${itemId}`, { quantity: newQuantity });
      await fetchCart();
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update cart');
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      await axios.delete(`${API_BASE}/cart/${itemId}`);
      await fetchCart();
      setSuccess('Item removed from cart');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to remove item');
    }
  };

  const handleCheckout = async () => {
    if (!checkoutForm.name.trim()) {
      setError('Please enter your name');
      return;
    }

    if (!checkoutForm.email.trim()) {
      setError('Please enter your email');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(checkoutForm.email)) {
      setError('Please enter a valid email address');
      return;
    }

    if (cart.length === 0) {
      setError('Your cart is empty');
      return;
    }

    setLoading(true);
    
    try {
      const response = await axios.post(`${API_BASE}/checkout`, {
        cartItems: cart,
        customerName: checkoutForm.name,
        customerEmail: checkoutForm.email,
        userId: USER_ID
      });
      
      setReceipt(response.data.data);
      setCart([]);
      setCheckoutForm({ name: '', email: '' });
      setError('');
      setSuccess('Order placed successfully!');
    } catch (err) {
      setError(err.response?.data?.error || 'Checkout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Utility Functions
  const calculateTotal = () => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2);
  };

  const getCartItemCount = () => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  // Components
  const ProductCard = ({ product }) => (
    <div className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
      <div className="text-6xl text-center mb-4">{product.image}</div>
      <h3 className="font-semibold text-lg mb-2 text-gray-800 truncate">{product.name}</h3>
      <p className="text-sm text-gray-500 mb-3">{product.category}</p>
      <div className="flex items-center justify-between mb-3">
        <span className="text-2xl font-bold text-blue-600">${product.price}</span>
        {product.stock && (
          <span className="text-xs text-gray-400">Stock: {product.stock}</span>
        )}
      </div>
      <button
        onClick={() => addToCart(product.id)}
        disabled={loading}
        className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
      >
        <Plus size={16} /> Add to Cart
      </button>
    </div>
  );

  const CartItem = ({ item }) => (
    <div className="bg-white rounded-lg p-4 shadow-sm flex flex-col sm:flex-row items-center gap-4 hover:shadow-md transition-shadow">
      <div className="text-4xl">{item.image}</div>
      <div className="flex-1 text-center sm:text-left">
        <h4 className="font-semibold text-gray-800">{item.name}</h4>
        <p className="text-gray-600">${item.price}</p>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={() => updateCartQuantity(item._id, item.quantity - 1)}
          className="p-1 bg-gray-200 rounded hover:bg-gray-300 transition-colors"
        >
          <Minus size={16} />
        </button>
        <span className="font-semibold w-8 text-center">{item.quantity}</span>
        <button
          onClick={() => updateCartQuantity(item._id, item.quantity + 1)}
          className="p-1 bg-gray-200 rounded hover:bg-gray-300 transition-colors"
        >
          <Plus size={16} />
        </button>
      </div>
      <div className="font-bold text-lg text-gray-800 min-w-[80px] text-center sm:text-right">
        ${(item.price * item.quantity).toFixed(2)}
      </div>
      <button
        onClick={() => removeFromCart(item._id)}
        className="p-2 text-red-500 hover:bg-red-50 rounded transition-colors"
      >
        <Trash2 size={20} />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-blue-600 flex items-center gap-2">
            🛒 Vibe Commerce
          </h1>
          <nav className="flex gap-4">
            <button
              onClick={() => setView('products')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                view === 'products' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Products
            </button>
            <button
              onClick={() => setView('cart')}
              className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-colors ${
                view === 'cart' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <ShoppingCart size={20} />
              <span>Cart</span>
              {cart.length > 0 && (
                <span className="bg-red-500 text-white text-xs rounded-full px-2 py-0.5">
                  {getCartItemCount()}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Notifications */}
      {error && (
        <div className="max-w-7xl mx-auto px-4 mt-4">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex justify-between items-center animate-fadeIn">
            <span className="flex items-center gap-2">
              <X size={20} />
              {error}
            </span>
            <button onClick={() => setError('')} className="text-red-900 hover:text-red-700 font-bold">
              ✕
            </button>
          </div>
        </div>
      )}
      
      {success && (
        <div className="max-w-7xl mx-auto px-4 mt-4">
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex justify-between items-center animate-fadeIn">
            <span className="flex items-center gap-2">
              <CheckCircle size={20} />
              {success}
            </span>
            <button onClick={() => setSuccess('')} className="text-green-900 hover:text-green-700 font-bold">
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Products View */}
        {loading && view === 'products' && (
          <div className="text-center py-12">
            <Loader className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading products...</p>
          </div>
        )}

        {!loading && view === 'products' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-3xl font-bold text-gray-800">Our Products</h2>
              <p className="text-gray-600">{products.length} items available</p>
            </div>
            {products.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg mb-4">No products available</p>
                <button
                  onClick={fetchProducts}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Cart View */}
        {view === 'cart' && (
          <div>
            <h2 className="text-3xl font-bold mb-6 text-gray-800">Shopping Cart</h2>
            {cart.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow">
                <ShoppingCart size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-lg mb-2">Your cart is empty</p>
                <p className="text-gray-400 mb-6">Add some products to get started!</p>
                <button
                  onClick={() => setView('products')}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map(item => (
                  <CartItem key={item._id} item={item} />
                ))}
                
                <div className="bg-white rounded-lg p-6 shadow-md">
                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal ({getCartItemCount()} items)</span>
                      <span>${calculateTotal()}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span>Shipping</span>
                      <span className="text-green-600">FREE</span>
                    </div>
                  </div>
                  <div className="border-t pt-4 flex justify-between items-center mb-4">
                    <span className="text-xl font-semibold">Total:</span>
                    <span className="text-3xl font-bold text-blue-600">${calculateTotal()}</span>
                  </div>
                  <button
                    onClick={() => setView('checkout')}
                    className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 font-semibold transition-colors"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Checkout View */}
        {view === 'checkout' && (
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold mb-6 text-gray-800">Checkout</h2>
            
            <div className="bg-white rounded-lg p-6 shadow-md mb-6">
              <h3 className="text-xl font-semibold mb-4">Order Summary</h3>
              <div className="space-y-2 mb-4">
                {cart.map(item => (
                  <div key={item._id} className="flex justify-between text-gray-700">
                    <span className="flex-1">{item.name} × {item.quantity}</span>
                    <span className="font-medium">${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>${calculateTotal()}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Shipping</span>
                  <span className="text-green-600">FREE</span>
                </div>
                <div className="flex justify-between text-xl font-bold pt-2 border-t">
                  <span>Total</span>
                  <span className="text-blue-600">${calculateTotal()}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-md">
              <h3 className="text-xl font-semibold mb-4">Customer Information</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-gray-700 mb-2 font-medium">
                    Full Name *
                  </label>
                  <input
                    id="name"
                    type="text"
                    value={checkoutForm.name}
                    onChange={(e) => setCheckoutForm({...checkoutForm, name: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-gray-700 mb-2 font-medium">
                    Email Address *
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={checkoutForm.email}
                    onChange={(e) => setCheckoutForm({...checkoutForm, email: e.target.value})}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                    placeholder="john@example.com"
                  />
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader className="animate-spin" size={20} />
                      Processing...
                    </>
                  ) : (
                    'Complete Order'
                  )}
                </button>
                <p className="text-sm text-gray-500 text-center">
                  This is a demo checkout. No actual payment will be processed.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Receipt Modal */}
      {receipt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-lg p-8 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="text-center mb-6">
              <CheckCircle size={64} className="mx-auto text-green-500 mb-4" />
              <h2 className="text-2xl font-bold text-gray-800">Order Confirmed!</h2>
              <p className="text-gray-600 mt-2">Thank you for your purchase</p>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                <div>
                  <p className="text-gray-500">Order ID</p>
                  <p className="font-semibold text-gray-800">{receipt.orderId}</p>
                </div>
                <div>
                  <p className="text-gray-500">Date</p>
                  <p className="font-semibold text-gray-800">
                    {new Date(receipt.timestamp).toLocaleDateString()}
                  </p>
                </div>
              </div>
              
              <div className="border-t pt-4 mb-4">
                <h4 className="font-semibold mb-2 text-gray-800">Items</h4>
                <div className="space-y-2">
                  {receipt.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-gray-700">{item.name} ×{item.quantity}</span>
                      <span className="font-medium text-gray-800">
                        ${(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="border-t pt-4 flex justify-between font-bold text-lg">
                <span>Total Paid</span>
                <span className="text-blue-600">${receipt.total}</span>
              </div>
            </div>
            
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <p className="text-sm text-gray-700 mb-2">
                📧 A confirmation email has been sent to:
              </p>
              <p className="font-semibold text-blue-700">
                {receipt.customer.email}
              </p>
            </div>
            
            <button
              onClick={() => {
                setReceipt(null);
                setView('products');
              }}
              className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;