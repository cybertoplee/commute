import React, { useState, useMemo } from 'react';
import { BarChart, Activity, Users, Calendar, ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { insertRowsAction, deleteRowsAction } from './actions';

interface PaymentRecord {
  id: number;
  student_id: number | null;
  amount: number;
  payment_date: string;
  depositor_name: string;
  status: 'MATCHED' | 'UNMATCHED';
  student_name?: string;
  parent_name?: string;
  class_name?: string;
  payment_method?: string;
}

interface Student {
  id: number;
  name: string;
  class_id?: number;
  status?: string;
}

interface FeeStatisticsDashboardProps {
  records: PaymentRecord[];
  students: Student[];
  onBack: () => void;
  onSync: () => void;
  onRefresh: () => void;
  syncing: boolean;
}

export default function FeeStatisticsDashboard({ records, students, onBack, onSync, onRefresh, syncing }: FeeStatisticsDashboardProps) {
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL'); // 'ALL' or '01', '02', etc.
  const [viewMode, setViewMode] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');

  // Manual Add Modal State
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualStudentId, setManualStudentId] = useState<number | ''>('');
  const [manualAmount, setManualAmount] = useState<number | ''>('');
  const [manualDate, setManualDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [manualDepositor, setManualDepositor] = useState<string>('');
  const [manualPaymentMethod, setManualPaymentMethod] = useState<string>('계좌이체');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manualStudentId === '' || manualAmount === '' || Number(manualAmount) <= 0 || !manualDate) {
      alert("모든 필수 항목을 올바르게 입력해주세요.");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const student = students.find(s => s.id === Number(manualStudentId));
      const depositor = manualDepositor || (student ? student.name : '수동등록');

      const res = await insertRowsAction('payment_records', [{
        id: Date.now() + Math.floor(Math.random() * 1000),
        student_id: Number(manualStudentId),
        amount: Number(manualAmount),
        payment_date: manualDate,
        depositor_name: depositor,
        payment_method: manualPaymentMethod,
        status: 'MATCHED'
      }]);

      if (res.success) {
        alert("회비 내역이 등록되었습니다.");
        setShowManualModal(false);
        setManualStudentId('');
        setManualAmount('');
        setManualDepositor('');
        setManualPaymentMethod('계좌이체');
        onRefresh();
      } else {
        alert("등록 실패: " + res.error);
      }
    } catch (err) {
      console.error(err);
      alert("등록 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCleanup = async () => {
    if (confirm("미확인 더미 데이터를 모두 삭제하시겠습니까? (김태권부모, 이마샬교육비 등)")) {
      try {
        await deleteRowsAction('payment_records', { status: 'UNMATCHED' });
        alert("더미 데이터가 삭제되었습니다.");
        onRefresh();
      } catch (err) {
        alert("삭제 실패");
      }
    }
  };

  // 1. 년도 목록 추출
  const years = useMemo(() => {
    const ySet = new Set<string>();
    records.forEach(r => {
      if (r.payment_date) ySet.add(r.payment_date.substring(0, 4));
    });
    return Array.from(ySet).sort((a, b) => b.localeCompare(a));
  }, [records]);

  // 2. 필터링된 레코드
  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      if (!r.payment_date) return false;
      const rYear = r.payment_date.substring(0, 4);
      const rMonth = r.payment_date.substring(5, 7);
      if (rYear !== selectedYear) return false;
      if (selectedMonth !== 'ALL' && rMonth !== selectedMonth) return false;

      // 회원 상태별 분리
      let sStatus = 'ACTIVE';
      if (r.student_id) {
        const st = students.find(x => x.id === r.student_id);
        if (st && st.status) {
          sStatus = st.status;
        }
      }

      if (viewMode === 'ACTIVE') {
        // ACTIVE: 재원중이거나 상태가 없거나, 미확인(student_id 없음)인 내역
        if (sStatus === 'ON_HOLD' || sStatus === 'DISCHARGED') return false;
      } else {
        // INACTIVE: 퇴직 또는 휴직인 회원의 내역만
        if (sStatus !== 'ON_HOLD' && sStatus !== 'DISCHARGED') return false;
      }

      return true;
    });
  }, [records, selectedYear, selectedMonth, viewMode, students]);

  // 3. 통계 계산
  const totalAmount = filteredRecords.reduce((sum, r) => sum + r.amount, 0);
  const matchedAmount = filteredRecords.filter(r => r.status === 'MATCHED').reduce((sum, r) => sum + r.amount, 0);
  const unmatchedAmount = totalAmount - matchedAmount;

  // 4. 월별 또는 일자별 통계 (차트용)
  const chartData = useMemo(() => {
    const dataMap: Record<string, number> = {};
    filteredRecords.forEach(r => {
      const key = selectedMonth === 'ALL' 
        ? r.payment_date.substring(5, 7) + '월' // 월별
        : r.payment_date.substring(8, 10) + '일'; // 일자별
      dataMap[key] = (dataMap[key] || 0) + r.amount;
    });
    
    // Sort keys
    const sortedKeys = Object.keys(dataMap).sort();
    return sortedKeys.map(k => ({ label: k, value: dataMap[k] }));
  }, [filteredRecords, selectedMonth]);

  const maxChartValue = Math.max(...chartData.map(d => d.value), 1);

  // 5. 회원별 통계
  const studentStats = useMemo(() => {
    const stats: Record<number, { name: string, className: string, total: number, count: number }> = {};
    
    // 초기화
    students.forEach(s => {
      stats[s.id] = { name: s.name, className: '', total: 0, count: 0 };
    });

    filteredRecords.filter(r => r.status === 'MATCHED' && r.student_id).forEach(r => {
      if (stats[r.student_id!]) {
        stats[r.student_id!].total += r.amount;
        stats[r.student_id!].count += 1;
        stats[r.student_id!].className = r.class_name || '';
      }
    });

    return Object.values(stats)
      .filter(s => s.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [filteredRecords, students]);

  // 6. 결제 수단별 통계
  const paymentMethodStats = useMemo(() => {
    const methods = { '계좌이체': 0, '신용카드': 0, '현금': 0, '기타': 0 };
    filteredRecords.filter(r => r.status === 'MATCHED').forEach(r => {
      const method = r.payment_method || '계좌이체'; // Default fallback
      if (method === '계좌이체' || method === '신용카드' || method === '현금' || method === '기타') {
        methods[method] += r.amount;
      } else {
        methods['기타'] += r.amount;
      }
    });
    return methods;
  }, [filteredRecords]);

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center bg-white/80 backdrop-blur-xl p-6 rounded-[24px] border border-white shadow-sm">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-3 hover:bg-slate-100 rounded-xl transition-colors text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft size={24} />
          </button>
          <div>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">회비 통계 및 관리</h3>
            <p className="text-sm font-bold text-slate-500">매년/매월 상세 납부 현황 및 회원별 실적</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button
            onClick={handleCleanup}
            className="px-4 py-3 bg-rose-100 hover:bg-rose-200 text-rose-600 rounded-xl font-bold transition-all flex items-center gap-2"
          >
            <Trash2 size={18} />
            초기화
          </button>
          
          <button
            onClick={() => setShowManualModal(true)}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-lg shadow-emerald-600/20 active:scale-95 transition-all flex items-center gap-2"
          >
            <Plus size={18} />
            수동 회비 등록
          </button>
          
          <button
            onClick={onSync}
            disabled={syncing}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-600/20 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <Activity size={18} className={syncing ? 'animate-spin' : ''} />
            {syncing ? '동기화 중...' : '데이터 동기화 (Sync)'}
          </button>
        </div>
      </div>

      {/* 탭 전환 영역 */}
      <div className="flex gap-4 border-b border-slate-200">
        <button 
          onClick={() => setViewMode('ACTIVE')}
          className={`pb-4 px-6 font-bold text-lg transition-all border-b-4 ${viewMode === 'ACTIVE' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          일반 회원 정산
        </button>
        <button 
          onClick={() => setViewMode('INACTIVE')}
          className={`pb-4 px-6 font-bold text-lg transition-all border-b-4 ${viewMode === 'INACTIVE' ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          퇴직/휴직 회원 정산
        </button>
      </div>

      {/* 필터 영역 */}
      <div className="flex gap-4">
        <select 
          value={selectedYear} 
          onChange={e => setSelectedYear(e.target.value)}
          className="px-6 py-4 rounded-2xl border-2 border-slate-200 bg-white font-bold text-slate-700 outline-none focus:border-blue-500 transition-colors cursor-pointer"
        >
          {years.map(y => <option key={y} value={y}>{y}년</option>)}
          {years.length === 0 && <option value={new Date().getFullYear().toString()}>{new Date().getFullYear()}년</option>}
        </select>
        
        <select 
          value={selectedMonth} 
          onChange={e => setSelectedMonth(e.target.value)}
          className="px-6 py-4 rounded-2xl border-2 border-slate-200 bg-white font-bold text-slate-700 outline-none focus:border-blue-500 transition-colors cursor-pointer"
        >
          <option value="ALL">전체 월</option>
          {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(m => (
            <option key={m} value={m}>{m}월</option>
          ))}
        </select>
      </div>

      {/* 통계 요약 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[32px] shadow-sm border border-slate-100 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity transform group-hover:scale-110">
            <BarChart size={100} />
          </div>
          <p className="text-sm font-black text-slate-400 uppercase tracking-widest mb-2">총 입금액</p>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-slate-900 tracking-tighter">{totalAmount.toLocaleString()}</span>
            <span className="text-sm font-bold text-slate-400">원</span>
          </div>
        </div>
        
        <div className="bg-emerald-500 text-white p-8 rounded-[32px] shadow-lg shadow-emerald-500/20 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110">
            <Activity size={100} />
          </div>
          <p className="text-sm font-black text-emerald-100 uppercase tracking-widest mb-2">매칭 완료 (수입)</p>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black tracking-tighter">{matchedAmount.toLocaleString()}</span>
            <span className="text-sm font-bold text-emerald-100">원</span>
          </div>
        </div>

        <div className="bg-rose-500 text-white p-8 rounded-[32px] shadow-lg shadow-rose-500/20 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110">
            <Activity size={100} />
          </div>
          <p className="text-sm font-black text-rose-100 uppercase tracking-widest mb-2">미확인 회비</p>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black tracking-tighter">{unmatchedAmount.toLocaleString()}</span>
            <span className="text-sm font-bold text-rose-100">원</span>
          </div>
        </div>
      </div>

      {/* 결제 수단별 통계 요약 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(paymentMethodStats).map(([method, amount]) => (
          <div key={method} className="bg-slate-50 p-6 rounded-[24px] border border-slate-100 flex flex-col gap-1 transition-all hover:shadow-md hover:border-blue-100">
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">{method}</span>
            <span className="text-2xl font-black text-slate-800 tracking-tighter">{amount.toLocaleString()}원</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 그래프 섹션 */}
        <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm flex flex-col h-[500px]">
          <h4 className="text-xl font-black text-slate-900 mb-8 flex items-center gap-2">
            <Calendar className="text-blue-500" />
            {selectedMonth === 'ALL' ? '월별 입금 추이' : '일자별 입금 추이'}
          </h4>
          
          <div className="flex-1 flex items-end gap-2 mt-4 relative pb-8">
            {chartData.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center text-slate-400 font-bold">
                데이터가 없습니다.
              </div>
            ) : (
              chartData.map((d, i) => {
                const heightPct = (d.value / maxChartValue) * 100;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end gap-3 group h-full">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold text-slate-500 whitespace-nowrap absolute top-0 -translate-y-full bg-white px-2 py-1 rounded shadow-md border border-slate-100 z-10 pointer-events-none">
                      {d.value.toLocaleString()}원
                    </div>
                    <div 
                      className="w-full bg-blue-500 rounded-t-lg transition-all duration-500 group-hover:bg-blue-600 relative overflow-hidden"
                      style={{ height: `${Math.max(heightPct, 2)}%` }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
                    </div>
                    <span className="text-xs font-bold text-slate-400 absolute bottom-0">{d.label}</span>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* 회원별 목록 */}
        <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm flex flex-col h-[500px]">
          <h4 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
            <Users className="text-blue-500" />
            회원별 누적 입금 현황
          </h4>
          
          <div className="flex-1 overflow-y-auto pr-4 -mr-4 space-y-4 custom-scrollbar">
            {studentStats.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 font-bold">
                매칭된 회원 기록이 없습니다.
              </div>
            ) : (
              studentStats.map((s, i) => (
                <div key={i} className="flex items-center justify-between p-5 rounded-2xl bg-slate-50 hover:bg-blue-50/50 transition-colors border border-transparent hover:border-blue-100">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-black text-slate-500 shrink-0">
                      {i + 1}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-lg">{s.name}</div>
                      <div className="text-xs font-bold text-slate-400">{s.className || '소속 없음'}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-black text-blue-600 text-lg">{s.total.toLocaleString()}원</div>
                    <div className="text-xs font-bold text-slate-400">{s.count}회 납부</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Manual Registration Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-xl font-black text-slate-900">수동 회비 등록</h3>
              <button 
                onClick={() => setShowManualModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 hover:bg-slate-300 text-slate-500 hover:text-slate-700 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleManualSubmit} className="p-6 flex flex-col gap-5">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">회원 선택 (필수)</label>
                <select 
                  value={manualStudentId}
                  onChange={e => setManualStudentId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none transition-colors"
                  required
                >
                  <option value="">회원을 선택하세요</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">입금액 (필수)</label>
                <input 
                  type="number"
                  value={manualAmount}
                  onChange={e => setManualAmount(e.target.value ? Number(e.target.value) : '')}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none transition-colors"
                  placeholder="예: 150000"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">입금 일자 (필수)</label>
                <input 
                  type="date"
                  value={manualDate}
                  onChange={e => setManualDate(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">결제 수단 (필수)</label>
                <select 
                  value={manualPaymentMethod}
                  onChange={e => setManualPaymentMethod(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none transition-colors"
                  required
                >
                  <option value="계좌이체">계좌이체</option>
                  <option value="신용카드">신용카드</option>
                  <option value="현금">현금</option>
                  <option value="기타">기타</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">입금자명 (선택)</label>
                <input 
                  type="text"
                  value={manualDepositor}
                  onChange={e => setManualDepositor(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none transition-colors"
                  placeholder="미입력시 회원 이름으로 저장"
                />
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="flex-1 px-4 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? '등록 중...' : '내역 저장'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
