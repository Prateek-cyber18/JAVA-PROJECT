import React, { useState, useEffect } from "react";
export default function SearchBar({ positions = [], onSearch, initialFilters = {} }) {
  const [q, setQ] = useState(initialFilters.q || "");
  const [position, setPosition] = useState(initialFilters.position || "");
  const [minSalary, setMinSalary] = useState(initialFilters.minSalary ?? "");
  const [maxSalary, setMaxSalary] = useState(initialFilters.maxSalary ?? "");

  useEffect(() => {
    setQ(initialFilters.q || "");
    setPosition(initialFilters.position || "");
    setMinSalary(initialFilters.minSalary ?? "");
    setMaxSalary(initialFilters.maxSalary ?? "");
  }, [initialFilters]);

  function apply(e) {
    if (e) e.preventDefault();
    onSearch({
      q: q.trim(),
      position: position || "",
      minSalary: minSalary === "" ? null : Number(minSalary),
      maxSalary: maxSalary === "" ? null : Number(maxSalary)
    });
  }

  function clearAll(){
    setQ(""); setPosition(""); setMinSalary(""); setMaxSalary("");
    onSearch({ q: "", position: "", minSalary: null, maxSalary: null });
  }

  return (
    <form onSubmit={apply} className="flex flex-col md:flex-row gap-3 md:items-end">
      <div className="flex-1">
        <label className="text-sm block mb-1">Search</label>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, email or position" className="w-full p-2 border rounded" />
      </div>
      <div style={{minWidth: 160}}>
        <label className="text-sm block mb-1">Position</label>
        <select value={position} onChange={e => setPosition(e.target.value)} className="w-full p-2 border rounded">
          <option value="">All positions</option>
          {positions.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="flex gap-2">
        <div>
          <label className="text-sm block mb-1">Min Salary</label>
          <input value={minSalary} onChange={e=>setMinSalary(e.target.value)} type="number" className="w-28 p-2 border rounded" />
        </div>
        <div>
          <label className="text-sm block mb-1">Max Salary</label>
          <input value={maxSalary} onChange={e=>setMaxSalary(e.target.value)} type="number" className="w-28 p-2 border rounded" />
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded">Apply</button>
        <button type="button" onClick={clearAll} className="px-4 py-2 border rounded">Clear</button>
      </div>
    </form>
  );
}