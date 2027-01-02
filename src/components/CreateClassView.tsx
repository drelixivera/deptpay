import React, { useState, useEffect } from 'react';
import { ArrowLeft, Building2, PlusCircle, RotateCcw } from 'lucide-react';
import { getDepartments } from '../lib/api';
import { supabase } from '../lib/supabase';

interface CreateClassViewProps {
  onBack: () => void;
  onCreated: () => void;
}

export const CreateClassView: React.FC<CreateClassViewProps> = ({ onBack, onCreated }) => {
  const [departments, setDepartments] = useState<{ id: string; code: string; name: string }[]>([]);
  const [deptLoading, setDeptLoading] = useState(true);
  const [deptError, setDeptError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<number>(300);
  const [sessionInput, setSessionInput] = useState('2026/2027');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getDepartments()
      .then((depts) => {
        if (!cancelled) {
          setDepartments(depts);
          if (depts.length > 0) {
            setSelectedDepartmentId((prev) => prev || depts[0].id);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDeptError(err instanceof Error ? err.message : 'Failed to load departments.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setDeptLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setCreateError(null);
    setIsSubmitting(true);
    try {
      const { error: rpcError } = await supabase.rpc('create_class', {
        p_department_id: selectedDepartmentId,
        p_level: Number(selectedLevel),
        p_session: sessionInput,
      });
      if (rpcError) throw rpcError;
      onCreated();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create class.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-12">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl max-w-md w-full space-y-6">
        <div className="flex items-center justify-between">
          <button onClick={onBack} className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h2 className="text-lg font-bold text-slate-900">Create a Class</h2>
          <div className="w-8" />
        </div>
        {deptLoading ? (
          <div className="py-12 flex justify-center"><div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" /></div>
        ) : deptError || departments.length === 0 ? (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-center space-y-3">
            <p className="text-xs text-rose-700 font-medium">{deptError || 'No departments found.'}</p>
            <button
              onClick={() => {
                setDeptLoading(true);
                setDeptError(null);
                setReloadKey((k) => k + 1);
              }}
              className="py-2 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        ) : (
          <form onSubmit={handleCreate} className="space-y-4">
            {createError && <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-700">{createError}</div>}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Department</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400"><Building2 className="w-4 h-4" /></div>
                <select value={selectedDepartmentId} onChange={(e) => setSelectedDepartmentId(e.target.value)} required className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800">
                  {departments.map((d) => (<option key={d.id} value={d.id}>{d.name} ({d.code.toUpperCase()})</option>))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Level</label>
              <select value={selectedLevel} onChange={(e) => setSelectedLevel(Number(e.target.value))} required className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800">
                {[100, 200, 300, 400, 500, 600].map((lvl) => (<option key={lvl} value={lvl}>{lvl} Level</option>))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Session</label>
              <input type="text" value={sessionInput} onChange={(e) => setSessionInput(e.target.value)} placeholder="2026/2027" required pattern="^[0-9]{4}/[0-9]{4}$" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800" />
            </div>
            <button type="submit" disabled={isSubmitting} className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">
              {isSubmitting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><PlusCircle className="w-4 h-4" /> Submit for Approval</>}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
