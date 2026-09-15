'use client';

import React, { useState, useEffect } from 'react';
import { Save, Layout, CheckCircle } from 'lucide-react';
import { queryTable, insertRows, deleteRows } from '@root/egdesk-helpers';

export default function HomepageAdminPage() {
  const [status, setStatus] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [settings, setSettings] = useState({
    home_title1: 'EGDesk AI Server',
    home_title2: '근태관리 시스템 및 CCTV 관제 시스템',
    home_desc: '최첨단 안면 인식 기술을 통한 근태 관리와 실시간 이상 행위 감지 CCTV 관제 서비스를 통합 제공하는 EGDesk AI 서버 포털입니다.',
    home_card1_title: 'CCTV 관제 시스템 (CCTV AI)',
    home_card1_desc: '실시간 영상 스트림 분석, 침입 및 이상 행동 탐지, 이벤트 로그 기록 및 비디오 재생 보관함 관리.',
    home_card2_title: 'AI 근태관리 시스템',
    home_card2_desc: '고성능 안면 인식 알고리즘을 통한 회원 자동 등퇴근 체크, 등퇴근 시 안심 SMS 알림 전송 기능 제공.'
  });

  useEffect(() => {
    fetchSystemSettings();
  }, []);

  const fetchSystemSettings = async () => {
    try {
      const res = await queryTable('tkd_system_settings');
      const rows = res.rows || [];
      
      const newSettings = { ...settings };
      let changed = false;

      for (const row of rows) {
        if (row.key in newSettings) {
          (newSettings as any)[row.key] = row.value;
          changed = true;
        }
      }

      if (changed) {
        setSettings(newSettings);
      }
    } catch (err) {
      console.warn('설정 로드 실패 (초기 상태일 수 있음):', err);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setStatus('저장 중...');

    try {
      // 기존 설정 항목 삭제 (중복 생성 방지)
      const keys = Object.keys(settings);
      for (const key of keys) {
        await deleteRows('tkd_system_settings', { filters: { key } });
      }
      
      const rowsToInsert = keys.map(key => ({ key, value: (settings as any)[key] }));
      await insertRows('tkd_system_settings', rowsToInsert);
      
      setStatus('✅ 홈페이지 설정이 성공적으로 저장되었습니다!');
      alert('설정이 저장되었습니다. 홈페이지에 즉시 반영됩니다.');
    } catch (err: any) {
      console.error('설정 저장 실패:', err);
      setStatus(`❌ 저장 실패: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSettings(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '40px', fontWeight: 900, color: '#0F172A', margin: 0, letterSpacing: '-0.05em' }}>홈페이지 관리</h2>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            backgroundColor: '#F59E0B', color: 'white', border: 'none',
            padding: '12px 24px', borderRadius: '16px', fontWeight: 900, fontSize: '15px',
            cursor: isSaving ? 'not-allowed' : 'pointer', opacity: isSaving ? 0.7 : 1,
            boxShadow: '0 8px 16px -4px rgba(245,158,11,0.4)'
          }}
        >
          {isSaving ? '저장 중...' : <><Save size={20} /> 변경사항 저장</>}
        </button>
      </header>

      {status && (
        <div style={{ padding: '16px', backgroundColor: status.includes('실패') ? '#FEF2F2' : '#F0FDF4', color: status.includes('실패') ? '#EF4444' : '#16A34A', borderRadius: '12px', fontWeight: 'bold' }}>
          {status}
        </div>
      )}

      <main className="max-w-4xl flex flex-col gap-8 relative z-10">
        
        {/* 메인 텍스트 설정 */}
        <div className="bg-white/80 backdrop-blur-xl p-8 md:p-12 rounded-[48px] border border-white shadow-[0_20px_40px_-12px_rgba(0,0,0,0.05)]">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-slate-100 text-slate-800 rounded-2xl flex items-center justify-center shadow-inner">
              <Layout size={24} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">메인 환영 텍스트</h2>
          </div>

          <div className="space-y-6">
            <div>
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">타이틀 첫번째 줄</label>
              <input
                type="text"
                name="home_title1"
                value={settings.home_title1}
                onChange={handleChange}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-[20px] px-6 py-4 font-bold text-slate-800 focus:border-amber-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">타이틀 두번째 줄 (강조색)</label>
              <input
                type="text"
                name="home_title2"
                value={settings.home_title2}
                onChange={handleChange}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-[20px] px-6 py-4 font-bold text-slate-800 focus:border-amber-500 outline-none transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2 ml-1">상세 설명</label>
              <textarea
                name="home_desc"
                value={settings.home_desc}
                onChange={handleChange}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-[24px] p-6 font-bold text-slate-700 h-32 focus:border-amber-500 outline-none transition-all resize-none"
              />
            </div>
          </div>
        </div>

        {/* 카드 설정 */}
        <div className="bg-white/80 backdrop-blur-xl p-8 md:p-12 rounded-[48px] border border-white shadow-[0_20px_40px_-12px_rgba(0,0,0,0.05)]">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-slate-100 text-slate-800 rounded-2xl flex items-center justify-center shadow-inner">
              <CheckCircle size={24} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">메인 카드 메뉴 설정</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* 첫번째 카드 */}
            <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-100 space-y-4">
              <h3 className="font-black text-lg text-slate-800 mb-4">카드 1 (CCTV 관제)</h3>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">카드 제목</label>
                <input
                  type="text"
                  name="home_card1_title"
                  value={settings.home_card1_title}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-800 focus:border-amber-500 outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">카드 설명</label>
                <textarea
                  name="home_card1_desc"
                  value={settings.home_card1_desc}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 font-medium text-slate-600 h-24 focus:border-amber-500 outline-none resize-none text-sm"
                />
              </div>
            </div>

            {/* 두번째 카드 */}
            <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-100 space-y-4">
              <h3 className="font-black text-lg text-slate-800 mb-4">카드 2 (근태 관리)</h3>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">카드 제목</label>
                <input
                  type="text"
                  name="home_card2_title"
                  value={settings.home_card2_title}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 font-bold text-slate-800 focus:border-amber-500 outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">카드 설명</label>
                <textarea
                  name="home_card2_desc"
                  value={settings.home_card2_desc}
                  onChange={handleChange}
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 font-medium text-slate-600 h-24 focus:border-amber-500 outline-none resize-none text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
