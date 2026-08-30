'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../../lib/apiClient';

export default function OrdersPage() {
  const { token, ready, user } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (ready && !user) router.push('/login');
  }, [ready, user, router]);

  useEffect(() => {
    if (!token) return;
    apiFetch('/orders', { token })
      .then((data) => setOrders(data.orders))
      .catch((err) => setError(err.message));
  }, [token]);

  if (!user) return null;

  return (
    <div>
      <h1>Your orders</h1>
      {error && <p className="error">{error}</p>}
      {orders.length === 0 && <p>No orders yet.</p>}
      {orders.map((order) => (
        <div className="order-card" key={order.id} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <strong>Order #{order.id}</strong>
            <span>{new Date(order.createdAt).toLocaleDateString()}</span>
          </div>
          <div>{order.items.length} item(s) — ${(order.totalCents / 100).toFixed(2)}</div>
          <div style={{ fontSize: '0.85rem', color: '#666' }}>Status: {order.status}</div>
        </div>
      ))}
    </div>
  );
}
