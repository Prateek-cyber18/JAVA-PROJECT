import React from "react";
export default function Toast({message, kind="info", onClose}) {
  if (!message) return null;
  const bg = kind==="error" ? "bg-red-500" : "bg-green-600";
  return (
    <div className={`fixed right-4 bottom-6 z-50 ${bg} text-white px-4 py-2 rounded shadow-lg`}>
      <div className="flex items-center gap-3">
        <div className="font-medium">{message}</div>
        <button onClick={onClose} className="opacity-80 hover:opacity-100">✕</button>
      </div>
    </div>
  );
}
