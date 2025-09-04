import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { createClient } from "@supabase/supabase-js";

const DAILY_LIMIT = 3;
const MAX_CHARS = 240;

// Supabase client setup mit deinem Key
const supabaseUrl = "https://ljnjdguqjrevhhuwkaxg.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxqbmpkZ3VxanJldmhodXdrYXhnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTY5NzU0NDgsImV4cCI6MjA3MjU1MTQ0OH0._MRu-P-0r7hZ8i-Oh5xnYMaRNMEr1Vzw2tlKocMC6G4";
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default function NoospaceMinimal() {
  const [entries, setEntries] = useState([]);
  const [text, setText] = useState("");
  const [symbol, setSymbol] = useState("✶");
  const [tags, setTags] = useState("");
  const [view, setView] = useState("scroll");
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");
  const [wallet, setWallet] = useState(null);

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  useEffect(() => {
    fetchEntries();
  }, []);

  async function fetchEntries() {
    try {
      let { data, error } = await supabase.from("entries").select("*").order("date", { ascending: true });
      if (error) throw error;
      if (data) setEntries(data);
    } catch (err) {
      console.error("Fetch error:", err.message);
      setError("Could not fetch entries. Check Supabase keys or table existence.");
    }
  }

  const filtered = useMemo(() => {
    let list = entries;
    if (filter) list = list.filter(e => e.tags?.includes(filter));
    return list;
  }, [entries, filter]);

  function countToday() {
    const key = todayKey();
    return entries.filter(e => e.date.startsWith(key)).length;
  }

  async function addEntry() {
    setError("");
    const trimmed = text.trim();
    const tgs = tags.split(",").map(t => t.trim().toLowerCase()).filter(Boolean).slice(0,5);

    if (!trimmed) return setError("Write a short impulse.");
    if (trimmed.length > MAX_CHARS) return setError(`Keep it under ${MAX_CHARS} characters.`);
    if (countToday() >= DAILY_LIMIT) return setError(`Daily ritual limit reached (${DAILY_LIMIT}). Return tomorrow.`);

    const entry = {
      text: trimmed,
      symbol: (symbol || "✶").slice(0,2),
      tags: tgs.length ? tgs : ["untagged"],
      wallet: wallet || null,
      date: new Date().toISOString(),
      stars: 0,
    };

    try {
      const { data, error } = await supabase.from("entries").insert([entry]).select();
      if (error) throw error;
      if (data) setEntries(prev => [...prev, ...data]);
      setText("");
      setTags("");
    } catch (err) {
      console.error("Insert error:", err.message);
      setError("Could not save entry.");
    }
  }

  function connectWallet() {
    const fakeAddr = "0x" + Math.floor(Math.random() * 1e16).toString(16).padStart(16,"0");
    setWallet(fakeAddr);
  }

  async function starEntry(id) {
    try {
      const entry = entries.find(e => e.id === id);
      const { data, error } = await supabase.from("entries").update({ stars: entry.stars + 1 }).eq("id", id).select();
      if (error) throw error;
      if (data) setEntries(prev => prev.map(e => e.id === id ? data[0] : e));
    } catch (err) {
      console.error("Star error:", err.message);
      setError("Could not update stars.");
    }
  }

  async function deleteEntry(id) {
    try {
      const { error } = await supabase.from("entries").delete().eq("id", id);
      if (error) throw error;
      setEntries(prev => prev.filter(e => e.id !== id));
    } catch (err) {
      console.error("Delete error:", err.message);
      setError("Could not delete entry.");
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 p-4">
      <header className="sticky top-0 z-50 backdrop-blur bg-neutral-950/90 border-b border-neutral-800 p-3 flex justify-between items-center">
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">☄️ Noospace</h1>
        <div className="flex gap-2">
          <button onClick={() => setView("scroll")} className={`px-3 py-1.5 rounded-xl border ${view==="scroll" ? "bg-neutral-200 text-neutral-900":"border-neutral-700"}`}>Scroll</button>
          <button onClick={() => setView("spiral")} className={`px-3 py-1.5 rounded-xl border ${view==="spiral" ? "bg-neutral-200 text-neutral-900":"border-neutral-700"}`}>Spiral</button>
          {!wallet ? (
            <button onClick={connectWallet} className="px-3 py-1.5 border border-neutral-700 rounded-xl">Connect Wallet</button>
          ) : (
            <span className="text-xs text-neutral-400">{wallet.slice(0,6)}…{wallet.slice(-4)}</span>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto py-6 flex flex-col gap-4">
        {error && <div className="text-red-500">{error}</div>}
        <div className="flex flex-col md:flex-row gap-3">
          <input value={symbol} onChange={e=>setSymbol(e.target.value)} maxLength={2} placeholder="✶" className="px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 outline-none w-24" />
          <textarea value={text} onChange={e=>setText(e.target.value)} maxLength={MAX_CHARS} placeholder="inscribe a brief impulse (≤ 240 chars)" className="flex-1 px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 outline-none min-h-[64px]" />
          <input value={tags} onChange={e=>setTags(e.target.value)} placeholder="tags, comma-separated" className="w-56 px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 outline-none" />
          <button onClick={addEntry} className="px-4 py-2 rounded-xl bg-white text-neutral-900 font-medium hover:opacity-90">Inscribe</button>
        </div>

        <div className="flex flex-col gap-2">
          {filtered.map(e=>(
            <motion.div key={e.id} className="p-3 border border-neutral-800 rounded-xl flex justify-between items-center">
              <div>
                <span className="text-xl">{e.symbol}</span> {e.text}
                <div className="text-xs text-neutral-400 mt-1">{e.tags?.join(", ")}</div>
              </div>
              <div className="flex gap-2 items-center">
                <button onClick={()=>starEntry(e.id)} className="px-2 py-1 border rounded-lg">⭐ {e.stars}</button>
                <button onClick={()=>deleteEntry(e.id)} className="px-2 py-1 border rounded-lg">🗑️</button>
              </div>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
