'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { Lock, User, LogIn } from 'lucide-react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      // 'admin' / '12345678'
      if (btoa(username) === 'YWRtaW4=' && btoa(password) === 'MTIzNDU2Nzg=') {
        login('ADMIN');
        router.push('/');
      } else {
        alert("관리자 아이디 또는 비밀번호가 일치하지 않습니다.");
      }
    }, 500);
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 'calc(100vh - 96px)' }}>
      <div style={{ width: '100%', maxWidth: '400px', backgroundColor: '#FFFFFF', padding: '40px', borderRadius: '24px', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A', textAlign: 'center', marginBottom: '32px' }}>관리자 로그인</h1>
        
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', display: 'flex' }}>
              <User size={20} color="#94A3B8" />
            </div>
            <input 
              type="text" 
              placeholder="아이디" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{ width: '100%', padding: '16px 16px 16px 48px', borderRadius: '16px', border: '1px solid #E2E8F0', fontSize: '15px', outline: 'none', boxSizing: 'border-box' }} 
              required
            />
          </div>
          
          <div style={{ position: 'relative' }}>
            <div style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', display: 'flex' }}>
              <Lock size={20} color="#94A3B8" />
            </div>
            <input 
              type="password" 
              placeholder="비밀번호" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ width: '100%', padding: '16px 16px 16px 48px', borderRadius: '16px', border: '1px solid #E2E8F0', fontSize: '15px', outline: 'none', boxSizing: 'border-box' }} 
              required
            />
          </div>
          
          <button 
            type="submit" 
            disabled={isLoading}
            style={{ 
              marginTop: '12px',
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              gap: '8px', 
              padding: '16px', 
              backgroundColor: '#2563EB', 
              color: '#FFFFFF', 
              border: 'none', 
              borderRadius: '16px', 
              fontWeight: 700, 
              fontSize: '16px', 
              cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.7 : 1,
              transition: 'background-color 0.2s'
            }}
          >
            <LogIn size={20} />
            {isLoading ? "로그인 중..." : "로그인"}
          </button>
        </form>
      </div>
    </div>
  );
}
