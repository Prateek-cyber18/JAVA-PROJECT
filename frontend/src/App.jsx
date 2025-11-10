import React, {useEffect, useState, useMemo} from "react";
import Modal from "./components/Modal";
import EmployeeForm from "./components/EmployeeForm";
import LeaveForm from "./components/LeaveForm";
import Toast from "./components/Toast";
import Papa from "papaparse";
import SearchBar from "./components/SearchBar";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { fetchEmployees, createEmployee, updateEmployee, deleteEmployee, bulkImport, fetchLeaves, createLeave, updateLeave, deleteLeave } from "./api";

function useLocalState(key, initial){
  const [s, setS] = useState(()=> {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : initial; } catch { return initial; }
  });
  useEffect(()=> localStorage.setItem(key, JSON.stringify(s)), [key,s]);
  return [s,setS];
}

export default function App(){
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editingLeave, setEditingLeave] = useState(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useLocalState("ems_page_size", 8);
  const [dark, setDark] = useLocalState("ems_dark", false);
  const [selected, setSelected] = useState(new Set());
  const [tab, setTab] = useLocalState("ems_tab", "employees");
  const [leaves, setLeaves] = useState([]);
  const [sortState, setSortState] = useState([{ key: "name", dir: "asc" }]);
  const [filterPosition, setFilterPosition] = useState("");
  const [filterMinSalary, setFilterMinSalary] = useState(null);
  const [filterMaxSalary, setFilterMaxSalary] = useState(null);

  useEffect(()=> { if (dark) document.documentElement.classList.add("dark"); else document.documentElement.classList.remove("dark"); }, [dark]);

  // load functions
  async function loadEmployees(){ setLoading(true); const [ok, data] = await fetchEmployees(); setLoading(false); if (!ok) return setToast({message: "Failed to load employees", kind:"error"}); setEmployees(Array.isArray(data) ? data : []); }
  async function loadLeaves(){ setLoading(true); const [ok, data] = await fetchLeaves(); setLoading(false); if (!ok) return setToast({message: "Failed to load leaves", kind:"error"}); setLeaves(Array.isArray(data) ? data : []); }

  useEffect(()=> { loadEmployees(); loadLeaves(); }, []);

  // filtering + sorting
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minS = filterMinSalary == null ? Number.NEGATIVE_INFINITY : Number(filterMinSalary);
    const maxS = filterMaxSalary == null ? Number.POSITIVE_INFINITY : Number(filterMaxSalary);
    let arr = employees.filter(e => {
      const textMatch = !q || (e.name?.toLowerCase().includes(q) || e.email?.toLowerCase().includes(q) || e.position?.toLowerCase().includes(q));
      const positionMatch = !filterPosition || (e.position === filterPosition);
      const salary = Number(e.salary ?? 0);
      const salaryMatch = salary >= minS && salary <= maxS;
      return textMatch && positionMatch && salaryMatch;
    });

    if (sortState && sortState.length) {
      arr.sort((a,b) => {
        for (const s of sortState) {
          const ak = (a[s.key] ?? "").toString().toLowerCase();
          const bk = (b[s.key] ?? "").toString().toLowerCase();
          if (ak === bk) continue;
          const cmp = ak < bk ? -1 : 1;
          return s.dir === "asc" ? cmp : -cmp;
        }
        return 0;
      });
    }
    return arr;
  }, [employees, query, filterPosition, filterMinSalary, filterMaxSalary, sortState]);

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  useEffect(()=> { if (page > pages) setPage(pages); }, [pages]);
  const paged = filtered.slice((page-1)*pageSize, page*pageSize);

  // sort handlers (shift-click to multi-sort)
  function toggleSort(colKey, e) {
    const shift = e && e.shiftKey;
    setSortState(prev => {
      let nxt = Array.isArray(prev) ? [...prev] : [];
      const idx = nxt.findIndex(s => s.key === colKey);
      if (!shift) {
        if (idx === 0) { nxt[0].dir = nxt[0].dir === "asc" ? "desc" : "asc"; return nxt; }
        else { return [{ key: colKey, dir: "asc" }]; }
      } else {
        if (idx >= 0) { nxt[idx].dir = nxt[idx].dir === "asc" ? "desc" : "asc"; }
        else { nxt.push({ key: colKey, dir: "asc" }); }
        return nxt;
      }
    });
  }

  function renderSortIndicator(key){
    const idx = sortState.findIndex(s=> s.key===key);
    if (idx === -1) return null;
    const s = sortState[idx];
    return <span className="ml-2 text-xs">{s.dir==="asc" ? "▲" : "▼"}{sortState.length>1 ? ` (${idx+1})` : ""}</span>;
  }

  // CRUD + CSV
  async function handleSave(payload){
    setModalOpen(false); setToast(null); setLoading(true);
    if (editing) {
      const [ok, data] = await updateEmployee(editing.id, payload);
      setLoading(false);
      if (!ok) return setToast({message: data || "Failed to update", kind:"error"});
      setToast({message: "Employee updated"});
      setEmployees(es => es.map(e=> e.id === editing.id ? data : e));
    } else {
      const [ok, data] = await createEmployee(payload);
      setLoading(false);
      if (!ok) return setToast({message: data || "Failed to create", kind:"error"});
      setToast({message: "Employee created"});
      setEmployees(es => [data, ...es]);
    }
    setEditing(null); loadEmployees(); loadLeaves();
  }

  async function handleDelete(id){
    if (!confirm("Delete this employee?")) return;
    setLoading(true);
    const [ok] = await deleteEmployee(id);
    setLoading(false);
    if (!ok) return setToast({message: "Failed to delete", kind:"error"});
    setEmployees(es => es.filter(e=> e.id !== id));
    setToast({message: "Deleted"});
    setSelected(new Set());
    loadLeaves();
  }

function exportCSV() {
  const rows = [
    ["Name", "Email", "Position", "Salary"],
    ...employees.map(e => [e.name, e.email, e.position, e.salary])
  ];

  // Escape quotes and build CSV
  const csv = rows
    .map(r => r.map(c => `"${String(c || "").replace(/"/g, '""')}"`).join(","))
    .join("\n");

  // Create downloadable CSV
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "employees.csv";
  a.click();
  URL.revokeObjectURL(url);
}

  async function handleCSVImport(e) {
    const file = e.target.files?.[0]; if (!file) return;
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: async (result) => {
      const rows = result.data; if (!rows.length) { setToast({message: "CSV is empty", kind:"error"}); return; }
      const validHeaders = ["name", "email", "position", "salary"]; const missing = validHeaders.filter(h => !(h in rows[0])); if (missing.length) { setToast({message: `Missing columns: ${missing.join(", ")}`, kind:"error"}); return; }
      setLoading(true); const batch = rows.map(r=>({ name: r.name?.trim(), email: r.email?.trim(), position: r.position?.trim(), salary: parseFloat(r.salary) }));
      const [ok, data] = await bulkImport(batch);
      setLoading(false);
      if (!ok) return setToast({message: data || "Bulk import failed", kind:"error"});
      setToast({message: `Imported ${Array.isArray(data)?data.length:0}/${rows.length} employees`});
      loadEmployees();
    }, error: (err) => { console.error("CSV parse error", err); setToast({message: "CSV parsing failed", kind:"error"}); } });
  }

  // Leaves
  async function handleSaveLeave(payload){
    setLeaveModalOpen(false); setToast(null); setLoading(true);
    if (editingLeave) { const [ok, data] = await updateLeave(editingLeave.id, payload); setLoading(false); if (!ok) return setToast({message: data || "Failed to update leave", kind:"error"}); setToast({message: "Leave updated"}); }
    else { const [ok, data] = await createLeave(payload); setLoading(false); if (!ok) return setToast({message: data || "Failed to create leave", kind:"error"}); setToast({message: "Leave requested"}); }
    setEditingLeave(null); loadLeaves();
  }

  async function handleApproveLeave(id, approve=true){
    if (!confirm(approve ? "Approve this leave?" : "Reject this leave?")) return;
    setLoading(true);
    const [ok] = await updateLeave(id, { status: approve ? "Approved" : "Rejected" });
    setLoading(false);
    if (!ok) return setToast({message: "Failed to update leave", kind:"error"});
    setToast({message: approve ? "Leave approved" : "Leave rejected"});
    loadLeaves();
  }

  async function handleDeleteLeave(id){
    if (!confirm("Delete this leave?")) return;
    setLoading(true);
    const [ok] = await deleteLeave(id);
    setLoading(false);
    if (!ok) return setToast({message: "Failed to delete leave", kind:"error"});
    setToast({message: "Leave deleted"}); loadLeaves();
  }

  // Dashboard data (counts + chart data)
  const dashboard = useMemo(() => {
    const totalEmployees = employees.length;
    const totalLeaves = leaves.length;
    const approved = leaves.filter(l => l.status === "Approved").length;
    const pending = leaves.filter(l => l.status === "Pending").length;
    const rejected = leaves.filter(l => l.status === "Rejected").length;
    const chartData = [
      { name: "Approved", count: approved },
      { name: "Pending", count: pending },
      { name: "Rejected", count: rejected }
    ];
    return { totalEmployees, totalLeaves, approved, pending, rejected, chartData };
  }, [employees, leaves]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Employee Management</h1>
          <div className="flex items-center gap-3">
            <div className="tabs flex gap-2 bg-white p-1 rounded">
              <button onClick={()=>setTab("employees")} className={`px-3 py-2 rounded ${tab==="employees" ? "bg-indigo-600 text-white":"text-slate-700"}`}>Employees</button>
              <button onClick={()=>setTab("leaves")} className={`px-3 py-2 rounded ${tab==="leaves" ? "bg-indigo-600 text-white":"text-slate-700"}`}>Leaves</button>
            </div>
            <button className="px-4 py-2 rounded bg-indigo-600 text-white" onClick={()=>{ setEditing(null); setModalOpen(true); }}>+ Add</button>
            <button className="px-3 py-2 border rounded" onClick={exportCSV}>Export CSV</button>
            <label className="px-3 py-2 border rounded cursor-pointer bg-green-600 text-white hover:bg-green-700">
              Import CSV
              <input type="file" accept=".csv" onChange={handleCSVImport} className="hidden" />
            </label>
            <button className="px-3 py-2 border rounded" onClick={()=> setDark(d=>!d)}>{dark? "Light" : "Dark"}</button>
          </div>
        </header>

        {/* Dashboard Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div className="col-span-1 md:col-span-2 bg-white dark:bg-slate-800 rounded-lg p-4 shadow flex items-center justify-between">
            <div>
              <div className="text-sm text-slate-500">Total employees</div>
              <div className="text-2xl font-semibold">{dashboard.totalEmployees}</div>
            </div>
            <div className="text-slate-400 text-sm">Employees</div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow">
            <div className="text-sm text-slate-500">Total leaves</div>
            <div className="text-xl font-semibold">{dashboard.totalLeaves}</div>
            <div className="mt-3 text-sm text-slate-600">Approved: {dashboard.approved} · Pending: {dashboard.pending} · Rejected: {dashboard.rejected}</div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow">
            <div className="text-sm text-slate-500">Leave status</div>
            <div style={{height: 70}}>
              <ResponsiveContainer width="100%" height={70}>
                <BarChart data={dashboard.chartData}>
                  <XAxis dataKey="name" hide />
                  <YAxis hide />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4f46e5" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {tab === "employees" ? (
          <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow">
            <SearchBar positions={[...new Set(employees.map(e => e.position).filter(Boolean))]} initialFilters={{ q: query }} onSearch={(filters) => { setQuery(filters.q || ""); setFilterPosition(filters.position || ""); setFilterMinSalary(filters.minSalary); setFilterMaxSalary(filters.maxSalary); setPage(1); }} />

            {loading && <div className="text-sm text-slate-500 mb-2">Loading…</div>}

            {employees.length === 0 && !loading ? (
              <div className="p-12 text-center text-slate-500">
                <div className="text-xl font-medium mb-2">No employees yet</div>
                <div className="mb-4">Start by adding employees using the Add button.</div>
                <button className="px-4 py-2 bg-indigo-600 text-white rounded" onClick={()=>{ setEditing(null); setModalOpen(true); }}>Add your first employee</button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full table-auto border-collapse">
                    <thead>
                      <tr className="text-left text-sm text-slate-600 dark:text-slate-300">
                        <th className="p-3"><input type="checkbox" onChange={e=> { if (e.target.checked) setSelected(new Set(employees.map(x=>x.id))); else setSelected(new Set()); }} /></th>
                        <th className="p-3" onClick={(e)=>toggleSort("name", e)} style={{cursor:"pointer"}}>Name {renderSortIndicator("name")}</th>
                        <th className="p-3" onClick={(e)=>toggleSort("email", e)} style={{cursor:"pointer"}}>Email {renderSortIndicator("email")}</th>
                        <th className="p-3" onClick={(e)=>toggleSort("position", e)} style={{cursor:"pointer"}}>Position {renderSortIndicator("position")}</th>
                        <th className="p-3 text-right" onClick={(e)=>toggleSort("salary", e)} style={{cursor:"pointer"}}>Salary {renderSortIndicator("salary")}</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paged.map(emp => (
                        <tr key={emp.id} className="even:bg-slate-50 dark:even:bg-slate-800">
                          <td className="p-3"><input checked={selected.has(emp.id)} onChange={()=>{ setSelected(s=>{ const nxt=new Set(s); if(nxt.has(emp.id)) nxt.delete(emp.id); else nxt.add(emp.id); return nxt; }) }} type="checkbox" /></td>
                          <td className="p-3">{emp.name}</td>
                          <td className="p-3">{emp.email}</td>
                          <td className="p-3">{emp.position}</td>
                          <td className="p-3 text-right">{emp.salary}</td>
                          <td className="p-3">
                            <div className="flex gap-2">
                              <button className="px-2 py-1 border rounded" onClick={()=>{ setEditing(emp); setModalOpen(true); }}>Edit</button>
                              <button className="px-2 py-1 border rounded text-red-600" onClick={()=>handleDelete(emp.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="text-sm text-slate-600">{total} employees</div>
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1 border rounded" onClick={()=>setPage(p=> Math.max(1,p-1))} disabled={page===1}>Prev</button>
                    <div>Page {page} / {pages}</div>
                    <button className="px-3 py-1 border rounded" onClick={()=>setPage(p=> Math.min(pages,p+1))} disabled={page===pages}>Next</button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          // Leaves tab
          <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="flex gap-2 items-center">
                <button className="px-4 py-2 rounded bg-indigo-600 text-white" onClick={()=>{ setEditingLeave(null); setLeaveModalOpen(true); }}>+ Request Leave</button>
                <select onChange={e=>{ const val=e.target.value; if(val==='all') loadLeaves(); else setLeaves(ls=> ls.filter(x=> x.status===val)) }} className="p-2 border rounded">
                  <option value="all">All</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>

            {loading && <div className="text-sm text-slate-500 mb-2">Loading…</div>}

            {leaves.length === 0 && !loading ? (
              <div className="p-12 text-center text-slate-500">
                <div className="text-xl font-medium mb-2">No leaves requested</div>
                <div className="mb-4">Request leave using the button above.</div>
                <button className="px-4 py-2 bg-indigo-600 text-white rounded" onClick={()=>{ setEditingLeave(null); setLeaveModalOpen(true); }}>Request Leave</button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full table-auto">
                  <thead>
                    <tr className="text-left text-sm text-slate-600 dark:text-slate-300">
                      <th className="p-3">Employee</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">From</th>
                      <th className="p-3">To</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaves.map(l => {
                      const emp = employees.find(e=> e.id === l.employeeId) || {name: 'Unknown'};
                      return (
                        <tr key={l.id} className="even:bg-slate-50 dark:even:bg-slate-800">
                          <td className="p-3">{emp.name}</td>
                          <td className="p-3">{l.type}</td>
                          <td className="p-3">{l.fromDate || l.from}</td>
                          <td className="p-3">{l.toDate || l.to}</td>
                          <td className="p-3"><span className={`px-2 py-1 rounded ${l.status==='Approved'?'bg-green-100 text-green-800': l.status==='Rejected'?'bg-red-100 text-red-800':'bg-yellow-100 text-yellow-800'}`}>{l.status}</span></td>
                          <td className="p-3">
                            <div className="flex gap-2">
                              <button className="px-2 py-1 border rounded" onClick={()=>{ setEditingLeave(l); setLeaveModalOpen(true); }}>Edit</button>
                              {l.status === 'Pending' && <>
                                <button className="px-2 py-1 border rounded text-green-600" onClick={()=>handleApproveLeave(l.id, true)}>Approve</button>
                                <button className="px-2 py-1 border rounded text-red-600" onClick={()=>handleApproveLeave(l.id, false)}>Reject</button>
                              </>}
                              <button className="px-2 py-1 border rounded text-red-600" onClick={()=>handleDeleteLeave(l.id)}>Delete</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>

      <Modal open={modalOpen} onClose={()=>{ setModalOpen(false); setEditing(null); }} title={editing? "Edit Employee" : "Add Employee"}>
        <EmployeeForm initial={editing || {}} onCancel={()=>{ setModalOpen(false); setEditing(null); }} onSave={handleSave} />
      </Modal>

      <Modal open={leaveModalOpen} onClose={()=>{ setLeaveModalOpen(false); setEditingLeave(null); }} title={editingLeave? "Edit Leave" : "Request Leave"}>
        <LeaveForm initial={editingLeave || {}} employees={employees} onCancel={()=>{ setLeaveModalOpen(false); setEditingLeave(null); }} onSave={handleSaveLeave} />
      </Modal>

      <Toast message={toast?.message} kind={toast?.kind} onClose={()=>setToast(null)} />
    </div>
  );
}
