'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from './AuthProvider';
import { LogIn, LogOut, User } from 'lucide-react';

export default function TopRightMenu() {
  const { role, logout } = useAuth();

  return (
    <div style={{ position: 'fixed', top: '24px', right: '32px', zIndex: 100 }}>
      {role === 'ADMIN' ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', backgroundColor: '#FFFFFF', padding: '8px 16px', borderRadius: '999px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '28px', height: '28px', backgroundColor: '#FEF2F2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <User size={14} color="#EF4444" />
            </div>
            <span style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>관리자</span>
          </div>
          <button 
            onClick={() => {
              logout();
              window.location.href = '/';
            }}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', fontSize: '13px', fontWeight: 600 }}
          >
            <LogOut size={14} />
            로그아웃
          </button>
        </div>
      ) : (
        <Link href="/login" style={{ textDecoration: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#2563EB', color: '#FFFFFF', padding: '10px 20px', borderRadius: '999px', fontWeight: 700, fontSize: '14px', boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)' }}>
            <LogIn size={16} />
            로그인
          </div>
        </Link>
      )}
    </div>
  );
}
