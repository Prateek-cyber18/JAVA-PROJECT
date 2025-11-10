import React, {useState, useEffect} from "react";
export default function EmployeeForm({initial={}, onCancel, onSave}) {
  const [form, setForm] = useState({ name: "", email: "", position: "", salary: "" });
  useEffect(()=> setForm({ name: initial.name || "", email: initial.email || "", position: initial.position || "", salary: initial.salary ?? "" }), [initial]);
  const [errors, setErrors] = useState({});
  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Invalid email";
    if (!form.position.trim()) e.position = "Position required";
    if (form.salary === "" || form.salary === null) e.salary = "Salary required";
    else if (isNaN(+form.salary)) e.salary = "Salary must be a number";
    setErrors(e);
    return Object.keys(e).length===0;
  }
  function change(k,v){ setForm(s=>({...s,[k]: v})); }
  return (
    <form onSubmit={e=>{ e.preventDefault(); if(!validate()) return; onSave({...form, salary: +form.salary}); }}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div><label className="text-sm">Name</label><input value={form.name} onChange={e=>change("name", e.target.value)} className="w-full mt-1 p-2 border rounded" />{errors.name && <div className="text-red-600 text-sm mt-1">{errors.name}</div>}</div>
        <div><label className="text-sm">Email</label><input value={form.email} onChange={e=>change("email", e.target.value)} className="w-full mt-1 p-2 border rounded" />{errors.email && <div className="text-red-600 text-sm mt-1">{errors.email}</div>}</div>
        <div><label className="text-sm">Position</label><input value={form.position} onChange={e=>change("position", e.target.value)} className="w-full mt-1 p-2 border rounded" />{errors.position && <div className="text-red-600 text-sm mt-1">{errors.position}</div>}</div>
        <div><label className="text-sm">Salary</label><input value={form.salary} onChange={e=>change("salary", e.target.value)} className="w-full mt-1 p-2 border rounded" />{errors.salary && <div className="text-red-600 text-sm mt-1">{errors.salary}</div>}</div>
      </div>
      <div className="flex justify-end gap-3 mt-4"><button type="button" onClick={onCancel} className="px-4 py-2 rounded border">Cancel</button><button type="submit" className="px-4 py-2 rounded bg-indigo-600 text-white">Save</button></div>
    </form>
  );
}