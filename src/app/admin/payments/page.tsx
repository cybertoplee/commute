'use client';

import React, { useState, useEffect } from 'react';
import { 
  Coins, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Search, 
  UserPlus, 
  Trash2,
  Calendar,
  CreditCard,
  ArrowRight,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { 
  getBankTransactionsAction, 
  queryTableAction, 
  updateRowsAction, 
  deleteRowsAction 
} from './actions';
import { matchChosung } from '@/utils/koreanUtils';
import FeeStatisticsDashboard from './FeeStatisticsDashboard';

interface PaymentRecord {
  id: number;
  student_id: number | null;
  amount: number;
  payment_date: string;
  depositor_name: string;
  status: 'MATCHED' | 'UNMATCHED';
  student_name?: string;
  parent_name?: string;
  parent_phone?: string;
  class_name?: string;
}

interface Student {
  id: number;
  name: string;
  class_id?: number;
}

export default function PaymentManagementPage() {
  const [records, setRecords] = useState<PaymentRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'MATCHED' | 'UNMATCHED'>('ALL');
  const [showMatchModal, setShowMatchModal] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeView, setActiveView] = useState<'RECORDS' | 'BANK'>('RECORDS');
  const [bankTransactions, setBankTransactions] = useState<any[]>([]);
  const [classMap, setClassMap] = useState<Record<number, string>>({});
  const [showStatsView, setShowStatsView] = useState(false);

  useEffect(() => {
    fetchData();
    if (activeView === 'BANK') {
      fetchBankData();
    }
  }, [activeView]);

  const fetchBankData = async () => {
    setLoading(true);
    try {
      const res = await getBankTransactionsAction();
      if (res.success) {
        setBankTransactions(res.rows || []);
      } else {
        console.error('은행 거래 내역 로드 실패:', res.error);
        alert('은행 데이터를 가져오는 데 실패했습니다: ' + res.error);
      }
    } catch (err) {
      console.error('은행 거래 내역 로드 실패:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const classesRes = await queryTableAction('student_classes');
      const cmap: Record<number, string> = {};
      if (classesRes.success) {
        classesRes.rows?.forEach((cls: any) => { cmap[cls.id] = cls.name; });
        setClassMap(cmap);
      }

      const studentsRes = await queryTableAction('students');
      if (!studentsRes.success) throw new Error(studentsRes.error);
      
      const studentsList = studentsRes.rows || [];
      setStudents(studentsList);
      const studentMap = new Map(studentsList.map((s: any) => [s.id, s]));

      const paymentsRes = await queryTableAction('payment_records', {
        orderBy: 'payment_date',
        orderDirection: 'DESC'
      });
      if (!paymentsRes.success) throw new Error(paymentsRes.error);

      const payments = (paymentsRes.rows || []).map((p: any) => {
        const student = studentMap.get(p.student_id);
        return {
          ...p,
          student_name: student?.name || null,
          parent_name: student?.parent_name || '',
          parent_phone: student?.parent_phone || '',
          class_name: student ? (cmap[student.class_id] || '') : ''
        };
      });
      setRecords(payments);
    } catch (err: any) {
      console.error('데이터 로드 실패:', err);
      alert('데이터를 불러오는 중 오류가 발생했습니다: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/payments/sync');
      const data = await res.json();
      if (data.success) {
        alert(`${data.processedCount}건의 내역을 동기화했습니다.`);
        fetchData();
      } else {
        alert('동기화 중 오류가 발생했습니다: ' + data.error);
      }
    } catch (err) {
      console.error('동기화 실패:', err);
      alert('동기화 서버에 연결할 수 없습니다.');
    } finally {
      setSyncing(false);
    }
  };

  const toggleStatsView = () => {
    setShowStatsView(!showStatsView);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('이 회비 내역을 삭제하시겠습니까?')) return;
    try {
      const res = await deleteRowsAction('payment_records', { ids: [id] });
      if (res.success) {
        setRecords(prev => prev.filter(r => r.id !== id));
      } else {
        alert('삭제 실패: ' + res.error);
      }
    } catch (err) {
      console.error('삭제 실패:', err);
    }
  };

  const handleManualMatch = async (recordId: number, studentId: number) => {
    try {
      const res = await updateRowsAction('payment_records', {
        student_id: studentId,
        status: 'MATCHED'
      }, { ids: [recordId] });
      
      if (res.success) {
        setShowMatchModal(null);
        fetchData();
        alert('성공적으로 매칭되었습니다.');
      } else {
        alert('매칭 실패: ' + res.error);
      }
    } catch (err) {
      console.error('매칭 실패:', err);
    }
  };

  const filteredRecords = records.filter(r => {
    const matchesFilter = filter === 'ALL' || r.status === filter;
    const matchesSearch = 
      matchChosung(r.depositor_name || '', searchTerm) || 
      matchChosung(r.student_name || '', searchTerm) ||
      matchChosung(r.parent_name || '', searchTerm) ||
      (r.parent_phone && r.parent_phone.includes(searchTerm)) ||
      matchChosung(r.class_name || '', searchTerm);
    return matchesFilter && matchesSearch;
  });

  // Calculate Statistics
  const matchedCount = records.filter(r => r.status === 'MATCHED').length;
  const unmatchedCount = records.filter(r => r.status === 'UNMATCHED').length;
  const totalMatchedAmount = records.filter(r => r.status === 'MATCHED').reduce((sum, r) => sum + r.amount, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '40px', fontWeight: 900, color: '#0F172A', margin: 0, letterSpacing: '-0.05em' }}>회비 관리 내역</h2>
          <p style={{ fontSize: '14px', color: '#64748B', marginTop: '8px', fontWeight: 600 }}>자동화된 회비 입금 및 매칭 내역을 한눈에 관리하세요.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }} className="group mr-2">
            <Search 
              size={16} 
              style={{ 
                position: 'absolute', 
                left: '16px', 
                top: '50%', 
                transform: 'translateY(-50%)', 
                pointerEvents: 'none',
                color: '#94A3B8'
              }} 
            />
            <input 
              type="text" 
              placeholder="입금자명 또는 소속/부서 검색..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ 
                padding: '14px 24px 14px 48px', 
                backgroundColor: '#FFFFFF', 
                color: '#475569', 
                borderRadius: '16px', 
                border: '2px solid #E2E8F0', 
                fontWeight: 800, 
                fontSize: '14px', 
                width: '320px',
                outline: 'none',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.02)',
                transition: 'all 0.2s'
              }}
              className="focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <button 
            onClick={toggleStatsView}
            style={{ 
              padding: '14px 24px', 
              backgroundColor: '#0F172A', 
              color: '#FFFFFF', 
              borderRadius: '16px', 
              border: 'none', 
              fontWeight: 800, 
              fontSize: '14px', 
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 10px 15px -3px rgba(15, 23, 42, 0.2)',
              transition: 'all 0.2s'
            }}
            className="hover:scale-105 active:scale-95"
          >
            <TrendingUp size={18} />
            회비 통계 및 관리
          </button>
        </div>
      </header>

      {showStatsView ? (
        <FeeStatisticsDashboard 
          records={records} 
          students={students} 
          onBack={() => setShowStatsView(false)} 
          onSync={handleSync}
          onRefresh={fetchData}
          syncing={syncing}
        />
      ) : (
        <>
          {/* Dashboard Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
        <div className="bg-white/80 backdrop-blur-xl p-8 rounded-[32px] border border-white shadow-[0_20px_40px_-12px_rgba(0,0,0,0.05)] flex items-center justify-between group hover:-translate-y-1 transition-all duration-300">
          <div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">매칭 완료 회비</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-slate-900 tracking-tighter">{matchedCount.toLocaleString()}</span>
              <span className="text-sm font-bold text-slate-400">건</span>
            </div>
          </div>
          <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center shadow-inner">
            <CheckCircle2 size={32} strokeWidth={2.5} />
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl p-8 rounded-[32px] border border-white shadow-[0_20px_40px_-12px_rgba(0,0,0,0.05)] flex items-center justify-between group hover:-translate-y-1 transition-all duration-300">
          <div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">미확인 회비 (수동 매칭 필요)</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-rose-600 tracking-tighter">{unmatchedCount.toLocaleString()}</span>
              <span className="text-sm font-bold text-rose-400">건</span>
            </div>
          </div>
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center shadow-inner">
            <AlertCircle size={32} strokeWidth={2.5} />
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-500 to-blue-600 p-8 rounded-[32px] border border-indigo-400 shadow-[0_20px_40px_-12px_rgba(37,99,235,0.3)] flex items-center justify-between text-white group hover:-translate-y-1 transition-all duration-300">
          <div>
            <p className="text-xs font-black text-indigo-200 uppercase tracking-widest mb-2">총 회비 입금액</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black tracking-tighter">{totalMatchedAmount.toLocaleString()}</span>
              <span className="text-sm font-bold text-indigo-200">원</span>
            </div>
          </div>
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <Wallet size={32} strokeWidth={2.5} />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4">
        <button 
          onClick={() => setActiveView('RECORDS')}
          className={`px-8 py-4 rounded-[20px] font-black text-sm transition-all duration-300 flex items-center gap-2 ${
            activeView === 'RECORDS' 
            ? 'bg-blue-600 text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)]' 
            : 'bg-white text-slate-500 border-2 border-slate-100 hover:border-blue-200'
          }`}
        >
          <Coins size={18} />
          회비 내역 명부
        </button>
        <button 
          onClick={() => setActiveView('BANK')}
          className={`px-8 py-4 rounded-[20px] font-black text-sm transition-all duration-300 flex items-center gap-2 ${
            activeView === 'BANK' 
            ? 'bg-blue-600 text-white shadow-[0_10px_20px_-10px_rgba(37,99,235,0.5)]' 
            : 'bg-white text-slate-500 border-2 border-slate-100 hover:border-blue-200'
          }`}
        >
          <TrendingUp size={18} />
          원본 은행 거래 내역
        </button>
      </div>

      {/* Table Area (Redesigned as cards in a list) */}
      <div className="bg-white/60 backdrop-blur-2xl rounded-[40px] border border-white overflow-hidden shadow-[0_20px_40px_-12px_rgba(0,0,0,0.05)] p-6">
        {activeView === 'RECORDS' ? (
          <div className="space-y-4">
            {/* Table Header pseudo-row */}
            <div className="grid grid-cols-12 gap-4 px-6 pb-4 border-b border-slate-200/60 text-[11px] font-black text-slate-400 uppercase tracking-widest">
              <div className="col-span-2">일자</div>
              <div className="col-span-3">입금자명</div>
              <div className="col-span-3">매칭된 회원</div>
              <div className="col-span-2 text-right">금액</div>
              <div className="col-span-1 text-center">상태</div>
              <div className="col-span-1 text-center">관리</div>
            </div>

            {loading ? (
              <div className="p-24 text-center">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-4 border-slate-100 border-t-blue-500 rounded-full animate-spin"></div>
                  <p className="text-slate-400 font-black text-xs tracking-widest">데이터를 불러오는 중입니다...</p>
                </div>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="p-24 text-center text-slate-300 font-bold italic bg-white rounded-3xl border border-dashed border-slate-200">
                표시할 내역이 없습니다.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRecords.map((record) => (
                  <div key={record.id} className="grid grid-cols-12 gap-4 items-center px-6 py-5 bg-white rounded-[24px] border border-slate-100 hover:border-blue-100 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-300 group">
                    <div className="col-span-2 flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-50 rounded-[14px] flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
                        <Calendar size={18} />
                      </div>
                      <span className="text-sm font-bold text-slate-700">{new Date(record.payment_date).toLocaleDateString()}</span>
                    </div>
                    <div className="col-span-3 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                        <UserPlus size={14} />
                      </div>
                      <span className="text-base font-black text-slate-900">{record.depositor_name}</span>
                    </div>
                    <div className="col-span-3">
                      {record.student_name ? (
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 font-black">
                            <CheckCircle2 size={16} />
                          </div>
                          <div className="flex flex-col">
                            <span className="font-black text-slate-800">{record.student_name}</span>
                            <span className="text-[10px] font-bold text-slate-400">{record.class_name || '소속 없음'}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-400 text-[11px] font-black">
                          매칭 정보 없음
                        </span>
                      )}
                    </div>
                    <div className="col-span-2 text-right">
                      <span className="text-lg font-black text-slate-900">{record.amount.toLocaleString()}원</span>
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        record.status === 'MATCHED' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100 animate-pulse'
                      }`}>
                        {record.status === 'MATCHED' ? '완료' : '미확인'}
                      </span>
                    </div>
                    <div className="col-span-1 flex justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {record.status === 'UNMATCHED' && (
                        <button 
                          onClick={() => setShowMatchModal(record.id)}
                          className="bg-blue-600 text-white px-4 py-2 rounded-xl font-black text-[11px] hover:bg-blue-700 transition-all shadow-md active:scale-95 whitespace-nowrap"
                        >
                          매칭
                        </button>
                      )}
                      <button 
                        onClick={() => handleDelete(record.id)}
                        className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
             {/* Table Header pseudo-row for BANK */}
             <div className="grid grid-cols-12 gap-4 px-6 pb-4 border-b border-slate-200/60 text-[11px] font-black text-slate-400 uppercase tracking-widest">
              <div className="col-span-3">거래 일시</div>
              <div className="col-span-4">적요/내용</div>
              <div className="col-span-2 text-right">입금액</div>
              <div className="col-span-2 text-right">출금액</div>
              <div className="col-span-1 text-right">잔액</div>
            </div>

            {loading ? (
              <div className="p-24 text-center">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-4 border-slate-100 border-t-blue-500 rounded-full animate-spin"></div>
                  <p className="text-slate-400 font-black text-xs tracking-widest">FETCHING BANK DATA...</p>
                </div>
              </div>
            ) : bankTransactions.filter(t => matchChosung(t.description || '', searchTerm)).length === 0 ? (
              <div className="p-24 text-center text-slate-300 font-bold italic bg-white rounded-3xl border border-dashed border-slate-200">
                은행 거래 내역이 없습니다.
              </div>
            ) : (
              <div className="space-y-3">
                {bankTransactions
                  .filter(t => matchChosung(t.description || '', searchTerm))
                  .map((t, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-4 items-center px-6 py-5 bg-white rounded-[24px] border border-slate-100 hover:border-slate-200 hover:shadow-lg transition-all duration-300">
                    <div className="col-span-3 flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-50 rounded-[14px] flex items-center justify-center text-slate-400">
                        <CreditCard size={18} />
                      </div>
                      <span className="text-sm font-bold text-slate-600">{new Date(t.date).toLocaleString()}</span>
                    </div>
                    <div className="col-span-4">
                      <span className="text-base font-black text-slate-900">{t.description}</span>
                    </div>
                    <div className="col-span-2 text-right">
                      {t.type === 'deposit' ? (
                        <span className="text-lg font-black text-emerald-600">+{t.amount.toLocaleString()}원</span>
                      ) : '-'}
                    </div>
                    <div className="col-span-2 text-right">
                      {t.type === 'withdrawal' ? (
                        <span className="text-lg font-black text-rose-600">-{Math.abs(t.amount).toLocaleString()}원</span>
                      ) : '-'}
                    </div>
                    <div className="col-span-1 text-right">
                      <span className="text-sm font-bold text-slate-400">{t.balance?.toLocaleString() || '-'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MATCH MODAL (Redesigned) */}
      {showMatchModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[9999] flex items-center justify-center p-6">
          <div className="bg-white w-full max-w-2xl rounded-[48px] p-10 shadow-2xl border border-white animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">수동 회원 매칭</h2>
              <button onClick={() => setShowMatchModal(null)} className="w-10 h-10 flex items-center justify-center bg-slate-100 rounded-2xl hover:bg-slate-200 transition-colors">✕</button>
            </div>
            
            <div className="bg-blue-50/50 p-8 rounded-[32px] mb-8 border border-blue-100">
              <p className="text-xs font-black text-blue-500 uppercase tracking-widest mb-3">대상 입금 내역</p>
              <div className="flex items-center gap-6">
                <div className="flex-1 bg-white p-5 rounded-2xl border border-blue-100/50 flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold mb-1">입금자명</span>
                  <span className="text-2xl font-black text-slate-900">{records.find(r => r.id === showMatchModal)?.depositor_name}</span>
                </div>
                <ArrowRight size={24} className="text-blue-300 flex-shrink-0" />
                <div className="flex-1 bg-white p-5 rounded-2xl border border-blue-100/50 flex flex-col items-end">
                  <span className="text-[10px] text-slate-400 font-bold mb-1">입금액</span>
                  <span className="text-2xl font-black text-blue-600">{records.find(r => r.id === showMatchModal)?.amount.toLocaleString()}원</span>
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col overflow-hidden">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2 mb-3">매칭할 회원 선택 (소속/부서 포함)</label>
              <div className="overflow-y-auto pr-2 space-y-2 custom-scrollbar flex-1">
                {students.map(student => (
                  <button
                    key={student.id}
                    onClick={() => handleManualMatch(showMatchModal, student.id)}
                    className="w-full flex items-center justify-between p-5 rounded-[24px] border border-slate-100 hover:border-blue-500 hover:bg-blue-50 hover:shadow-md transition-all text-left group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 text-slate-500 rounded-full flex items-center justify-center group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                        <UserPlus size={18} />
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-black text-slate-700 text-lg group-hover:text-blue-700">{student.name}</span>
                        <span className="text-xs font-bold text-slate-400">{classMap[student.class_id || 0] || '소속 없음'}</span>
                      </div>
                    </div>
                    <div className="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <ArrowRight size={18} className="text-blue-500" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #E2E8F0;
          border-radius: 20px;
          border: 2px solid white;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #CBD5E1;
        }
      `}</style>
    </div>
  );
}
