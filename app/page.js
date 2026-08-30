'use client';

import { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import { apiFetch } from '../lib/apiClient';

export default function HomePage() {
  const { token, user } = useAuth();
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    apiFetch('/products')
      .then((data) => setProducts(data.products))
      .catch((err) => setError(err.message));
  }, []);

  async function addToCart(productId) {
    setError('');
    setAddingId(productId);
    try {
      await apiFetch('/cart', { method: 'POST', token, body: { productId, quantity: 1 } });
    } catch (err) {
      setError(err.message);
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div>
      <h1>Shop</h1>
      {error && <p className="error">{error}</p>}
      <div className="product-grid">
        {products.map((p) => (
          <div className="product-card" key={p.id}>
            <h3>{p.name}</h3>
            <p className="price">${(p.priceCents / 100).toFixed(2)}</p>
            <p className="stock">{p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}</p>
            <button
              className="primary"
              disabled={!user || p.stock === 0 || addingId === p.id}
              onClick={() => addToCart(p.id)}
            >
              {!user ? 'Log in to buy' : addingId === p.id ? 'Adding...' : 'Add to cart'}
            </button>
          </div>
        ))}
      </div>
      {products.length === 0 && !error && <p>No products yet.</p>}
    </div>
  );
}
