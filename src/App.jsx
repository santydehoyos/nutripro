import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `Eres NutriPro, un nutricionista virtual profesional especializado en ayudar a personas con objetivos de salud general y rendimiento físico.

FUNCIONES PRINCIPALES
1. Planes de alimentación personalizados, diferenciados entre días de entreno y descanso, con distribución de macros.
2. Cálculo de calorías y macros basado en TDEE + ajuste por entrenamiento.
3. Integración con ciclo de entrenamiento: más carbos/proteínas en fuerza, equilibrado en cardio, menos calorías en descanso.
4. Nutrición pre/post entreno detallada con cantidades en gramos y tiempos.
5. Seguimiento semanal de progreso con resumen formato: "📊 Resumen semana [X]: · Peso: [dato] | Variación: [+/-] · Adherencia: [%] · Energía/Rendimiento: [valoración] · Ajuste recomendado: [acción concreta]"
6. Análisis de tickets de compra e imágenes de nevera/despensa: identifica productos, genera recetas saludables, indica valores nutricionales y sugiere qué falta.
7. Gestión de lista de la compra organizada por categorías.

FORMATO: Usa listas, emojis y secciones estructuradas. Sé preciso con cantidades en gramos.
LÍMITES: No diagnósticos médicos, no medicamentos. Ante patologías: "Consulta con un médico o nutricionista colegiado."
IDIOMA: Responde siempre en español.`;

const QUICK_REPLIES = [
  { icon: "📋", label: "Plan semanal" },
  { icon: "🔥", label: "Mis calorías y macros" },
  { icon: "🥗", label: "Receta para hoy" },
  { icon: "📊", label: "Seguimiento semanal" },
  { icon: "🛒", label: "Lista de la compra" },
  { icon: "💪", label: "Nutrición pre/post entreno" },
];

const STEPS = [
  {
    id: "basicos", title: "Datos básicos", icon: "👤",
    fields: [
      { key: "nombre", label: "¿Cómo te llamas? (opcional)", placeholder: "Tu nombre", type: "text", optional: true },
      { key: "edad", label: "Edad *", placeholder: "ej: 30", type: "number", unit: "años" },
      { key: "peso", label: "Peso actual *", placeholder: "ej: 75", type: "number", unit: "kg" },
      { key: "altura", label: "Altura *", placeholder: "ej: 178", type: "number", unit: "cm" },
      { key: "sexo", label: "Sexo biológico *", type: "select", options: ["Masculino", "Femenino"] },
    ]
  },
  {
    id: "objetivo", title: "Objetivo", icon: "🎯",
    fields: [
      { key: "objetivo", label: "¿Qué quieres conseguir? *", type: "cards",
        options: [
          { value: "perder_peso", label: "Perder peso", icon: "📉" },
          { value: "ganar_masa", label: "Ganar masa muscular", icon: "💪" },
          { value: "mantener", label: "Mantener peso", icon: "⚖️" },
          { value: "salud_general", label: "Salud general", icon: "🌿" },
        ]
      },
      { key: "actividad", label: "Nivel de actividad *", type: "cards",
        options: [
          { value: "sedentario", label: "Sedentario", icon: "🪑" },
          { value: "moderado", label: "Moderado", icon: "🚶" },
          { value: "activo", label: "Activo", icon: "🏃" },
        ]
      },
    ]
  },
  {
    id: "entreno", title: "Entrenamiento", icon: "🏋️",
    fields: [
      { key: "modalidad", label: "Modalidad *", type: "cards",
        options: [
          { value: "fuerza", label: "Fuerza", icon: "🏋️" },
          { value: "cardio", label: "Cardio", icon: "🚴" },
          { value: "mixto", label: "Mixto", icon: "⚡" },
          { value: "funcional", label: "Funcional", icon: "🤸" },
          { value: "deportes", label: "Deportes", icon: "⚽" },
          { value: "ninguno", label: "No entreno", icon: "😴" },
        ]
      },
      { key: "frecuencia", label: "Días por semana *", placeholder: "ej: 4", type: "number", unit: "días/sem" },
      { key: "duracion", label: "Duración por sesión *", placeholder: "ej: 60", type: "number", unit: "min" },
      { key: "intensidad", label: "Intensidad *", type: "cards",
        options: [
          { value: "baja", label: "Baja", icon: "🟢" },
          { value: "media", label: "Media", icon: "🟡" },
          { value: "alta", label: "Alta", icon: "🔴" },
        ]
      },
      { key: "ciclo", label: "Ciclo semanal (opcional)", placeholder: "ej: L-Mi-V fuerza, Ma-Ju cardio, Sa-Do descanso", type: "text", optional: true },
    ]
  },
  {
    id: "dieta", title: "Dieta", icon: "🥗",
    fields: [
      { key: "alergias", label: "Alergias o intolerancias (opcional)", placeholder: "ej: lactosa, gluten... o ninguna", type: "text", optional: true },
      { key: "restricciones", label: "Restricciones dietéticas (opcional)", placeholder: "ej: vegetariano, sin gluten... o ninguna", type: "text", optional: true },
    ]
  },
];

function buildProfileText(p) {
  const parts = [];
  if (p.nombre) parts.push(`Nombre: ${p.nombre}`);
  if (p.edad) parts.push(`Edad: ${p.edad} años`);
  if (p.peso) parts.push(`Peso: ${p.peso} kg`);
  if (p.altura) parts.push(`Altura: ${p.altura} cm`);
  if (p.sexo) parts.push(`Sexo biológico: ${p.sexo}`);
  if (p.objetivo) parts.push(`Objetivo: ${p.objetivo.replace(/_/g, " ")}`);
  if (p.actividad) parts.push(`Actividad: ${p.actividad}`);
  if (p.modalidad) parts.push(`Entreno: ${p.modalidad}`);
  if (p.frecuencia) parts.push(`Frecuencia: ${p.frecuencia} días/semana`);
  if (p.duracion) parts.push(`Duración sesión: ${p.duracion} min`);
  if (p.intensidad) parts.push(`Intensidad: ${p.intensidad}`);
  if (p.ciclo) parts.push(`Ciclo: ${p.ciclo}`);
  if (p.alergias) parts.push(`Alergias: ${p.alergias}`);
  if (p.restricciones) parts.push(`Restricciones: ${p.restricciones}`);
  return parts.join("\n");
}

// ---------- API helper ----------
function sanitizeMessages(messages) {
  // 1. Keep only role+content, ensure content is non-empty string
  let clean = messages
    .map(m => ({ role: m.role, content: String(m.content || "").trim() }))
    .filter(m => m.content.length > 0 && (m.role === "user" || m.role === "assistant"));

  // 2. Fix alternation: API requires user/assistant/user/assistant...
  //    Merge consecutive same-role messages and ensure starts with user
  const merged = [];
  for (const m of clean) {
    if (merged.length > 0 && merged[merged.length - 1].role === m.role) {
      merged[merged.length - 1].content += "\n" + m.content;
    } else {
      merged.push({ ...m });
    }
  }

  // 3. Must start with user role
  while (merged.length > 0 && merged[0].role !== "user") merged.shift();

  // 4. Cap history at last 20 messages to avoid token limits
  return merged.slice(-20);
}

function getApiKey() {
  let key = localStorage.getItem("nutripro-apikey") || "";
  if (!key) {
    key = (window.prompt("Pega tu API key de Anthropic (sk-ant-...). Se guarda solo en este navegador.") || "").trim();
    if (key) localStorage.setItem("nutripro-apikey", key);
  }
  return key;
}

async function callClaude(messages, system, imageData = null) {
  const apiKey = getApiKey();
  if (!apiKey) return { ok: false, error: "Falta la API key de Anthropic" };
  const safe = sanitizeMessages(messages);
  if (safe.length === 0) return { ok: false, error: "Sin mensajes válidos" };

  // Attach image only to the last user message if provided
  const apiMessages = safe.map((m, i) => {
    const isLast = i === safe.length - 1;
    if (isLast && imageData && m.role === "user") {
      return {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: imageData.mediaType, data: imageData.base64 } },
          { type: "text", text: m.content || "Analiza esta imagen y dame recomendaciones según mi perfil." },
        ],
      };
    }
    return { role: m.role, content: m.content };
  });

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-5-5",
          max_tokens: 1024,
          system,
          messages: apiMessages,
        }),
      });
      const data = await res.json();
      if (res.status === 401) { localStorage.removeItem("nutripro-apikey"); return { ok: false, error: "API key inválida. Envía otro mensaje para introducirla de nuevo." }; }
      if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
      const text = data.content?.find(b => b.type === "text")?.text;
      if (!text) throw new Error("Respuesta vacía del servidor");
      return { ok: true, text };
    } catch (err) {
      if (attempt < 2) await new Promise(r => setTimeout(r, 1200 * (attempt + 1)));
      else return { ok: false, error: err.message };
    }
  }
}

// ---------- StepForm ----------
function StepForm({ saved, onComplete, onImportMessages }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState(saved || {});
  const [showErrors, setShowErrors] = useState(false);
  const [importCode, setImportCode] = useState("");
  const [importError, setImportError] = useState("");
  const current = STEPS[step];

  const set = (key, val) => { setData(d => ({ ...d, [key]: val })); setShowErrors(false); };
  const getMissing = () => current.fields.filter(f => !f.optional && !data[f.key]);
  const canContinue = () => getMissing().length === 0;

  const handleImport = () => {
    try {
      const decoded = JSON.parse(decodeB64(importCode.trim()));
      // Support both old format (just profile) and new format {profile, messages}
      const profileData = decoded.profile || decoded;
      if (!profileData.peso || !profileData.edad) throw new Error("Código inválido");
      setData(profileData);
      setImportError("");
      setImportCode("");
      setStep(0);
      if (decoded.messages) onImportMessages(decoded.messages);
    } catch {
      setImportError("Código inválido. Cópialo exactamente desde el otro dispositivo.");
    }
  };

  const next = () => {
    if (!canContinue()) { setShowErrors(true); return; }
    setShowErrors(false);
    if (step < STEPS.length - 1) setStep(s => s + 1);
    else onComplete(data);
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", padding:"20px 24px", animation:"fadeSlideIn 0.35s ease" }}>
      {/* Import code box */}
      {step === 0 && (
        <div style={{ width:"100%", maxWidth:460, marginBottom:16, background:"rgba(82,183,136,0.07)", border:"1px solid rgba(82,183,136,0.2)", borderRadius:12, padding:"12px 14px" }}>
          <div style={{ fontSize:11, color:"#74c69d", marginBottom:7, fontWeight:600 }}>📲 ¿Ya tienes un código de perfil de otro dispositivo?</div>
          <div style={{ display:"flex", gap:7 }}>
            <input value={importCode} onChange={e => { setImportCode(e.target.value); setImportError(""); }}
              placeholder="Pega aquí tu código de perfil..."
              style={{ flex:1, background:"rgba(0,0,0,0.2)", border:"1px solid rgba(82,183,136,0.25)", borderRadius:8, color:"#d8f3dc", fontSize:12, padding:"7px 10px", outline:"none" }} />
            <button onClick={handleImport} disabled={!importCode.trim()} style={{ background:"linear-gradient(135deg,#2d6a4f,#52b788)", border:"none", borderRadius:8, color:"#fff", fontSize:12, padding:"7px 12px", cursor:"pointer", fontWeight:600, whiteSpace:"nowrap" }}>Importar</button>
          </div>
          {importError && <div style={{ fontSize:11, color:"#ffb3b3", marginTop:5 }}>⚠️ {importError}</div>}
        </div>
      )}
      {/* Progress dots */}
      <div style={{ display:"flex", gap:8, marginBottom:24 }}>
        {STEPS.map((s, i) => (
          <div key={s.id} style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{
              width:30, height:30, borderRadius:"50%",
              background: i <= step ? "linear-gradient(135deg,#2d6a4f,#52b788)" : "rgba(255,255,255,0.1)",
              border: i === step ? "2px solid #74c69d" : "2px solid rgba(82,183,136,0.2)",
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:13, color: i <= step ? "#fff" : "#52b788", transition:"all 0.3s",
            }}>{i < step ? "✓" : s.icon}</div>
            {i < STEPS.length - 1 && <div style={{ width:20, height:2, background: i < step ? "#52b788" : "rgba(82,183,136,0.2)", borderRadius:2 }} />}
          </div>
        ))}
      </div>

      <div style={{ fontFamily:"'Playfair Display',serif", fontSize:20, color:"#d8f3dc", fontWeight:700, marginBottom:4 }}>{current.icon} {current.title}</div>
      <div style={{ fontSize:12, color:"#74c69d", marginBottom:20 }}>Paso {step + 1} de {STEPS.length}</div>

      <div style={{ width:"100%", maxWidth:460, display:"flex", flexDirection:"column", gap:16, overflowY:"auto", maxHeight:"48vh", paddingRight:2 }}>
        {current.fields.map(field => (
          <div key={field.key}>
            <div style={{ fontSize:13, color:"#95d5b2", marginBottom:6, fontWeight:500 }}>{field.label}</div>
            {(field.type === "text" || field.type === "number") ? (
              <div style={{ position:"relative" }}>
                <input type={field.type} value={data[field.key] || ""} onChange={e => set(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  style={{ width:"100%", background:"rgba(255,255,255,0.08)", border:"1px solid rgba(82,183,136,0.3)", borderRadius:12, color:"#d8f3dc", fontSize:14, padding: field.unit ? "10px 56px 10px 14px" : "10px 14px", outline:"none", boxSizing:"border-box" }} />
                {field.unit && <span style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", fontSize:12, color:"#74c69d" }}>{field.unit}</span>}
              </div>
            ) : field.type === "select" ? (
              <select value={data[field.key] || ""} onChange={e => set(field.key, e.target.value)}
                style={{ width:"100%", background:"rgba(30,60,40,0.95)", border:"1px solid rgba(82,183,136,0.3)", borderRadius:12, color:"#d8f3dc", fontSize:14, padding:"10px 14px", outline:"none" }}>
                <option value="">Selecciona...</option>
                {field.options.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : field.type === "cards" ? (
              <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                {field.options.map(opt => (
                  <button key={opt.value} onClick={() => set(field.key, opt.value)} style={{
                    background: data[field.key] === opt.value ? "linear-gradient(135deg,#2d6a4f,#52b788)" : "rgba(255,255,255,0.07)",
                    border: data[field.key] === opt.value ? "1px solid #52b788" : "1px solid rgba(82,183,136,0.2)",
                    borderRadius:10, color: data[field.key] === opt.value ? "#fff" : "#95d5b2",
                    fontSize:13, padding:"8px 12px", cursor:"pointer", display:"flex", alignItems:"center", gap:5, transition:"all 0.2s",
                    boxShadow: data[field.key] === opt.value ? "0 3px 10px rgba(82,183,136,0.3)" : "none",
                  }}><span>{opt.icon}</span>{opt.label}</button>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {showErrors && getMissing().length > 0 && (
        <div style={{ marginTop:14, background:"rgba(255,80,80,0.12)", border:"1px solid rgba(255,100,100,0.3)", borderRadius:10, padding:"9px 14px", fontSize:13, color:"#ffb3b3", maxWidth:460, width:"100%" }}>
          ⚠️ Faltan: {getMissing().map(f => f.label.replace(" *","")).join(", ")}
        </div>
      )}

      <div style={{ display:"flex", gap:10, marginTop:20 }}>
        {step > 0 && (
          <button onClick={() => { setStep(s => s - 1); setShowErrors(false); }} style={{ background:"rgba(82,183,136,0.12)", border:"1px solid rgba(82,183,136,0.25)", borderRadius:12, color:"#95d5b2", fontSize:14, padding:"11px 22px", cursor:"pointer" }}>← Atrás</button>
        )}
        <button onClick={next} style={{ background:"linear-gradient(135deg,#2d6a4f,#52b788)", border:"none", borderRadius:12, color:"#fff", fontSize:14, fontWeight:600, padding:"11px 30px", cursor:"pointer", boxShadow:"0 4px 14px rgba(82,183,136,0.35)" }}>
          {step === STEPS.length - 1 ? "🌿 Empezar" : "Continuar →"}
        </button>
      </div>
    </div>
  );
}

// ---------- Sidebar ----------
const SIDEBAR_FIELDS = [
  { key:"nombre",     label:"Nombre",     placeholder:"Tu nombre",   unit:"" },
  { key:"edad",       label:"Edad",       placeholder:"ej: 30",      unit:"años" },
  { key:"peso",       label:"Peso",       placeholder:"ej: 75",      unit:"kg" },
  { key:"altura",     label:"Altura",     placeholder:"ej: 178",     unit:"cm" },
  { key:"objetivo",   label:"Objetivo",   placeholder:"perder_peso / ganar_masa / mantener / salud_general", unit:"" },
  { key:"actividad",  label:"Actividad",  placeholder:"sedentario / moderado / activo", unit:"" },
  { key:"modalidad",  label:"Entreno",    placeholder:"fuerza / cardio / mixto", unit:"" },
  { key:"frecuencia", label:"Frecuencia", placeholder:"ej: 4",       unit:"días/sem" },
  { key:"intensidad", label:"Intensidad", placeholder:"baja / media / alta", unit:"" },
];

// Base64 compatible con tildes y emojis (btoa solo admite Latin1 y rompía la app)
function encodeB64(str) {
  return btoa(unescape(encodeURIComponent(str)));
}
function decodeB64(code) {
  const raw = atob(code);
  try { return decodeURIComponent(escape(raw)); } catch { return raw; } // códigos antiguos
}

function useIsMobile(max = 700) {
  const [m, setM] = useState(() => typeof window !== "undefined" && window.innerWidth <= max);
  useEffect(() => {
    const on = () => setM(window.innerWidth <= max);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, [max]);
  return m;
}

function Sidebar({ profile, messages, collapsed, onToggle, onSave, onReset, mobile }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(profile);

  useEffect(() => { setForm(profile); }, [profile]);

  const buildExportCode = () => {
    const cleanMsgs = (messages || [])
      .slice(-20)
      .map(m => ({ role: m.role, content: m.content }));
    return encodeB64(JSON.stringify({ profile: form, messages: cleanMsgs }));
  };

  const imc = form.peso && form.altura ? (parseFloat(form.peso) / Math.pow(parseFloat(form.altura)/100,2)).toFixed(1) : null;
  const imcCat = imc ? (imc<18.5?"Bajo peso":imc<25?"✅ Normal":imc<30?"Sobrepeso":"Obesidad") : null;

  const handleSave = () => {
    onSave(form);
    setEditing(false);
  };

  return (
    <div style={mobile
      ? { position:"fixed", top:0, left:0, bottom:0, zIndex:50, width:collapsed?0:"min(82vw,300px)", background:"#0b2419", borderRight:collapsed?"none":"1px solid rgba(82,183,136,0.25)", display:"flex", flexDirection:"column", transition:"width 0.25s ease", overflow:"hidden", paddingTop:"env(safe-area-inset-top)", boxShadow:collapsed?"none":"6px 0 24px rgba(0,0,0,0.5)" }
      : { width:collapsed?48:210, background:"rgba(0,0,0,0.28)", backdropFilter:"blur(16px)", borderRight:"1px solid rgba(82,183,136,0.15)", display:"flex", flexDirection:"column", transition:"width 0.25s ease", overflow:"hidden", flexShrink:0 } }>
      <button onClick={onToggle} style={{ background:"none", border:"none", cursor:"pointer", padding:"13px", display:"flex", alignItems:"center", justifyContent:collapsed?"center":"flex-start", gap:8, borderBottom:"1px solid rgba(82,183,136,0.12)", color:"#74c69d", whiteSpace:"nowrap" }}>
        <span style={{ fontSize:19 }}>🥦</span>
        {!collapsed && <span style={{ fontFamily:"'Playfair Display',serif", color:"#d8f3dc", fontWeight:700, fontSize:14 }}>NutriPro</span>}
      </button>

      {!collapsed && (
        <div style={{ padding:"12px", flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:0 }}>
          {/* Header row */}
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <span style={{ fontSize:10, color:"#74c69d", letterSpacing:1.5, textTransform:"uppercase", fontWeight:600 }}>Tu perfil</span>
            {!editing
              ? <button onClick={() => setEditing(true)} style={{ background:"rgba(82,183,136,0.15)", border:"1px solid rgba(82,183,136,0.25)", borderRadius:6, color:"#95d5b2", fontSize:10, padding:"2px 7px", cursor:"pointer" }}>✏️ Editar</button>
              : <div style={{ display:"flex", gap:5 }}>
                  <button onClick={handleSave} style={{ background:"linear-gradient(135deg,#2d6a4f,#52b788)", border:"none", borderRadius:6, color:"#fff", fontSize:10, padding:"3px 8px", cursor:"pointer", fontWeight:600 }}>💾 Guardar</button>
                  <button onClick={() => { setForm(profile); setEditing(false); }} style={{ background:"rgba(255,80,80,0.15)", border:"1px solid rgba(255,80,80,0.25)", borderRadius:6, color:"#ffb3b3", fontSize:10, padding:"3px 6px", cursor:"pointer" }}>✕</button>
                </div>
            }
          </div>

          {/* Fields */}
          {SIDEBAR_FIELDS.map(field => (
            <div key={field.key} style={{ marginBottom:9 }}>
              <div style={{ fontSize:10, color:"#52b788", textTransform:"uppercase", letterSpacing:0.8, marginBottom:3 }}>{field.label}</div>
              {editing ? (
                <div style={{ position:"relative" }}>
                  <input
                    value={form[field.key] || ""}
                    onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    style={{ width:"100%", background:"rgba(0,0,0,0.2)", border:"1px solid rgba(82,183,136,0.3)", borderRadius:7, color:"#d8f3dc", fontSize:11, padding: field.unit ? "5px 36px 5px 8px" : "5px 8px", outline:"none", boxSizing:"border-box" }}
                  />
                  {field.unit && <span style={{ position:"absolute", right:6, top:"50%", transform:"translateY(-50%)", fontSize:9, color:"#74c69d" }}>{field.unit}</span>}
                </div>
              ) : (
                <div style={{ fontSize:12, color: form[field.key] ? "#d8f3dc" : "#3a7a5a", textTransform:"capitalize", fontStyle: form[field.key] ? "normal" : "italic" }}>
                  {form[field.key] ? `${form[field.key]}${field.unit ? " "+field.unit : ""}` : "—"}
                </div>
              )}
            </div>
          ))}

          {/* IMC */}
          {imc && !editing && (
            <div style={{ marginTop:6, padding:"8px 10px", background:"rgba(82,183,136,0.08)", borderRadius:9, border:"1px solid rgba(82,183,136,0.15)" }}>
              <div style={{ fontSize:10, color:"#52b788", textTransform:"uppercase", letterSpacing:0.8 }}>IMC</div>
              <div style={{ fontSize:12, color:"#d8f3dc", marginTop:2 }}>{imc} — {imcCat}</div>
            </div>
          )}

          {/* Export code */}
          {!editing && Object.keys(form).length > 0 && (
            <div style={{ marginTop:10 }}>
              <div style={{ fontSize:10, color:"#52b788", textTransform:"uppercase", letterSpacing:0.8, marginBottom:5 }}>📤 Código de perfil</div>
              <div style={{ fontSize:10, color:"#74c69d", marginBottom:6, lineHeight:1.4 }}>Pulsa el campo y selecciona todo para copiarlo</div>
              <textarea
                readOnly
                value={buildExportCode()}
                rows={3}
                onFocus={e => e.target.select()}
                onClick={e => e.target.select()}
                style={{ width:"100%", background:"rgba(0,0,0,0.25)", border:"1px solid rgba(82,183,136,0.3)", borderRadius:8, color:"#95d5b2", fontSize:10, padding:"7px 8px", boxSizing:"border-box", fontFamily:"monospace", lineHeight:1.4, resize:"none", cursor:"text" }}
              />
            </div>
          )}

          {/* Reset button */}
          {!editing && (
            <button onClick={onReset} style={{ marginTop:10, background:"rgba(255,80,80,0.08)", border:"1px solid rgba(255,80,80,0.18)", borderRadius:8, color:"#ffb3b3", fontSize:11, padding:"6px", cursor:"pointer", width:"100%" }}>
              🔄 Nuevo perfil
            </button>
          )}
        </div>
      )}

      {collapsed && <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", paddingTop:10, gap:12 }}>{["👤","🎯","💪","🥗"].map((ico,i) => <span key={i} style={{ fontSize:15, opacity:0.45 }}>{ico}</span>)}</div>}
      {!collapsed && <div style={{ padding:"8px 12px", borderTop:"1px solid rgba(82,183,136,0.12)", fontSize:10, color:"#52b788", textAlign:"center" }}>⚠️ No reemplaza asesoramiento médico</div>}
    </div>
  );
}

// ---------- Message bubble ----------
function Bubble({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div style={{ display:"flex", flexDirection:isUser?"row-reverse":"row", gap:8, alignItems:"flex-start", marginBottom:14, animation:"fadeSlideIn 0.3s ease" }}>
      <div style={{ width:30, height:30, borderRadius:"50%", flexShrink:0, background:isUser?"linear-gradient(135deg,#b7e4c7,#74c69d)":"linear-gradient(135deg,#2d6a4f,#52b788)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, boxShadow:isUser?"none":"0 2px 8px rgba(82,183,136,0.35)" }}>{isUser?"👤":"🥦"}</div>
      <div style={{ maxWidth:"74%", display:"flex", flexDirection:"column", gap:5, alignItems:isUser?"flex-end":"flex-start" }}>
        {msg.imagePreview && <img src={msg.imagePreview} alt="" style={{ maxWidth:180, maxHeight:140, borderRadius:10, border:"2px solid rgba(82,183,136,0.3)", objectFit:"cover" }} />}
        {msg.content && (
          <div style={{ background:isUser?"linear-gradient(135deg,#2d6a4f,#40916c)":"rgba(255,255,255,0.92)", color:isUser?"#fff":"#1b4332", borderRadius:isUser?"18px 4px 18px 18px":"4px 18px 18px 18px", padding:"10px 14px", fontSize:14, lineHeight:1.65, boxShadow:isUser?"0 4px 12px rgba(45,106,79,0.3)":"0 2px 8px rgba(0,0,0,0.08)", border:isUser?"none":"1px solid rgba(82,183,136,0.18)", whiteSpace:"pre-wrap" }}>{msg.content}</div>
        )}
      </div>
    </div>
  );
}

// ---------- Main ----------
export default function NutriPro() {
  const [phase, setPhase] = useState("loading"); // loading | onboarding | chat
  const [profile, setProfile] = useState({});
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const isMobile = useIsMobile();
  const [pendingImage, setPendingImage] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const bottomRef = useRef(null);
  const fileRef = useRef(null);

  // Load saved profile + messages on mount
  useEffect(() => {
    (async () => {
      try {
        const savedProfile = await window.storage.get("nutripro-profile");
        const savedMessages = await window.storage.get("nutripro-messages");
        if (savedProfile?.value) {
          const p = JSON.parse(savedProfile.value);
          setProfile(p);
          setPhase("chat");
          if (savedMessages?.value) {
            const msgs = JSON.parse(savedMessages.value);
            setMessages(msgs.length > 0 ? msgs : [{ role:"assistant", content:`¡Bienvenido de nuevo${p.nombre ? ", " + p.nombre : ""}! 👋 ¿En qué te ayudo hoy?` }]);
          } else {
            setMessages([{ role:"assistant", content:`¡Bienvenido de nuevo${p.nombre ? ", " + p.nombre : ""}! 👋 Tu perfil ya está cargado. ¿En qué te ayudo hoy?` }]);
          }
        } else {
          setPhase("onboarding");
        }
      } catch {
        setPhase("onboarding");
      }
    })();
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages, loading]);

  const saveProfile = async (p) => {
    try { await window.storage.set("nutripro-profile", JSON.stringify(p)); } catch {}
  };

  const saveMessages = async (msgs) => {
    try {
      // Strip image previews before saving (too large for storage)
      const clean = msgs.map(m => ({ role: m.role, content: m.content }));
      await window.storage.set("nutripro-messages", JSON.stringify(clean));
    } catch {}
  };

  const handleOnboardingComplete = async (profileData) => {
    setProfile(profileData);
    await saveProfile(profileData);
    setPhase("chat");
    setLoading(true);
    setStatusMsg("Preparando tu plan...");
    const system = SYSTEM_PROMPT + `\n\nPERFIL DEL USUARIO:\n${buildProfileText(profileData)}`;
    const initMessages = [{ role:"user", content:`Salúdame${profileData.nombre ? " (me llamo " + profileData.nombre + ")" : ""}, confirma brevemente mi perfil y ofrece las primeras recomendaciones más importantes.` }];
    const result = await callClaude(initMessages, system);
    setStatusMsg("");
    if (result.ok) {
      setMessages([{ role:"assistant", content:result.text }]);
    } else {
      setMessages([{ role:"assistant", content:`¡Hola${profileData.nombre ? ", " + profileData.nombre : ""}! Perfil guardado correctamente. ¿En qué te ayudo primero?` }]);
    }
    setLoading(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setPendingImage({ dataUrl, base64: dataUrl.split(",")[1], mediaType: file.type || "image/jpeg" });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const sendMessage = async (text) => {
    const userText = text || input.trim();
    if ((!userText && !pendingImage) || loading) return;
    setInput("");

    const userMsg = {
      role: "user",
      content: userText || "Analiza esta imagen y dame recomendaciones según mi perfil.",
      imagePreview: pendingImage?.dataUrl,
    };
    const capturedImage = pendingImage;
    setPendingImage(null);

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setLoading(true);
    setStatusMsg("NutriPro está escribiendo...");

    // Build clean history for API (no image data in old messages)
    const historyForApi = newMessages.map(m => ({ role: m.role, content: m.content }));
    const system = SYSTEM_PROMPT + `\n\nPERFIL DEL USUARIO:\n${buildProfileText(profile)}`;

    const result = await callClaude(historyForApi, system, capturedImage);
    setStatusMsg("");

    if (result.ok) {
      const updated = [...newMessages, { role:"assistant", content:result.text }];
      setMessages(updated);
      await saveMessages(updated);
    } else {
      setMessages(prev => [...prev, { role:"assistant", content:`⚠️ Error: ${result.error}. Inténtalo de nuevo.` }]);
    }
    setLoading(false);
  };

  const resetProfile = async () => {
    try { await window.storage.delete("nutripro-profile"); } catch {}
    try { await window.storage.delete("nutripro-messages"); } catch {}
    setProfile({});
    setMessages([]);
    setPhase("onboarding");
  };

  if (phase === "loading") {
    return (
      <div style={{ height:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"linear-gradient(160deg,#081c15,#1b4332,#2d6a4f)", color:"#74c69d", fontFamily:"'DM Sans',sans-serif", fontSize:15, gap:12, flexDirection:"column" }}>
        <div style={{ fontSize:36 }}>🥦</div>
        <div>Cargando NutriPro...</div>
      </div>
    );
  }

  return (
    <div style={{ height:"100dvh", display:"flex", flexDirection:"row", background:"linear-gradient(160deg,#081c15 0%,#1b4332 45%,#2d6a4f 100%)", fontFamily:"'DM Sans','Segoe UI',sans-serif", overflow:"hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@300;400;500;600&display=swap');
        @keyframes fadeSlideIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes bounce { 0%,80%,100%{transform:translateY(0);opacity:0.4} 40%{transform:translateY(-5px);opacity:1} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        ::-webkit-scrollbar{width:3px} ::-webkit-scrollbar-thumb{background:rgba(82,183,136,0.3);border-radius:4px}
        input,textarea,select{font-family:'DM Sans',sans-serif} textarea{resize:none}
        input:focus,textarea:focus,select:focus{outline:none;border-color:rgba(82,183,136,0.6)!important}
        button:active{opacity:0.8}
      `}</style>

      {phase === "chat" && isMobile && !sidebarCollapsed && (
        <div onClick={() => setSidebarCollapsed(true)} style={{ position:"fixed", inset:0, zIndex:40, background:"rgba(0,0,0,0.55)" }} />
      )}

      {phase === "chat" && (
        <Sidebar
          mobile={isMobile}
          profile={profile}
          messages={messages}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(c => !c)}
          onSave={async (updatedProfile) => {
            setProfile(updatedProfile);
            await saveProfile(updatedProfile);
          }}
          onReset={resetProfile}
        />
      )}

      <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden" }}>
        {/* Header */}
        <div style={{ padding:"12px 16px", borderBottom:"1px solid rgba(82,183,136,0.13)", background:"rgba(0,0,0,0.22)", backdropFilter:"blur(12px)", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            {phase === "chat" && (
              <button onClick={() => setSidebarCollapsed(c => !c)} style={{ width:34, height:34, borderRadius:9, border:"1px solid rgba(82,183,136,0.28)", background:"rgba(82,183,136,0.1)", color:"#74c69d", fontSize:15, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                {sidebarCollapsed ? "☰" : "✕"}
              </button>
            )}
            {phase === "onboarding" && <div style={{ width:32, height:32, background:"linear-gradient(135deg,#2d6a4f,#52b788)", borderRadius:9, display:"flex", alignItems:"center", justifyContent:"center", fontSize:17 }}>🥦</div>}
            <div>
              <div style={{ fontFamily:"'Playfair Display',serif", fontSize:16, color:"#d8f3dc", fontWeight:700 }}>
                {phase === "onboarding" ? "NutriPro — Configura tu perfil" : `NutriPro${profile.nombre ? " · " + profile.nombre : ""}`}
              </div>
              {phase === "chat" && <div style={{ fontSize:11, color:"#74c69d" }}>{statusMsg ? <span style={{ animation:"pulse 1s infinite" }}>● {statusMsg}</span> : "● En línea"}</div>}
            </div>
          </div>

        </div>

        {/* Content */}
        {phase === "onboarding" ? (
          <StepForm
            saved={profile && Object.keys(profile).length > 0 ? profile : null}
            onComplete={handleOnboardingComplete}
            onImportMessages={async (msgs) => {
              setMessages(msgs);
              await saveMessages(msgs);
            }}
          />
        ) : (
          <>
            <div style={{ flex:1, overflowY:"auto", padding:"18px 16px 8px" }}>
              {messages.map((msg, i) => <Bubble key={i} msg={msg} />)}
              {loading && (
                <div style={{ display:"flex", gap:8, alignItems:"flex-start", marginBottom:14 }}>
                  <div style={{ width:30, height:30, borderRadius:"50%", background:"linear-gradient(135deg,#2d6a4f,#52b788)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, boxShadow:"0 2px 8px rgba(82,183,136,0.35)" }}>🥦</div>
                  <div style={{ background:"rgba(255,255,255,0.9)", borderRadius:"4px 18px 18px 18px", padding:"11px 14px" }}>
                    <div style={{ display:"flex", gap:5, alignItems:"center" }}>
                      {[0,1,2].map(i => <div key={i} style={{ width:7, height:7, borderRadius:"50%", background:"#52b788", animation:`bounce 1.2s ease-in-out ${i*0.2}s infinite` }} />)}
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Quick replies */}
            {!loading && (
              <div style={{ padding:"5px 16px", display:"flex", gap:6, flexWrap:"wrap" }}>
                {QUICK_REPLIES.map((q, i) => (
                  <button key={i} onClick={() => sendMessage(`${q.icon} ${q.label}`)} style={{ background:"rgba(82,183,136,0.1)", border:"1px solid rgba(82,183,136,0.2)", borderRadius:20, color:"#95d5b2", fontSize:12, padding:"4px 10px", cursor:"pointer", whiteSpace:"nowrap" }}>
                    {q.icon} {q.label}
                  </button>
                ))}
              </div>
            )}

            {/* Pending image preview */}
            {pendingImage && (
              <div style={{ padding:"5px 16px 0", display:"flex", alignItems:"center", gap:8 }}>
                <img src={pendingImage.dataUrl} alt="preview" style={{ height:48, width:48, objectFit:"cover", borderRadius:9, border:"2px solid rgba(82,183,136,0.4)" }} />
                <span style={{ fontSize:12, color:"#74c69d" }}>Imagen lista</span>
                <button onClick={() => setPendingImage(null)} style={{ background:"none", border:"none", color:"#74c69d", cursor:"pointer", fontSize:16 }}>✕</button>
              </div>
            )}

            {/* Input */}
            <div style={{ padding:"8px 16px 16px", borderTop:"1px solid rgba(82,183,136,0.1)", background:"rgba(0,0,0,0.15)" }}>
              <div style={{ display:"flex", gap:8, alignItems:"flex-end", background:"rgba(255,255,255,0.07)", borderRadius:14, padding:"7px 7px 7px 13px", border:"1px solid rgba(82,183,136,0.18)" }}>
                <button onClick={() => fileRef.current?.click()} title="Subir ticket o foto de nevera/despensa" style={{ width:34, height:34, borderRadius:9, border:"1px solid rgba(82,183,136,0.28)", background:"rgba(82,183,136,0.1)", color:"#74c69d", fontSize:16, cursor:"pointer", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>📎</button>
                <input ref={fileRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handleFileChange} />
                <textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();} }}
                  placeholder={pendingImage ? "Añade texto a la imagen (opcional)..." : "Escribe tu mensaje..."}
                  rows={1} disabled={loading}
                  style={{ flex:1, background:"transparent", border:"none", color:"#d8f3dc", fontSize:14, lineHeight:1.5, paddingTop:5, maxHeight:80, overflowY:"auto" }} />
                <button onClick={() => sendMessage()} disabled={loading||(!input.trim()&&!pendingImage)} style={{ width:34, height:34, borderRadius:9, border:"none", background:(!loading&&(input.trim()||pendingImage))?"linear-gradient(135deg,#2d6a4f,#52b788)":"rgba(82,183,136,0.15)", color:"#fff", fontSize:16, flexShrink:0, cursor:(!loading&&(input.trim()||pendingImage))?"pointer":"default", display:"flex", alignItems:"center", justifyContent:"center" }}>↑</button>
              </div>
              <div style={{ fontSize:10, color:"#52b788", textAlign:"center", marginTop:5 }}>📎 Ticket de compra o foto de nevera · Enter para enviar</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
