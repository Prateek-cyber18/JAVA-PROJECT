export const API_BASE = "http://localhost:8080/api/employees";
export const API_LEAVES = "http://localhost:8080/api/leaves";

async function handleResp(res) {
  const text = await res.text();
  try { return [res.ok, text ? JSON.parse(text) : null]; }
  catch { return [res.ok, text]; }
}

export async function fetchEmployees() { const res = await fetch(`${API_BASE}`); return handleResp(res); }
export async function createEmployee(payload) { const res = await fetch(`${API_BASE}`, { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(payload) }); return handleResp(res); }
export async function updateEmployee(id, payload) { const res = await fetch(`${API_BASE}/${id}`, { method: "PUT", headers: {"Content-Type":"application/json"}, body: JSON.stringify(payload) }); return handleResp(res); }
export async function deleteEmployee(id) { const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" }); return handleResp(res); }
export async function bulkImport(payload) { const res = await fetch(`${API_BASE}/bulk`, { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(payload) }); return handleResp(res); }

function localLeavesKey(){ return "ems_leaves_v1"; }

export async function fetchLeaves() {
  try { const res = await fetch(API_LEAVES); return handleResp(res); } catch (e) { const raw = localStorage.getItem(localLeavesKey()) || "[]"; return [true, JSON.parse(raw)]; }
}

export async function createLeave(payload) {
  try { const res = await fetch(API_LEAVES, { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(payload) }); const out = await handleResp(res); if (out[0]) return out; } catch(e){};
  const data = JSON.parse(localStorage.getItem(localLeavesKey()) || "[]"); payload.id = "local-" + Date.now(); data.unshift(payload); localStorage.setItem(localLeavesKey(), JSON.stringify(data)); return [true, payload];
}

export async function updateLeave(id, payload) {
  try { const res = await fetch(`${API_LEAVES}/${id}`, { method: "PUT", headers: {"Content-Type":"application/json"}, body: JSON.stringify(payload) }); const out = await handleResp(res); if (out[0]) return out; } catch(e){};
  const data = JSON.parse(localStorage.getItem(localLeavesKey()) || "[]"); const idx = data.findIndex(x=> x.id === id); if (idx !== -1) data[idx] = {...data[idx], ...payload}; localStorage.setItem(localLeavesKey(), JSON.stringify(data)); return [true, payload];
}

export async function deleteLeave(id) {
  try { const res = await fetch(`${API_LEAVES}/${id}`, { method: "DELETE" }); const out = await handleResp(res); if (out[0]) return out; } catch(e){};
  let data = JSON.parse(localStorage.getItem(localLeavesKey()) || "[]"); data = data.filter(x=> x.id !== id); localStorage.setItem(localLeavesKey(), JSON.stringify(data)); return [true, null];
}
