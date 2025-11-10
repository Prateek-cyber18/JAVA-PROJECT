import React, {useState, useEffect} from 'react';
export default function LeaveForm({initial={}, onCancel, onSave, employees=[]}) {
  const [form, setForm] = useState({ employeeId: initial.employeeId || '', type: initial.type || 'Sick', from: initial.from || '', to: initial.to || '', reason: initial.reason || '' });
  useEffect(()=> setForm({ employeeId: initial.employeeId || '', type: initial.type || 'Sick', from: initial.from || '', to: initial.to || '', reason: initial.reason || '' }), [initial]);
  const [errors, setErrors] = useState({});
  function validate() { const e = {}; if (!form.employeeId) e.employeeId = "Select employee"; if (!form.from) e.from = "From date required"; if (!form.to) e.to = "To date required"; setErrors(e); return Object.keys(e).length===0; }
  function change(k,v){ setForm(s=>({...s,[k]: v})); }
  return (
    <form onSubmit={e=>{ e.preventDefault(); if(!validate()) return; onSave({...form, id: initial.id || undefined, status: initial.status || 'Pending'}); }}>
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="text-sm">Employee</label>
          <select value={form.employeeId} onChange={e=>change('employeeId', e.target.value)} className="w-full p-2 border rounded">
            <option value="">-- select --</option>
            {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name} ({emp.email})</option>)}
          </select>
          {errors.employeeId && <div className="text-red-600 text-sm mt-1">{errors.employeeId}</div>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="text-sm">From</label><input type="date" value={form.from} onChange={e=>change('from', e.target.value)} className="w-full p-2 border rounded" />{errors.from && <div className="text-red-600 text-sm mt-1">{errors.from}</div>}</div>
          <div><label className="text-sm">To</label><input type="date" value={form.to} onChange={e=>change('to', e.target.value)} className="w-full p-2 border rounded" />{errors.to && <div className="text-red-600 text-sm mt-1">{errors.to}</div>}</div>
        </div>
        <div><label className="text-sm">Type</label><select value={form.type} onChange={e=>change('type', e.target.value)} className="w-full p-2 border rounded"><option>Sick</option><option>Casual</option><option>Earned</option><option>Other</option></select></div>
        <div><label className="text-sm">Reason (optional)</label><textarea value={form.reason} onChange={e=>change('reason', e.target.value)} className="w-full p-2 border rounded" rows="3" /></div>
      </div>
      <div className="flex justify-end gap-3 mt-4"><button type="button" onClick={onCancel} className="px-4 py-2 rounded border">Cancel</button><button type="submit" className="px-4 py-2 rounded bg-indigo-600 text-white">Save</button></div>
    </form>
  );
}