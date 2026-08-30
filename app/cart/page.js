'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../../lib/apiClient';

export default function CartPage() {
  const { token, ready, user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => {
    if (ready && !user) router.push('/login');
  }, [ready, user, router]);

  useEffect(() => {
    if (!token) return;
    refresh();
  }, [token]);

  function refresh() {
    apiFetch('/cart', { token })
      .then((data) => setItems(data.items))
      .catch((err) => setError(err.message));
  }

  async function removeItem(productId) {
    setError('');
    try {
      await apiFetch(`/cart/${productId}`, { method: 'DELETE', token });
      refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  async function placeOrder() {
    setError('');
    setCheckingOut(true);
    try {
      await apiFetch('/orders', { method: 'POST', token });
      router.push('/orders');
    } catch (err) {
      setError(err.message);
    } finally {
      setCheckingOut(false);
    }
  }

  const totalCents = items.reduce((sum, i) => sum + i.product.priceCents * i.quantity, 0);

  if (!user) return null;

  return (
    <div>
      <h1>Your cart</h1>
      {error && <p className="error">{error}</p>}
      {items.length === 0 && <p>Your cart is empty.</p>}
      {items.map((item) => (
        <div className="cart-row" key={item.id}>
          <div>
            <strong>{item.product.name}</strong> × {item.quantity}
          </div>
          <div>
            ${((item.product.priceCents * item.quantity) / 100).toFixed(2)}
            <button onClick={() => removeItem(item.productId)} style={{ marginLeft: '1rem' }}>
              Remove
            </button>
          </div>
        </div>
      ))}
      {items.length > 0 && (
        <>
          <div className="total-row">
            <span>Total</span>
            <span>${(totalCents / 100).toFixed(2)}</span>
          </div>
          <button className="primary" onClick={placeOrder} disabled={checkingOut} style={{ marginTop: '1rem' }}>
            {checkingOut ? 'Placing order...' : 'Checkout'}
          </button>
        </>
      )}
    </div>
  );
}
