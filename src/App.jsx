import { useState, useEffect } from "react";

// ─── PERSISTENT STORAGE (localStorage) ───────────────────────────────────────
const STORAGE_KEYS = { sessions: "bball-sessions", exercises: "bball-exercises" };

function loadData(key) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch { return null; }
}
function saveData(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const ZONE_LABELS = {
  paint_left:    { label: "Pintura Izq",  short: "PI",  inside: true  },
  paint_center:  { label: "Centro",       short: "C",   inside: true  },
  paint_right:   { label: "Pintura Der",  short: "PD",  inside: true  },
  mid_left:      { label: "Ala Izq",      short: "AI",  inside: true  },
  mid_right:     { label: "Ala Der",      short: "AD",  inside: true  },
  elbow_center:  { label: "Cabecera",     short: "CB",  inside: true  },
  corner_left:   { label: "Esquina Izq",  short: "EI",  inside: false },
  wing_left:     { label: "Ala 3 Izq",    short: "A3I", inside: false },
  top_key:       { label: "Triple Top",   short: "TT",  inside: false },
  wing_right:    { label: "Ala 3 Der",    short: "A3D", inside: false },
  corner_right:  { label: "Esquina Der",  short: "E3D", inside: false },
};
const SHOT_TYPES = ["Estático", "Movimiento", "Floater"];
const DRIBBLE_TYPES = ["Sin bote", "Tras bote"];

// ─── COLOR UTILS ──────────────────────────────────────────────────────────────
function pct2color(pct) {
  if (pct === null) return "rgba(255,255,255,0.05)";
  if (pct >= 70) return "rgba(74,222,128,0.55)";
  if (pct >= 50) return "rgba(250,204,21,0.50)";
  if (pct >= 30) return "rgba(251,146,60,0.50)";
  return "rgba(239,68,68,0.50)";
}
function pct2text(pct) {
  if (pct === null) return "#6b7280";
  if (pct >= 70) return "#4ade80";
  if (pct >= 50) return "#facc15";
  if (pct >= 30) return "#fb923c";
  return "#ef4444";
}

// ─── BASKETBALL COURT SVG ─────────────────────────────────────────────────────
function CourtMap({ zonePcts, onZoneClick, activeZone }) {
  const zones = [
    { id: "paint_left",   path: "M 80,200 L 80,290 L 140,290 L 140,200 Z" },
    { id: "paint_center", path: "M 140,200 L 140,290 L 260,290 L 260,200 Z" },
    { id: "paint_right",  path: "M 260,200 L 260,290 L 320,290 L 320,200 Z" },
    { id: "elbow_center", path: "M 140,140 L 140,200 L 260,200 L 260,140 Z" },
    { id: "mid_left",     path: "M 60,120 L 60,200 L 140,200 L 140,140 L 105,130 Z" },
    { id: "mid_right",    path: "M 340,120 L 340,200 L 260,200 L 260,140 L 295,130 Z" },
    { id: "corner_left",  path: "M 20,290 L 20,180 L 60,180 L 60,290 Z" },
    { id: "wing_left",    path: "M 20,100 L 20,180 L 60,180 L 60,120 L 105,130 Q 90,100 80,75 L 50,75 Z" },
    { id: "top_key",      path: "M 80,75 Q 100,40 200,30 Q 300,40 320,75 L 295,130 Q 260,100 200,90 Q 140,100 105,130 Z" },
    { id: "wing_right",   path: "M 380,100 L 380,180 L 340,180 L 340,120 L 295,130 Q 310,100 320,75 L 350,75 Z" },
    { id: "corner_right", path: "M 380,290 L 380,180 L 340,180 L 340,290 Z" },
  ];

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 420, margin: "0 auto" }}>
      <svg viewBox="0 0 400 310" style={{ width: "100%", display: "block" }}>
        <rect width="400" height="310" fill="#111" rx="8"/>
        <rect x="140" y="140" width="120" height="150" fill="none" stroke="#2a2a2a" strokeWidth="1.5"/>
        <line x1="140" y1="200" x2="260" y2="200" stroke="#2a2a2a" strokeWidth="1.5"/>
        <path d="M 165,290 A 35,35 0 0,1 235,290" fill="none" stroke="#2a2a2a" strokeWidth="1.5"/>
        <path d="M 60,180 A 175,175 0 0,1 340,180" fill="none" stroke="#2a2a2a" strokeWidth="1.5"/>
        <line x1="60" y1="180" x2="60" y2="290" stroke="#2a2a2a" strokeWidth="1.5"/>
        <line x1="340" y1="180" x2="340" y2="290" stroke="#2a2a2a" strokeWidth="1.5"/>
        <circle cx="200" cy="200" r="60" fill="none" stroke="#2a2a2a" strokeWidth="1.5"/>
        <circle cx="200" cy="270" r="8" fill="none" stroke="#facc15" strokeWidth="2"/>
        <circle cx="200" cy="270" r="2" fill="#facc15"/>

        {zones.map(z => {
          const pct = zonePcts[z.id] ?? null;
          const isActive = activeZone === z.id;
          const hasData = pct !== null;
          const centroid = getZoneCentroid(z.id);
          return (
            <g key={z.id} onClick={() => onZoneClick(z.id)} style={{ cursor: "pointer" }}>
              <path
                d={z.path}
                fill={isActive ? "rgba(250,204,21,0.35)" : pct2color(pct)}
                stroke={isActive ? "#facc15" : hasData ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.06)"}
                strokeWidth={isActive ? 2 : 1}
                style={{ transition: "fill .2s, stroke .2s" }}
              />
              {hasData && (
                <text x={centroid.x} y={centroid.y} textAnchor="middle" dominantBaseline="middle"
                  fill={pct2text(pct)} fontSize="11" fontFamily="Barlow Condensed" fontWeight="700" pointerEvents="none">
                  {pct}%
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function getZoneCentroid(id) {
  const map = {
    paint_left:   { x: 110, y: 248 }, paint_center: { x: 200, y: 248 }, paint_right:  { x: 290, y: 248 },
    elbow_center: { x: 200, y: 172 }, mid_left:     { x: 95,  y: 175 }, mid_right:    { x: 305, y: 175 },
    corner_left:  { x: 38,  y: 240 }, wing_left:    { x: 48,  y: 135 }, top_key:      { x: 200, y: 65  },
    wing_right:   { x: 352, y: 135 }, corner_right: { x: 362, y: 240 },
  };
  return map[id] || { x: 200, y: 150 };
}

// ─── EXERCISE FORM ────────────────────────────────────────────────────────────
function ExerciseForm({ zone, savedExercises, onSave, onCancel }) {
  const [title, setTitle]       = useState("");
  const [desc, setDesc]         = useState("");
  const [made, setMade]         = useState("");
  const [total, setTotal]       = useState("");
  const [shotType, setShotType] = useState(SHOT_TYPES[0]);
  const [dribble, setDribble]   = useState(DRIBBLE_TYPES[0]);
  const [showSugg, setShowSugg] = useState(false);

  const suggestions = savedExercises.filter(e =>
    title.length > 1 && e.title.toLowerCase().includes(title.toLowerCase())
  );

  function applySuggestion(e) {
    setTitle(e.title); setDesc(e.description);
    setShotType(e.shotType || SHOT_TYPES[0]); setDribble(e.dribble || DRIBBLE_TYPES[0]);
    setShowSugg(false);
  }

  function handleSave() {
    if (!title.trim() || made === "" || total === "") return;
    const m = parseInt(made), t = parseInt(total);
    if (isNaN(m) || isNaN(t) || t <= 0 || m > t) return;
    onSave({ title: title.trim(), description: desc.trim(), made: m, total: t, shotType, dribble, zone });
  }

  const pct = total > 0 && made !== "" ? Math.round((parseInt(made) / parseInt(total)) * 100) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
        <div style={{ background: "#facc15", color: "#0a0a0a", fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 11, padding: "3px 8px", borderRadius: 4, letterSpacing: 1 }}>
          {ZONE_LABELS[zone]?.short}
        </div>
        <span style={{ fontFamily: "Barlow Condensed", fontWeight: 600, fontSize: 14, color: "#9ca3af" }}>
          {ZONE_LABELS[zone]?.label}
        </span>
      </div>

      <div style={{ position: "relative" }}>
        <input placeholder="Nombre del ejercicio" value={title}
          onChange={e => { setTitle(e.target.value); setShowSugg(true); }}
          onFocus={() => setShowSugg(true)}
          style={{ fontFamily: "Barlow Condensed", fontWeight: 600, fontSize: 15 }} />
        {showSugg && suggestions.length > 0 && (
          <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 50, background: "#1c1c1c", border: "1px solid #333", borderRadius: 6, overflow: "hidden" }}>
            {suggestions.slice(0, 4).map((e, i) => (
              <div key={i} onClick={() => applySuggestion(e)}
                style={{ padding: "10px 12px", cursor: "pointer", borderBottom: "1px solid #222", fontSize: 13, color: "#e5e7eb" }}>
                <div style={{ fontWeight: 600 }}>{e.title}</div>
                {e.description && <div style={{ color: "#6b7280", fontSize: 11, marginTop: 2 }}>{e.description.slice(0, 50)}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      <textarea placeholder="Descripción (opcional)" value={desc} onChange={e => setDesc(e.target.value)} style={{ fontSize: 13 }} />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div><label style={labelStyle}>Anotados</label><input type="number" min="0" value={made} onChange={e => setMade(e.target.value)} placeholder="0" /></div>
        <div><label style={labelStyle}>Lanzados</label><input type="number" min="0" value={total} onChange={e => setTotal(e.target.value)} placeholder="0" /></div>
      </div>

      {pct !== null && (
        <div style={{ background: pct2color(pct), border: `1px solid ${pct2text(pct)}44`, borderRadius: 8, padding: "12px 16px", textAlign: "center" }}>
          <span style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 32, color: pct2text(pct) }}>{pct}%</span>
          <span style={{ color: "#6b7280", fontSize: 12, marginLeft: 8 }}>{made}/{total}</span>
        </div>
      )}

      <div>
        <label style={labelStyle}>Tipo de tiro</label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {SHOT_TYPES.map(t => <button key={t} onClick={() => setShotType(t)} style={{ ...chipStyle, ...(shotType === t ? chipActiveStyle : {}) }}>{t}</button>)}
        </div>
      </div>

      <div>
        <label style={labelStyle}>Condición</label>
        <div style={{ display: "flex", gap: 8 }}>
          {DRIBBLE_TYPES.map(d => <button key={d} onClick={() => setDribble(d)} style={{ ...chipStyle, ...(dribble === d ? chipActiveStyle : {}) }}>{d}</button>)}
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
        <button onClick={onCancel} style={btnSecondaryStyle}>Cancelar</button>
        <button onClick={handleSave} style={{ ...btnPrimaryStyle, opacity: (!title.trim() || made === "" || total === "") ? 0.4 : 1 }}>Guardar</button>
      </div>
    </div>
  );
}

// ─── SESSION SCREEN ───────────────────────────────────────────────────────────
function SessionScreen({ session, savedExercises, onUpdate, onBack }) {
  const [activeZone, setActiveZone]     = useState(null);
  const [addingToZone, setAddingToZone] = useState(null);
  const [view, setView]                 = useState("map");

  const exercises = session.exercises || [];

  function zonePcts() {
    const result = {};
    Object.keys(ZONE_LABELS).forEach(z => {
      const exs = exercises.filter(e => e.zone === z);
      if (!exs.length) return;
      const made = exs.reduce((a, b) => a + b.made, 0);
      const total = exs.reduce((a, b) => a + b.total, 0);
      result[z] = total > 0 ? Math.round((made / total) * 100) : 0;
    });
    return result;
  }

  function handleZoneClick(zoneId) {
    if (activeZone === zoneId) setAddingToZone(zoneId);
    else setActiveZone(zoneId);
  }

  function handleSaveExercise(ex) {
    const updated = { ...session, exercises: [...exercises, { ...ex, id: Date.now() }] };
    onUpdate(updated);
    setAddingToZone(null);
    setActiveZone(null);
  }

  const zoneExercises = activeZone ? exercises.filter(e => e.zone === activeZone) : [];
  const totalMade  = exercises.reduce((a, b) => a + b.made, 0);
  const totalShots = exercises.reduce((a, b) => a + b.total, 0);
  const overallPct = totalShots > 0 ? Math.round((totalMade / totalShots) * 100) : null;

  return (
    <div style={screenStyle}>
      <div style={{ padding: "16px 20px 0" }}>
        <button onClick={onBack} style={backBtnStyle}>← Volver</button>
        <div style={{ marginTop: 12 }}>
          <h1 style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 26, letterSpacing: 0.5 }}>{session.name}</h1>
          <div style={{ display: "flex", gap: 12, marginTop: 6, flexWrap: "wrap" }}>
            <span style={metaChipStyle}>{session.date}</span>
            {session.location && <span style={metaChipStyle}>{session.location}</span>}
            {session.duration && <span style={metaChipStyle}>{session.duration} min</span>}
          </div>
        </div>
        <div style={{ display: "flex", gap: 4, marginTop: 16, borderBottom: "1px solid #1f1f1f" }}>
          {["map", "stats"].map(v => (
            <button key={v} onClick={() => setView(v)} style={{
              background: "none", border: "none", cursor: "pointer", fontFamily: "Barlow Condensed",
              fontWeight: 700, fontSize: 15, color: view === v ? "#facc15" : "#4b5563",
              borderBottom: view === v ? "2px solid #facc15" : "2px solid transparent",
              padding: "8px 16px", letterSpacing: 1, textTransform: "uppercase",
            }}>{v === "map" ? "Pista" : "Estadísticas"}</button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: "16px 20px 100px" }}>
        {view === "map" && (
          <>
            {overallPct !== null && (
              <div style={{ background: "#141414", border: "1px solid #222", borderRadius: 8, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <div style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 28, color: pct2text(overallPct) }}>{overallPct}%</div>
                  <div style={{ fontSize: 11, color: "#6b7280" }}>{totalMade}/{totalShots} anotados</div>
                </div>
                <div style={{ fontSize: 12, color: "#4b5563", textAlign: "right" }}>
                  <div>{exercises.length} ejercicios</div>
                  <div>{Object.keys(zonePcts()).length} zonas</div>
                </div>
              </div>
            )}

            <CourtMap zonePcts={zonePcts()} onZoneClick={handleZoneClick} activeZone={activeZone} />
            <p style={{ textAlign: "center", fontSize: 11, color: "#374151", marginTop: 8 }}>
              Toca una zona · Toca de nuevo para añadir ejercicio
            </p>

            {activeZone && !addingToZone && (
              <div style={{ marginTop: 16, background: "#111", border: "1px solid #1f1f1f", borderRadius: 12, padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <span style={{ fontFamily: "Barlow Condensed", fontWeight: 800, fontSize: 18 }}>{ZONE_LABELS[activeZone]?.label}</span>
                  <button onClick={() => setAddingToZone(activeZone)} style={btnPrimaryStyle}>+ Ejercicio</button>
                </div>
                {zoneExercises.length === 0
                  ? <p style={{ color: "#374151", fontSize: 13 }}>Sin ejercicios. Toca "Ejercicio" para añadir.</p>
                  : <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{zoneExercises.map((ex, i) => <ExerciseCard key={i} exercise={ex} />)}</div>
                }
              </div>
            )}

            {addingToZone && (
              <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 100, display: "flex", alignItems: "flex-end" }}>
                <div style={{ background: "#111", borderRadius: "16px 16px 0 0", border: "1px solid #222", padding: 24, width: "100%", maxHeight: "90vh", overflow: "auto" }}>
                  <h2 style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 20, marginBottom: 16 }}>Nuevo ejercicio</h2>
                  <ExerciseForm zone={addingToZone} savedExercises={savedExercises} onSave={handleSaveExercise} onCancel={() => setAddingToZone(null)} />
                </div>
              </div>
            )}
          </>
        )}

        {view === "stats" && <StatsView exercises={exercises} />}
      </div>
    </div>
  );
}

function ExerciseCard({ exercise }) {
  const pct = exercise.total > 0 ? Math.round((exercise.made / exercise.total) * 100) : 0;
  return (
    <div style={{ background: "#0f0f0f", border: "1px solid #1a1a1a", borderRadius: 8, padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: "Barlow Condensed", fontWeight: 700, fontSize: 15 }}>{exercise.title}</div>
        {exercise.description && <div style={{ fontSize: 11, color: "#6b7280", marginTop: 3 }}>{exercise.description}</div>}
        <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
          <span style={microChipStyle}>{exercise.shotType}</span>
          <span style={microChipStyle}>{exercise.dribble}</span>
        </div>
      </div>
      <div style={{ textAlign: "right", marginLeft: 12 }}>
        <div style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 22, color: pct2text(pct) }}>{pct}%</div>
        <div style={{ fontSize: 10, color: "#4b5563" }}>{exercise.made}/{exercise.total}</div>
      </div>
    </div>
  );
}

function StatsView({ exercises }) {
  if (!exercises.length) return <p style={{ color: "#4b5563", textAlign: "center", marginTop: 40, fontSize: 14 }}>Aún no hay ejercicios.</p>;

  const byZone = {}, byType = {};
  exercises.forEach(e => {
    if (!byZone[e.zone]) byZone[e.zone] = { made: 0, total: 0 };
    byZone[e.zone].made += e.made; byZone[e.zone].total += e.total;
    if (!byType[e.shotType]) byType[e.shotType] = { made: 0, total: 0 };
    byType[e.shotType].made += e.made; byType[e.shotType].total += e.total;
  });

  function StatBar({ label, made, total }) {
    const pct = total > 0 ? Math.round((made / total) * 100) : 0;
    return (
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
          <span style={{ fontSize: 13, color: "#9ca3af" }}>{label}</span>
          <span style={{ fontFamily: "Barlow Condensed", fontWeight: 700, fontSize: 15, color: pct2text(pct) }}>
            {pct}% <span style={{ fontSize: 11, color: "#4b5563" }}>({made}/{total})</span>
          </span>
        </div>
        <div style={{ height: 6, background: "#1a1a1a", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: `${pct}%`, height: "100%", background: pct2text(pct), borderRadius: 3 }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <SectionTitle>Por zona</SectionTitle>
      {Object.entries(byZone).sort(([,a],[,b]) => (b.made/b.total)-(a.made/a.total)).map(([z, d]) =>
        <StatBar key={z} label={ZONE_LABELS[z]?.label || z} made={d.made} total={d.total} />)}
      <SectionTitle>Por tipo de tiro</SectionTitle>
      {Object.entries(byType).map(([t, d]) => <StatBar key={t} label={t} made={d.made} total={d.total} />)}
    </div>
  );
}

// ─── NEW SESSION FORM ─────────────────────────────────────────────────────────
function NewSessionForm({ onSave, onCancel }) {
  const today = new Date().toISOString().split("T")[0];
  const [name, setName]         = useState("");
  const [date, setDate]         = useState(today);
  const [location, setLocation] = useState("");
  const [duration, setDuration] = useState("");

  return (
    <div style={screenStyle}>
      <div style={{ padding: "20px 20px 0" }}>
        <button onClick={onCancel} style={backBtnStyle}>← Cancelar</button>
        <h1 style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 28, marginTop: 14 }}>Nueva sesión</h1>
      </div>
      <div style={{ padding: "24px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
        <div><label style={labelStyle}>Nombre *</label><input placeholder="ej. Trabajo tiro libre" value={name} onChange={e => setName(e.target.value)} style={{ fontFamily: "Barlow Condensed", fontWeight: 700, fontSize: 16 }} /></div>
        <div><label style={labelStyle}>Fecha</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
        <div><label style={labelStyle}>Ubicación</label><input placeholder="ej. Pabellón municipal" value={location} onChange={e => setLocation(e.target.value)} /></div>
        <div><label style={labelStyle}>Duración (min)</label><input type="number" placeholder="60" value={duration} onChange={e => setDuration(e.target.value)} /></div>
        <button onClick={() => { if (name.trim()) onSave({ name: name.trim(), date, location: location.trim(), duration: duration.trim() }); }}
          style={{ ...btnPrimaryStyle, marginTop: 8, fontSize: 16, padding: "14px", opacity: !name.trim() ? 0.4 : 1 }}>
          Crear sesión →
        </button>
      </div>
    </div>
  );
}

// ─── EVOLUTION SCREEN ─────────────────────────────────────────────────────────
function EvolutionScreen({ sessions, onBack }) {
  const [period, setPeriod] = useState("week");
  const allExercises = sessions.flatMap(s => (s.exercises || []).map(e => ({ ...e, date: s.date })));

  function groupByPeriod(exercises, p) {
    const groups = {};
    exercises.forEach(e => {
      const d = new Date(e.date);
      let key;
      if (p === "week") {
        const mon = new Date(d); mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
        key = mon.toISOString().split("T")[0];
      } else { key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; }
      if (!groups[key]) groups[key] = { made: 0, total: 0 };
      groups[key].made += e.made; groups[key].total += e.total;
    });
    return Object.entries(groups).sort(([a],[b]) => a.localeCompare(b))
      .map(([key, v]) => ({ key, pct: v.total > 0 ? Math.round((v.made/v.total)*100) : 0, ...v }));
  }

  const data = groupByPeriod(allExercises, period);
  const maxPct = Math.max(...data.map(d => d.pct), 100);

  function formatKey(key, p) {
    if (p === "month") {
      const [,m] = key.split("-");
      return ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"][parseInt(m)-1];
    }
    const d = new Date(key); return `${d.getDate()}/${d.getMonth()+1}`;
  }

  return (
    <div style={screenStyle}>
      <div style={{ padding: "16px 20px 0" }}>
        <button onClick={onBack} style={backBtnStyle}>← Volver</button>
        <h1 style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 26, marginTop: 12 }}>Evolución</h1>
        <div style={{ display: "flex", gap: 8, marginTop: 14, marginBottom: 4 }}>
          {["week","month"].map(p => <button key={p} onClick={() => setPeriod(p)} style={{ ...chipStyle, ...(period===p ? chipActiveStyle : {}) }}>{p==="week"?"Semana":"Mes"}</button>)}
        </div>
      </div>
      <div style={{ padding: "20px", flex: 1, overflow: "auto" }}>
        {data.length === 0
          ? <p style={{ color: "#4b5563", textAlign: "center", marginTop: 60, fontSize: 14 }}>Sin datos suficientes aún.</p>
          : <>
            <div style={{ background: "#111", border: "1px solid #1a1a1a", borderRadius: 12, padding: "20px 16px", marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 140, overflowX: "auto" }}>
                {data.map((d, i) => (
                  <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", minWidth: 36, flex: 1 }}>
                    <div style={{ fontSize: 10, color: pct2text(d.pct), fontFamily: "Barlow Condensed", fontWeight: 700, marginBottom: 4 }}>{d.pct}%</div>
                    <div style={{ width: "100%", background: pct2color(d.pct), height: `${(d.pct/maxPct)*100}px`, borderRadius: "4px 4px 0 0", minHeight: 4 }} />
                    <div style={{ fontSize: 10, color: "#4b5563", marginTop: 4 }}>{formatKey(d.key, period)}</div>
                  </div>
                ))}
              </div>
            </div>
            <SectionTitle>Resumen</SectionTitle>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 12 }}>
              {data.map((d, i) => (
                <div key={i} style={{ background: "#111", border: "1px solid #1a1a1a", borderRadius: 8, padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 13, color: "#9ca3af" }}>{period==="week" ? `Semana del ${formatKey(d.key,period)}` : formatKey(d.key,period)}</span>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 20, color: pct2text(d.pct) }}>{d.pct}%</span>
                    <div style={{ fontSize: 11, color: "#4b5563" }}>{d.made}/{d.total}</div>
                  </div>
                </div>
              ))}
            </div>
          </>
        }
      </div>
    </div>
  );
}

// ─── HOME SCREEN ──────────────────────────────────────────────────────────────
function HomeScreen({ sessions, onNewSession, onOpenSession, onEvolution }) {
  const totalShots = sessions.flatMap(s => s.exercises||[]).reduce((a,b)=>a+b.total,0);
  const totalMade  = sessions.flatMap(s => s.exercises||[]).reduce((a,b)=>a+b.made,0);
  const overall    = totalShots > 0 ? Math.round((totalMade/totalShots)*100) : null;

  return (
    <div style={screenStyle}>
      <div style={{ padding: "28px 20px 20px", borderBottom: "1px solid #141414", background: "linear-gradient(180deg,#0f0f0f,#0a0a0a)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 11, letterSpacing: 3, color: "#facc15", textTransform: "uppercase" }}>Shooting Lab</div>
            <h1 style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 32, lineHeight: 1.1, marginTop: 4 }}>Registro de<br/>Tiro</h1>
          </div>
          {overall !== null && (
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 44, color: pct2text(overall), lineHeight: 1 }}>{overall}%</div>
              <div style={{ fontSize: 11, color: "#4b5563" }}>global</div>
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <button onClick={onNewSession} style={{ ...btnPrimaryStyle, flex: 1, fontSize: 15, fontFamily: "Barlow Condensed", fontWeight: 700, letterSpacing: 1 }}>+ NUEVA SESIÓN</button>
          <button onClick={onEvolution} style={{ ...btnSecondaryStyle, fontFamily: "Barlow Condensed", fontWeight: 700, letterSpacing: 1 }}>EVOLUCIÓN</button>
        </div>
      </div>

      <div style={{ flex: 1, overflow: "auto", padding: "16px 20px 40px" }}>
        {sessions.length === 0
          ? <div style={{ textAlign: "center", marginTop: 60 }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🏀</div>
              <p style={{ color: "#374151", fontSize: 15 }}>Aún no hay sesiones.</p>
            </div>
          : <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 11, color: "#374151", letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>{sessions.length} sesión{sessions.length!==1?"es":""}</div>
              {[...sessions].reverse().map((s, i) => {
                const exs = s.exercises||[];
                const made = exs.reduce((a,b)=>a+b.made,0);
                const total = exs.reduce((a,b)=>a+b.total,0);
                const pct = total>0 ? Math.round((made/total)*100) : null;
                return (
                  <button key={i} onClick={() => onOpenSession(sessions.length-1-i)} style={{ background: "#111", border: "1px solid #1a1a1a", borderRadius: 10, padding: "14px 16px", textAlign: "left", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontFamily: "Barlow Condensed", fontWeight: 800, fontSize: 17, color: "#e5e7eb" }}>{s.name}</div>
                      <div style={{ display: "flex", gap: 8, marginTop: 5, flexWrap: "wrap" }}>
                        <span style={metaChipStyle}>{s.date}</span>
                        {s.location && <span style={metaChipStyle}>{s.location}</span>}
                        <span style={metaChipStyle}>{exs.length} ejercicios</span>
                      </div>
                    </div>
                    {pct !== null && (
                      <div style={{ textAlign: "right", marginLeft: 10 }}>
                        <div style={{ fontFamily: "Barlow Condensed", fontWeight: 900, fontSize: 26, color: pct2text(pct) }}>{pct}%</div>
                        <div style={{ fontSize: 10, color: "#4b5563" }}>{made}/{total}</div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
        }
      </div>
    </div>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen]                 = useState("home");
  const [sessions, setSessions]             = useState([]);
  const [savedExercises, setSavedExercises] = useState([]);
  const [activeSessionIdx, setActiveSessionIdx] = useState(null);

  useEffect(() => {
    const s = loadData(STORAGE_KEYS.sessions);
    const e = loadData(STORAGE_KEYS.exercises);
    if (s) setSessions(s);
    if (e) setSavedExercises(e);
  }, []);

  useEffect(() => { saveData(STORAGE_KEYS.sessions, sessions); }, [sessions]);
  useEffect(() => { saveData(STORAGE_KEYS.exercises, savedExercises); }, [savedExercises]);

  function handleCreateSession(data) {
    const newSession = { ...data, id: Date.now(), exercises: [] };
    const updated = [...sessions, newSession];
    setSessions(updated);
    setActiveSessionIdx(updated.length - 1);
    setScreen("session");
  }

  function handleUpdateSession(updatedSession) {
    setSessions(sessions.map((s, i) => i === activeSessionIdx ? updatedSession : s));
    const newExercises = updatedSession.exercises || [];
    setSavedExercises(prev => {
      const titles = new Set(prev.map(e => e.title.toLowerCase()));
      const toAdd = newExercises.filter(e => !titles.has(e.title.toLowerCase()));
      return toAdd.length ? [...prev, ...toAdd.map(e => ({ title: e.title, description: e.description, shotType: e.shotType, dribble: e.dribble }))] : prev;
    });
  }

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", height: "100vh", overflow: "hidden", background: "#0a0a0a" }}>
      {screen === "home"       && <HomeScreen sessions={sessions} onNewSession={() => setScreen("newSession")} onOpenSession={idx => { setActiveSessionIdx(idx); setScreen("session"); }} onEvolution={() => setScreen("evolution")} />}
      {screen === "newSession" && <NewSessionForm onSave={handleCreateSession} onCancel={() => setScreen("home")} />}
      {screen === "session" && activeSessionIdx !== null && <SessionScreen session={sessions[activeSessionIdx]} savedExercises={savedExercises} onUpdate={handleUpdateSession} onBack={() => setScreen("home")} />}
      {screen === "evolution"  && <EvolutionScreen sessions={sessions} onBack={() => setScreen("home")} />}
    </div>
  );
}

// ─── SHARED STYLES ────────────────────────────────────────────────────────────
const screenStyle    = { display: "flex", flexDirection: "column", height: "100vh", background: "#0a0a0a", color: "#e5e7eb", overflow: "hidden" };
const labelStyle     = { display: "block", fontSize: 11, fontWeight: 600, color: "#4b5563", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6 };
const btnPrimaryStyle   = { background: "#facc15", color: "#0a0a0a", border: "none", borderRadius: 8, padding: "12px 20px", cursor: "pointer", fontFamily: "Barlow Condensed", fontWeight: 800, fontSize: 14 };
const btnSecondaryStyle = { background: "transparent", color: "#9ca3af", border: "1px solid #2a2a2a", borderRadius: 8, padding: "12px 16px", cursor: "pointer", fontFamily: "Barlow Condensed", fontWeight: 700, fontSize: 14 };
const chipStyle      = { background: "#1a1a1a", border: "1px solid #2a2a2a", color: "#6b7280", borderRadius: 20, padding: "6px 12px", cursor: "pointer", fontSize: 12, fontFamily: "Barlow Condensed", fontWeight: 600 };
const chipActiveStyle   = { background: "#facc1520", border: "1px solid #facc15", color: "#facc15" };
const metaChipStyle  = { background: "#141414", border: "1px solid #1f1f1f", color: "#6b7280", borderRadius: 4, padding: "3px 8px", fontSize: 11, fontFamily: "Barlow Condensed" };
const microChipStyle = { background: "#1a1a1a", color: "#4b5563", borderRadius: 4, padding: "2px 6px", fontSize: 10, fontFamily: "Barlow Condensed", fontWeight: 600 };
const backBtnStyle   = { background: "none", border: "none", color: "#4b5563", cursor: "pointer", fontFamily: "Barlow Condensed", fontWeight: 600, fontSize: 14, padding: 0 };

function SectionTitle({ children }) {
  return <div style={{ fontFamily: "Barlow Condensed", fontWeight: 800, fontSize: 13, letterSpacing: 2, color: "#374151", textTransform: "uppercase", borderBottom: "1px solid #141414", paddingBottom: 8 }}>{children}</div>;
}
