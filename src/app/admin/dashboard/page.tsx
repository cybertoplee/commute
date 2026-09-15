'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Users, Coins, MonitorPlay, Settings, Home, Trash2, LayoutDashboard, ChevronRight, AlertTriangle } from 'lucide-react';
import { queryTable, deleteRows } from '@root/egdesk-helpers';

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState({
    studentsCount: 0,
    paymentsCount: 0,
    attendanceCount: 0,
    classesCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const [students, payments, attendance, classes] = await Promise.all([
        queryTable('students'),
        queryTable('payment_records'),
        queryTable('attendance_logs'),
        queryTable('student_classes')
      ]);

      setStats({
        studentsCount: students.rows?.length || 0,
        paymentsCount: payments.rows?.length || 0,
        attendanceCount: attendance.rows?.length || 0,
        classesCount: classes.rows?.length || 0,
      });
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDelete = async (table: string, name: string) => {
    const confirmation = prompt(`[경고] ${name} 데이터를 모두 삭제하시겠습니까?\n모든 데이터가 영구적으로 삭제됩니다.\n삭제하시려면 '삭제합니다'를 정확히 입력해주세요.`);
    if (confirmation !== '삭제합니다') {
      alert('일괄 삭제가 취소되었습니다.');
      return;
    }

    try {
      setIsLoading(true);
      const res = await queryTable(table);
      const rows = res.rows || [];
      if (rows.length === 0) {
        alert('삭제할 데이터가 없습니다.');
        setIsLoading(false);
        return;
      }

      const ids = rows.map((r: any) => r.id).filter((id: any) => id != null);
      
      if (ids.length > 0) {
        const chunkSize = 100;
        for (let i = 0; i < ids.length; i += chunkSize) {
          const chunk = ids.slice(i, i + chunkSize);
          await deleteRows(table, { ids: chunk });
        }
      }

      alert(`${name} 데이터 ${ids.length}건이 성공적으로 삭제되었습니다.`);
      fetchStats();
    } catch (err: any) {
      alert(`삭제 중 오류가 발생했습니다: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const StatCard = ({ icon: Icon, title, count, color, bgColor }: any) => (
    <div className="bg-white/80 backdrop-blur-xl p-8 rounded-[32px] border border-white shadow-[0_20px_40px_-12px_rgba(0,0,0,0.05)] relative overflow-hidden group hover:shadow-xl transition-all">
      <div className={`absolute -right-8 -bottom-8 w-32 h-32 rounded-full blur-2xl opacity-20 transition-all group-hover:scale-150 ${bgColor}`}></div>
      <div className="relative z-10">
        <div className="flex items-center gap-4 mb-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${bgColor} ${color} shadow-inner`}>
            <Icon size={24} />
          </div>
          <h3 className="text-sm font-black text-slate-400 tracking-widest">{title}</h3>
        </div>
        <div className="flex items-baseline gap-2">
          {isLoading ? (
            <span className="text-4xl font-black text-slate-300">...</span>
          ) : (
            <span className="text-5xl font-black text-slate-800 tracking-tighter">{count.toLocaleString()}</span>
          )}
          <span className="text-sm font-bold text-slate-400">건</span>
        </div>
      </div>
    </div>
  );

  const ActionLink = ({ href, icon: Icon, title, desc, color }: any) => (
    <Link href={href} className="block decoration-none">
      <div className="bg-slate-50 hover:bg-white p-6 rounded-[24px] border border-slate-100 hover:border-slate-300 shadow-sm hover:shadow-md transition-all group flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-white border border-slate-200 shadow-sm ${color} group-hover:scale-110 transition-transform`}>
            <Icon size={24} />
          </div>
          <div>
            <h4 className="font-black text-slate-800 text-lg group-hover:text-slate-900">{title}</h4>
            <p className="text-sm text-slate-500 font-medium mt-1">{desc}</p>
          </div>
        </div>
        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
          <ChevronRight size={18} strokeWidth={3} />
        </div>
      </div>
    </Link>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-2xl flex items-center justify-center shadow-lg shadow-violet-500/20">
            <LayoutDashboard size={28} color="white" />
          </div>
          <div>
            <h2 style={{ fontSize: '36px', fontWeight: 900, color: '#0F172A', margin: 0, letterSpacing: '-0.05em' }}>총괄 관리 마스터 대시보드</h2>
            <p className="text-sm font-bold text-slate-400 mt-1 uppercase tracking-widest">Super Admin Control Center</p>
          </div>
        </div>
      </header>

      <main className="flex flex-col gap-8 relative z-10">
        
        {/* 요약 통계 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard icon={Users} title="전체 회원" count={stats.studentsCount} color="text-blue-500" bgColor="bg-blue-50" />
          <StatCard icon={Coins} title="전체 회비 내역" count={stats.paymentsCount} color="text-rose-500" bgColor="bg-rose-50" />
          <StatCard icon={MonitorPlay} title="전체 근태 기록" count={stats.attendanceCount} color="text-emerald-500" bgColor="bg-emerald-50" />
          <StatCard icon={Users} title="부서(소속)" count={stats.classesCount} color="text-amber-500" bgColor="bg-amber-50" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* 빠른 이동 링크 */}
          <div className="lg:col-span-2 bg-white/80 backdrop-blur-xl p-8 rounded-[40px] border border-white shadow-[0_20px_40px_-12px_rgba(0,0,0,0.05)]">
            <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              세부 관리 메뉴 이동
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ActionLink href="/admin/students" icon={Users} title="전체회원관리" desc="회원 목록 조회, 수정, 등록" color="text-sky-500" />
              <ActionLink href="/admin/payments" icon={Coins} title="회비관리내역" desc="회비 현황 조회, 청구, 내역 수정" color="text-rose-500" />
              <ActionLink href="/admin/attendance" icon={MonitorPlay} title="근태기록현황" desc="전체 출퇴근 상세 로그 확인" color="text-emerald-500" />
              <ActionLink href="/admin/homepage" icon={Home} title="홈페이지 관리" desc="메인 화면 텍스트 및 레이아웃 수정" color="text-amber-500" />
              <ActionLink href="/admin/settings" icon={Settings} title="시스템 설정" desc="SMS 연동 및 기본 환경설정" color="text-slate-500" />
            </div>
          </div>

          {/* 파괴적 액션 (일괄 삭제) */}
          <div className="bg-rose-50/50 backdrop-blur-xl p-8 rounded-[40px] border border-rose-100 shadow-[0_20px_40px_-12px_rgba(244,63,94,0.05)]">
            <h3 className="text-xl font-black text-rose-900 mb-2 flex items-center gap-2">
              <AlertTriangle className="text-rose-500" size={20} />
              데이터 일괄 삭제 (Danger Zone)
            </h3>
            <p className="text-xs font-bold text-rose-400 mb-6 leading-relaxed">
              아래 기능을 사용하면 데이터베이스에서 기록이 영구적으로 삭제되며 복구할 수 없습니다. 신중하게 사용해주세요.
            </p>

            <div className="flex flex-col gap-3">
              <button 
                onClick={() => handleBulkDelete('students', '전체 회원')}
                className="w-full bg-white hover:bg-rose-500 hover:text-white text-rose-600 border border-rose-200 p-4 rounded-2xl font-black text-sm flex items-center justify-between transition-all group"
              >
                <div className="flex items-center gap-3">
                  <Trash2 size={18} className="group-hover:animate-bounce" />
                  전체 회원 정보 일괄 삭제
                </div>
                <span className="text-[10px] uppercase tracking-widest opacity-60">Students</span>
              </button>

              <button 
                onClick={() => handleBulkDelete('payment_records', '전체 회비내역')}
                className="w-full flex items-center justify-between p-4 bg-white border border-slate-100 rounded-[20px] text-left hover:border-red-500 hover:bg-red-50 group transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-50 text-red-500 rounded-xl flex items-center justify-center group-hover:bg-red-500 group-hover:text-white transition-colors">
                    <Trash2 size={18} />
                  </div>
                  <span className="font-bold text-slate-700 group-hover:text-red-700">전체 회비 내역 일괄 삭제</span>
                </div>
              </button>

              <button 
                onClick={() => handleBulkDelete('attendance_logs', '전체 근태기록')}
                className="w-full bg-white hover:bg-rose-500 hover:text-white text-rose-600 border border-rose-200 p-4 rounded-2xl font-black text-sm flex items-center justify-between transition-all group"
              >
                <div className="flex items-center gap-3">
                  <Trash2 size={18} className="group-hover:animate-bounce" />
                  전체 근태 기록 일괄 삭제
                </div>
                <span className="text-[10px] uppercase tracking-widest opacity-60">Attendance</span>
              </button>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
