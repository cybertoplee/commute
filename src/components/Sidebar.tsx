'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Zap, UserPlus, MonitorPlay, ClipboardList, Users, Coins, Settings, Video, LayoutDashboard, Fingerprint, Power, Lock } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { queryTable } from '@root/egdesk-helpers';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { role, isUnlocked, unlock, logout } = useAuth();
  
  const [showModal, setShowModal] = useState(false);
  const [pendingHref, setPendingHref] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  // 화이트리스트 (2차 인증 없이 바로 접근 가능한 메뉴)
  const whitelist = ['/admin/students/register', '/attendance', '/cctv', '/'];

  const handleMenuClick = (e: React.MouseEvent, href: string) => {
    if (role !== 'ADMIN') {
      e.preventDefault();
      alert("관리자 로그인이 필요합니다.");
      return;
    }

    if (!whitelist.includes(href) && !isUnlocked) {
      e.preventDefault();
      setPendingHref(href);
      setShowModal(true);
      setInputCode('');
      setErrorMsg('');
    }
  };

  const handleVerifyCode = async () => {
    if (!inputCode.trim()) {
      setErrorMsg('보안코드를 입력해주세요.');
      return;
    }

    setIsVerifying(true);
    setErrorMsg('');

    try {
      const res = await queryTable('tkd_system_settings');
      const settings = res.rows || [];
      const secCodeRow = settings.find((s: any) => s.key === 'security_code');
      const realCode = secCodeRow ? secCodeRow.value : '12345678';

      if (inputCode === realCode) {
        unlock();
        setShowModal(false);
        router.push(pendingHref);
      } else {
        setErrorMsg('보안코드가 일치하지 않습니다.');
      }
    } catch (err) {
      console.error('보안코드 확인 실패:', err);
      // DB 에러 시 기본값 시도
      if (inputCode === '12345678') {
        unlock();
        setShowModal(false);
        router.push(pendingHref);
      } else {
        setErrorMsg('인증 중 오류가 발생했습니다. 다시 시도해주세요.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const renderMenuItem = (href: string, Icon: any, label: string, color: string) => {
    const isRestricted = !whitelist.includes(href);
    const requiresAuth = role === 'ADMIN' && isRestricted && !isUnlocked;
    
    return (
      <Link key={href} href={href} style={{ textDecoration: 'none' }} onClick={(e) => handleMenuClick(e, href)}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '16px', 
          padding: '16px', 
          borderRadius: '20px', 
          backgroundColor: '#F8FAFC',
          transition: 'all 0.2s',
          opacity: 1,
          cursor: 'pointer',
          position: 'relative'
        }}>
          <Icon size={20} color={color} />
          <span className="notranslate" translate="no" style={{ fontWeight: 700, fontSize: '14px', color: '#475569', flex: 1 }}>{label}</span>
          {requiresAuth && (
            <Lock size={14} color="#94A3B8" />
          )}
        </div>
      </Link>
    );
  };

  return (
    <>
      <aside style={{ 
        height: '100vh', 
        position: 'sticky', 
        top: 0, 
        padding: '32px 16px',
        borderRight: '1px solid #E2E8F0',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        gap: '40px'
      }}>
        <Link href="/" style={{ textDecoration: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '0 8px' }}>
            <div style={{ 
              width: '42px', 
              height: '42px', 
              background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)', 
              borderRadius: '12px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              boxShadow: '0 8px 16px -4px rgba(15, 23, 42, 0.15)',
              flexShrink: 0
            }}>
              <Zap size={20} color="#FFFFFF" fill="#FFFFFF" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '2px' }}>
                <span style={{ fontSize: '22px', fontWeight: 900, color: '#0F172A', letterSpacing: '-0.04em' }}>EGDESK</span>
              </div>
              <div className="notranslate" translate="no" style={{ 
                fontSize: '10px', 
                fontWeight: 800, 
                color: '#3B82F6', 
                letterSpacing: '0.05em',
                marginTop: '1px',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                <span style={{ width: '4px', height: '4px', backgroundColor: '#3B82F6', borderRadius: '50%' }}></span>
                AI 근태 & CCTV 관제
              </div>
            </div>
          </div>
        </Link>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {renderMenuItem("/admin/dashboard", LayoutDashboard, "총괄 대시보드", "#8B5CF6")}
          {renderMenuItem("/admin/students/register", UserPlus, "신규회원등록", "#2563EB")}
          {renderMenuItem("/attendance", MonitorPlay, "근태모니터링", "#10B981")}
          {renderMenuItem("/admin/attendance", ClipboardList, "근태기록현황", "#6366F1")}
          {renderMenuItem("/admin/students", Users, "전체회원관리", "#0EA5E9")}
          {renderMenuItem("/admin/payments", Coins, "회비관리내역", "#E11D48")}
          
          <div style={{ margin: '16px 0', borderTop: '1px solid #F1F5F9' }}></div>
          
          {renderMenuItem("/cctv", Video, "CCTV AI", "#EF4444")}
          {renderMenuItem("/admin/settings", Settings, "시스템 설정", "#94A3B8")}
          {renderMenuItem("/admin/homepage", Home, "홈페이지 관리", "#F59E0B")}

          {role === 'ADMIN' ? (
            <div 
              onClick={() => {
                logout();
                window.location.href = '/';
              }}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '16px', 
                padding: '16px', 
                borderRadius: '20px', 
                backgroundColor: '#FEF2F2',
                transition: 'all 0.2s',
                cursor: 'pointer',
                marginTop: '8px'
              }}
            >
              <Power size={20} color="#EF4444" />
              <span className="notranslate" translate="no" style={{ fontWeight: 700, fontSize: '14px', color: '#EF4444' }}>로그아웃</span>
            </div>
          ) : (
            <Link href="/login" style={{ textDecoration: 'none' }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '16px', 
                padding: '16px', 
                borderRadius: '20px', 
                backgroundColor: '#EFF6FF',
                transition: 'all 0.2s',
                cursor: 'pointer',
                marginTop: '8px'
              }}>
                <Fingerprint size={20} color="#3B82F6" />
                <span className="notranslate" translate="no" style={{ fontWeight: 700, fontSize: '14px', color: '#3B82F6' }}>로그인</span>
              </div>
            </Link>
          )}
        </nav>

        {role === 'ADMIN' && pathname.startsWith('/admin/settings') && (
          <Link href="/admin/dashboard" style={{ textDecoration: 'none' }}>
            <div style={{
              position: 'fixed',
              top: '24px',
              right: '32px',
              zIndex: 50,
              backgroundColor: '#0F172A',
              color: 'white',
              padding: '8px 16px',
              borderRadius: '999px',
              fontWeight: 800,
              fontSize: '14px',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              transition: 'transform 0.2s',
            }}
            onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
              <span style={{ width: '8px', height: '8px', backgroundColor: '#10B981', borderRadius: '50%' }}></span>
              설정 메뉴
            </div>
          </Link>
        )}
      </aside>

      {/* Security Code Modal */}
      {showModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '24px',
            padding: '40px',
            width: '100%',
            maxWidth: '400px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                width: '64px', height: '64px', 
                backgroundColor: '#F1F5F9', 
                borderRadius: '50%', 
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px'
              }}>
                <Lock size={32} color="#475569" />
              </div>
              <h3 style={{ fontSize: '24px', fontWeight: 900, color: '#0F172A', margin: '0 0 8px 0', letterSpacing: '-0.02em' }}>보안 인증</h3>
              <p style={{ fontSize: '14px', color: '#64748B', margin: 0 }}>민감한 정보에 접근하기 위해<br/>보안코드를 입력해주세요.</p>
            </div>

            <div>
              <input
                type="password"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleVerifyCode();
                }}
                placeholder="보안코드 6~8자리"
                style={{
                  width: '100%',
                  padding: '16px',
                  borderRadius: '16px',
                  border: '2px solid #E2E8F0',
                  fontSize: '18px',
                  fontWeight: 800,
                  textAlign: 'center',
                  letterSpacing: '0.2em',
                  outline: 'none',
                  transition: 'all 0.2s',
                  boxSizing: 'border-box'
                }}
                autoFocus
              />
              {errorMsg && (
                <p style={{ color: '#EF4444', fontSize: '13px', fontWeight: 700, margin: '8px 0 0 0', textAlign: 'center' }}>
                  {errorMsg}
                </p>
              )}
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowModal(false)}
                style={{
                  flex: 1,
                  padding: '16px',
                  borderRadius: '16px',
                  backgroundColor: '#F1F5F9',
                  color: '#475569',
                  border: 'none',
                  fontSize: '15px',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                취소
              </button>
              <button
                onClick={handleVerifyCode}
                disabled={isVerifying}
                style={{
                  flex: 1,
                  padding: '16px',
                  borderRadius: '16px',
                  backgroundColor: '#0F172A',
                  color: 'white',
                  border: 'none',
                  fontSize: '15px',
                  fontWeight: 800,
                  cursor: isVerifying ? 'not-allowed' : 'pointer',
                  opacity: isVerifying ? 0.7 : 1
                }}
              >
                {isVerifying ? '확인 중...' : '확인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
