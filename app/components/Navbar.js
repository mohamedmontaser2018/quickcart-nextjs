'use client';

import Link from 'next/link';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="navbar">
      <Link href="/" className="brand">QuickCart</Link>
      <div className="nav-links">
        <Link href="/">Shop</Link>
        {user && <Link href="/cart">Cart</Link>}
        {user && <Link href="/orders">Orders</Link>}
        {user ? (
          <>
            <span className="user-name">{user.name}</span>
            <button onClick={logout}>Log out</button>
          </>
        ) : (
          <>
            <Link href="/login">Log in</Link>
            <Link href="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}
