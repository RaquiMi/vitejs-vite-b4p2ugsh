import { useState, useEffect, useCallback } from "react";

// ════════════════════════════════════════════════════════════════
//  ⚙️  REEMPLAZÁ CON TUS DATOS DE SUPABASE
// ════════════════════════════════════════════════════════════════
const SUPABASE_URL  = "https://hmhzhkghbrzrbakxildy.supabase.co";
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhtaHpoa2doYnJ6cmJha3hpbGR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY2MjYxOTIsImV4cCI6MjA5MjIwMjE5Mn0.q-8lxc8ACL8U91EhqhPV8u4IVoYJnGyKr7G18_Yej8Y";
const PROF_EMAIL    = "clr.raquelmiccio@gmail.com";
// ════════════════════════════════════════════════════════════════

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap');`;

const C = {
  teal:"#1ABFB5", tealDark:"#0E9990", tealLight:"#D6F5F3", tealBg:"#F0FAFA",
  purple:"#7B52BF", purpleDark:"#5A3A99", purpleLight:"#EDE6FA", purpleBg:"#F7F4FE",
  bg:"#F8F9FC", surface:"#FFFFFF", text:"#1A1A2E", mid:"#6B6B8A", light:"#B0ADBF",
  border:"#E8E4F0",
  grad:"linear-gradient(135deg,#1ABFB5 0%,#7B52BF 100%)",
};

const STATUS = {
  Confirmado:{ bg:"rgba(26,191,181,.13)", color:"#0E9990", dot:"#1ABFB5" },
  Pendiente: { bg:"rgba(123,82,191,.13)", color:"#5A3A99", dot:"#7B52BF" },
  Cancelado: { bg:"rgba(220,80,80,.12)",  color:"#B03030", dot:"#DC5050" },
  Realizado: { bg:"rgba(100,100,120,.10)",color:"#6B6B8A", dot:"#9090A8" },
};

const TYPE_ICONS = {
  "Primera vez":"✦","Sesión individual":"◎","Seguimiento":"↻",
  "Evaluación":"◈","Cierre":"◌","Taller grupal":"❋",
};
const SERVICE_TYPES = Object.keys(TYPE_ICONS);

const MONTHS_S = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
const MONTHS_F = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const DAYS_S   = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];
const DAYS_F   = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"];

const todayISO = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const fmtLabel = iso => { const[,m,day]=iso.split("-"); const dow=new Date(iso+"T12:00:00").getDay(); return `${DAYS_S[dow]} ${parseInt(day)} ${MONTHS_S[parseInt(m)-1]}`; };
const fmtFull  = iso => { const[,m,day]=iso.split("-"); const dow=new Date(iso+"T12:00:00").getDay(); return `${DAYS_F[dow]} ${parseInt(day)} de ${MONTHS_F[parseInt(m)-1]}`; };

const getWeekDates = (offset=0) => {
  const base=new Date(); const dow=base.getDay();
  const mon=new Date(base); mon.setDate(base.getDate()-(dow===0?6:dow-1)+offset*7);
  return Array.from({length:7},(_,i)=>{ const d=new Date(mon); d.setDate(mon.getDate()+i); return d.toISOString().slice(0,10); });
};

const PX=68; const TOTAL=12*PX;
const HOURS=Array.from({length:12},(_,i)=>i+8);
const timeToY=t=>{ const[h,m]=t.split(":").map(Number); return (h-8)*PX+m*(PX/60); };
const endT=t=>{ const h=Number(t.slice(0,2))+1; return `${String(h).padStart(2,"0")}:00`; };
const waLink=(phone,name,date,time,type)=>{ const p=phone?.replace(/\D/g,""); if(!p)return null; const msg=`Hola ${name} 👋\n\nTe recuerdo que tenemos una *${type}* agendada para el ${fmtLabel(date)} a las ${time}hs.\n\n¿Podés confirmar tu asistencia?\n\n¡Hasta pronto! 🌿`; return `https://wa.me/${p}?text=${encodeURIComponent(msg)}`; };

async function sbFetch(path,opts={},token=null){
  const res=await fetch(`${SUPABASE_URL}${path}`,{...opts,headers:{"apikey":SUPABASE_ANON,"Content-Type":"application/json",...(token?{"Authorization":`Bearer ${token}`}:{}),...opts.headers}});
  const text=await res.text(); if(!res.ok)throw new Error(text); return text?JSON.parse(text):null;
}
const API={
  login:(e,p)=>sbFetch("/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email:e,password:p})}),
  appts:{
    list:t=>sbFetch("/rest/v1/appointments?select=*&order=appointment_date.asc,start_time.asc",{},t),
    create:(t,d)=>sbFetch("/rest/v1/appointments",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify(d)},t),
    update:(t,id,d)=>sbFetch(`/rest/v1/appointments?id=eq.${id}`,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify(d)},t),
    remove:(t,id)=>sbFetch(`/rest/v1/appointments?id=eq.${id}`,{method:"DELETE"},t),
  },
  avail:{
    list:t=>sbFetch("/rest/v1/availability_config?select=*&order=day_of_week.asc",{},t),
    upsert:(t,d)=>sbFetch("/rest/v1/availability_config",{method:"POST",headers:{Prefer:"resolution=merge-duplicates,return=representation"},body:JSON.stringify(d)},t),
  },
  blocked:{
    list:t=>sbFetch("/rest/v1/blocked_dates?select=*&order=blocked_date.asc",{},t),
    create:(t,d)=>sbFetch("/rest/v1/blocked_dates",{method:"POST",body:JSON.stringify(d)},t),
    remove:(t,id)=>sbFetch(`/rest/v1/blocked_dates?id=eq.${id}`,{method:"DELETE"},t),
  },
};

// ── Logo SVG (infinito + figura humana, teal+purple) ─────────────
const Logo = ({ size = 56 }) => (
  <img
    src="/logo.jpg"
    alt="Sentirte"
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      objectFit: "cover",
      display: "block",
    }}
  />
);

const blankForm=(date=todayISO())=>({patient_name:"",patient_email:"",patient_phone:"",service_type:"Sesión individual",appointment_date:date,start_time:"",status:"Confirmado",notes:""});

export default function App(){
  const[token,setToken]=useState(null);
  const[loginErr,setLoginErr]=useState("");
  const[loginLoad,setLoginLoad]=useState(false);
  const[emailInp,setEmailInp]=useState("");
  const[pwInp,setPwInp]=useState("");
  const[tab,setTab]=useState("agenda");
  const[appts,setAppts]=useState([]);
  const[avail,setAvail]=useState([]);
  const[blocked,setBlocked]=useState([]);
  const[mode,setMode]=useState("semana");
  const[weekOff,setWeekOff]=useState(0);
  const[selDay,setSelDay]=useState(todayISO());
  const[hov,setHov]=useState(null);
  const[modal,setModal]=useState(null);
  const[selAppt,setSelAppt]=useState(null);
  const[step,setStep]=useState(1);
  const[form,setForm]=useState(blankForm());
  const[saving,setSaving]=useState(false);
  const[confirmDel,setConfirmDel]=useState(false);
  const[blockInp,setBlockInp]=useState("");

  const TODAY=todayISO();
  const weekDates=getWeekDates(weekOff);

  const load=useCallback(async t=>{
    try{const[a,av,b]=await Promise.all([API.appts.list(t),API.avail.list(t),API.blocked.list(t)]);setAppts(a||[]);setAvail(av||[]);setBlocked(b||[]);}
    catch(e){console.error(e);}
  },[]);

  const handleLogin=async()=>{
    setLoginErr("");setLoginLoad(true);
    try{
      if(emailInp.trim().toLowerCase()!==PROF_EMAIL.toLowerCase()){setLoginErr("Acceso no autorizado.");setLoginLoad(false);return;}
      const data=await API.login(emailInp.trim(),pwInp);
      setToken(data.access_token);await load(data.access_token);
    }catch{setLoginErr("Email o contraseña incorrectos.");}
    finally{setLoginLoad(false);}
  };

  const byDate={};
  appts.forEach(a=>{if(!byDate[a.appointment_date])byDate[a.appointment_date]=[];byDate[a.appointment_date].push(a);});
  const dayAppts=(byDate[selDay]||[]).sort((a,b)=>a.start_time.localeCompare(b.start_time));
  const blockedSet=new Set(blocked.map(b=>b.blocked_date));

  const getSlots=(date,excId=null)=>{
    const dow=new Date(date+"T12:00:00").getDay();
    const cfg=avail.find(a=>a.day_of_week===dow&&a.is_active);
    if(!cfg||blockedSet.has(date))return[];
    const sh=Number(cfg.start_time.slice(0,2)),eh=Number(cfg.end_time.slice(0,2));
    const slots=[];
    for(let h=sh;h<eh;h++){
      const t=`${String(h).padStart(2,"0")}:00`;
      const taken=appts.some(a=>a.appointment_date===date&&a.start_time.slice(0,5)===t&&a.status!=="Cancelado"&&a.id!==excId);
      if(!taken)slots.push(t);
    }
    return slots;
  };

  const saveAppt=async()=>{
    if(!form.patient_name||!form.appointment_date||!form.start_time)return;
    setSaving(true);
    try{
      const p={patient_name:form.patient_name.trim(),patient_email:form.patient_email||null,patient_phone:form.patient_phone||null,service_type:form.service_type,appointment_date:form.appointment_date,start_time:form.start_time+":00",status:form.status,notes:form.notes||null};
      if(modal==="edit")await API.appts.update(token,selAppt.id,p);
      else await API.appts.create(token,p);
      await load(token);setModal(null);
    }catch(e){console.error(e);}finally{setSaving(false);}
  };

  const deleteAppt=async()=>{
    try{await API.appts.remove(token,selAppt.id);await load(token);setModal(null);}
    catch(e){console.error(e);}
  };

  const inp={width:"100%",background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:10,padding:"11px 14px",fontSize:13,color:C.text,outline:"none",marginBottom:10,display:"block",fontFamily:"'DM Sans',sans-serif"};
  const btnG=(on)=>({background:on?C.grad:C.border,color:on?"#fff":C.light,border:"none",borderRadius:8,padding:"11px 26px",fontSize:13,fontWeight:500,cursor:on?"pointer":"default",fontFamily:"'DM Sans',sans-serif",boxShadow:on?"0 4px 18px rgba(123,82,191,0.28)":"none",transition:"all 0.2s"});

  const slots=getSlots(form.appointment_date,modal==="edit"?selAppt?.id:null);

  // ── LOGIN ─────────────────────────────────────────────────────
  if(!token) return(
    <div style={{fontFamily:"'DM Sans',sans-serif",background:C.bg,minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",padding:24}}>
      <style>{FONTS}{`*{box-sizing:border-box;margin:0;padding:0}input{font-family:'DM Sans',sans-serif!important}input::placeholder{color:#B0ADBF}@keyframes fu{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}.fu{animation:fu .4s ease both}`}</style>
      <div style={{position:"fixed",top:-80,right:-80,width:280,height:280,borderRadius:"50%",background:"radial-gradient(circle,rgba(26,191,181,0.14),transparent 68%)",pointerEvents:"none"}}/>
      <div style={{position:"fixed",bottom:-60,left:-60,width:240,height:240,borderRadius:"50%",background:"radial-gradient(circle,rgba(123,82,191,0.12),transparent 68%)",pointerEvents:"none"}}/>
      <div className="fu" style={{width:"100%",maxWidth:340,textAlign:"center",position:"relative"}}>
        <div style={{display:"flex",justifyContent:"center",marginBottom:16}}><Logo size={88}/></div>
        <h1 style={{fontFamily:"'Cormorant Garamond',serif",fontSize:42,fontWeight:300,fontStyle:"italic",color:C.text,marginBottom:4}}>Sentirte</h1>
        <p style={{fontSize:11,color:C.light,letterSpacing:"0.2em",textTransform:"uppercase",marginBottom:32}}>Panel Profesional</p>
        {loginErr&&<div style={{background:"rgba(220,80,80,0.08)",borderRadius:10,padding:"10px 16px",marginBottom:16,fontSize:13,color:"#B03030",border:"1px solid rgba(220,80,80,0.18)"}}>{loginErr}</div>}
        <input value={emailInp} onChange={e=>setEmailInp(e.target.value)} placeholder="Email" type="email" style={{...inp,textAlign:"left"}}/>
        <input value={pwInp} onChange={e=>setPwInp(e.target.value)} placeholder="Contraseña" type="password" onKeyDown={e=>e.key==="Enter"&&handleLogin()} style={{...inp,textAlign:"left",marginBottom:20}}/>
        <button onClick={handleLogin} disabled={loginLoad} style={{...btnG(true),width:"100%",padding:"13px",fontSize:14}}>{loginLoad?"Ingresando…":"Ingresar"}</button>
        <p style={{fontSize:11,color:C.light,marginTop:18,lineHeight:1.7}}>Acceso exclusivo · Profesional autorizada</p>
      </div>
    </div>
  );

  // ── PANEL ─────────────────────────────────────────────────────
  return(
    <div style={{fontFamily:"'DM Sans',sans-serif",background:C.bg,minHeight:"100vh",color:C.text}}>
      <style>{FONTS}{`
        *{box-sizing:border-box;margin:0;padding:0}
        input,textarea,select{font-family:'DM Sans',sans-serif!important;font-size:13px}
        input::placeholder,textarea::placeholder{color:#B0ADBF}
        textarea{resize:none}
        ::-webkit-scrollbar{width:5px;height:5px}::-webkit-scrollbar-thumb{background:#D0CCE0;border-radius:10px}
        @keyframes su{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}.su{animation:su .3s ease both}
        @keyframes fi{from{opacity:0}to{opacity:1}}.fi{animation:fi .2s ease both}
        .ah{transition:all .15s}.ah:hover{transform:scale(1.01);box-shadow:0 3px 14px rgba(123,82,191,0.18)!important}
        .dh{transition:background .15s}.dh:hover{background:rgba(26,191,181,0.06)!important;cursor:pointer}
        .sl{transition:all .12s;cursor:pointer}.sl:hover{border-color:#1ABFB5!important}
        .tb{transition:all .15s}.tb:hover{opacity:0.8}
      `}</style>

      {/* TOP BAR */}
      <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:"10px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:80,boxShadow:"0 2px 16px rgba(26,191,181,0.07)"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <Logo size={36}/>
          <div>
            <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:21,fontWeight:400,fontStyle:"italic",color:C.text}}>Sentirte</span>
            <span style={{fontSize:10,color:C.light,letterSpacing:"0.14em",textTransform:"uppercase",display:"block",lineHeight:1.2}}>Panel profesional</span>
          </div>
        </div>
        <div style={{display:"flex",gap:2}}>
          {[["agenda","📅 Agenda"],["disponibilidad","🕐 Disponibilidad"]].map(([id,label])=>(
            <button key={id} className="tb" onClick={()=>setTab(id)} style={{background:tab===id?C.tealBg:"transparent",color:tab===id?C.tealDark:C.mid,border:"none",borderRadius:8,padding:"7px 18px",fontSize:12,fontWeight:tab===id?600:400,cursor:"pointer",borderBottom:tab===id?`2px solid ${C.teal}`:"2px solid transparent"}}>{label}</button>
          ))}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:32,height:32,borderRadius:"50%",background:C.grad,display:"flex",alignItems:"center",justifyContent:"center"}}>
            <span style={{fontSize:13,color:"#fff",fontWeight:700}}>R</span>
          </div>
          <button onClick={()=>setToken(null)} className="tb" style={{background:"none",border:"none",cursor:"pointer",color:C.light,fontSize:12,fontFamily:"'DM Sans',sans-serif",padding:"4px 8px",borderRadius:6}}>Salir</button>
        </div>
      </div>

      {/* ═══ TAB AGENDA ═══ */}
      {tab==="agenda"&&(
        <div>
          {/* Controls */}
          <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:"10px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
            {/* Modo */}
            <div style={{display:"flex",background:C.tealBg,borderRadius:7,padding:2}}>
              {[["semana","Semana"],["dia","Día"]].map(([v,l])=>(
                <button key={v} onClick={()=>setMode(v)} style={{padding:"5px 18px",border:"none",borderRadius:6,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontSize:12,fontWeight:500,background:mode===v?C.teal:"transparent",color:mode===v?"#fff":C.mid,transition:"all .15s"}}>{l}</button>
              ))}
            </div>
            {/* Nav */}
            <div style={{display:"flex",gap:6,alignItems:"center"}}>
              <button onClick={()=>mode==="semana"?setWeekOff(w=>w-1):setSelDay(d=>{const dt=new Date(d+"T12:00:00");dt.setDate(dt.getDate()-1);return dt.toISOString().slice(0,10);})}
                style={{background:C.tealBg,border:"none",borderRadius:6,width:30,height:30,cursor:"pointer",fontSize:17,color:C.tealDark,display:"flex",alignItems:"center",justifyContent:"center"}}>‹</button>
              <button onClick={()=>{setWeekOff(0);setSelDay(TODAY);}}
                style={{background:(weekOff===0&&mode==="semana")||(selDay===TODAY&&mode==="dia")?C.teal:C.tealBg,color:(weekOff===0&&mode==="semana")||(selDay===TODAY&&mode==="dia")?"#fff":C.tealDark,border:"none",borderRadius:6,padding:"5px 14px",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif"}}>Hoy</button>
              <button onClick={()=>mode==="semana"?setWeekOff(w=>w+1):setSelDay(d=>{const dt=new Date(d+"T12:00:00");dt.setDate(dt.getDate()+1);return dt.toISOString().slice(0,10);})}
                style={{background:C.tealBg,border:"none",borderRadius:6,width:30,height:30,cursor:"pointer",fontSize:17,color:C.tealDark,display:"flex",alignItems:"center",justifyContent:"center"}}>›</button>
              <span style={{fontSize:15,color:C.text,fontFamily:"'Cormorant Garamond',serif",marginLeft:4}}>
                {mode==="semana"?`${fmtLabel(weekDates[0])} — ${fmtLabel(weekDates[6])}`:fmtFull(selDay)}
              </span>
            </div>
            {/* Leyenda + botón */}
            <div style={{display:"flex",gap:12,alignItems:"center",flexWrap:"wrap"}}>
              {Object.entries(STATUS).map(([s,c])=>(
                <div key={s} style={{display:"flex",alignItems:"center",gap:4}}>
                  <div style={{width:7,height:7,borderRadius:"50%",background:c.dot}}/>
                  <span style={{fontSize:11,color:C.mid}}>{s}</span>
                </div>
              ))}
              <button onClick={()=>{setForm(blankForm(selDay));setStep(1);setModal("new");}}
                style={{background:C.grad,border:"none",borderRadius:8,padding:"7px 16px",color:"#fff",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",boxShadow:"0 3px 14px rgba(123,82,191,0.3)"}}>
                + Nuevo turno
              </button>
            </div>
          </div>

          {/* ─── VISTA SEMANA ─── */}
          {mode==="semana"&&(
            <div style={{padding:"0 24px 32px",overflowX:"auto"}}>
              <div style={{background:C.surface,borderRadius:"0 0 12px 12px",border:`1px solid ${C.border}`,borderTop:"none",overflow:"hidden"}}>
                <div style={{display:"grid",gridTemplateColumns:"52px repeat(7,1fr)",minWidth:720}}>
                  <div style={{borderBottom:`1px solid ${C.border}`}}/>
                  {weekDates.map(date=>{
                    const isT=date===TODAY;const[,m,day]=date.split("-");const dow=new Date(date+"T12:00:00").getDay();
                    const cnt=(byDate[date]||[]).filter(a=>a.status!=="Cancelado").length;
                    return(
                      <div key={date} className="dh" onClick={()=>{setSelDay(date);setMode("dia");}}
                        style={{textAlign:"center",padding:"12px 4px 10px",borderBottom:`2px solid ${isT?C.teal:C.border}`,background:isT?"rgba(26,191,181,0.04)":"transparent"}}>
                        <div style={{fontSize:10,letterSpacing:".1em",textTransform:"uppercase",color:isT?C.teal:C.mid,marginBottom:2}}>{DAYS_S[dow]}</div>
                        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:24,fontWeight:400,color:isT?C.teal:C.text,lineHeight:1}}>{parseInt(day)}</div>
                        <div style={{fontSize:10,color:isT?C.teal:C.light,marginTop:3,fontWeight:500}}>{cnt>0?`${cnt} turno${cnt>1?"s":""}`:"-"}</div>
                      </div>
                    );
                  })}
                  {/* Gutter */}
                  <div style={{position:"relative",height:TOTAL,borderRight:`1px solid ${C.border}`}}>
                    {HOURS.map(h=>(
                      <div key={h} style={{position:"absolute",top:(h-8)*PX,width:"100%",paddingTop:4,paddingRight:6,textAlign:"right"}}>
                        <span style={{fontSize:10,color:C.light}}>{String(h).padStart(2,"0")}:00</span>
                      </div>
                    ))}
                  </div>
                  {/* Columns */}
                  {weekDates.map(date=>{
                    const isT=date===TODAY;const dayA=byDate[date]||[];
                    return(
                      <div key={date} style={{position:"relative",height:TOTAL,borderLeft:`1px solid ${C.border}`,background:isT?"rgba(26,191,181,0.02)":"transparent"}}>
                        {HOURS.map(h=><div key={h} style={{position:"absolute",top:(h-8)*PX,left:0,right:0,borderTop:`1px solid ${C.border}`}}/>)}
                        {isT&&(()=>{const now=new Date();const y=(now.getHours()-8)*PX+now.getMinutes()*(PX/60);return y>0&&y<TOTAL?(<div style={{position:"absolute",top:y,left:0,right:0,borderTop:`2px solid ${C.teal}`,zIndex:4}}><div style={{width:8,height:8,borderRadius:"50%",background:C.teal,marginTop:-5,marginLeft:-4}}/></div>):null;})()}
                        {dayA.map(a=>{
                          const y=timeToY(a.start_time.slice(0,5));const sc=STATUS[a.status]||STATUS.Pendiente;const isH=hov===a.id;
                          const wa=waLink(a.patient_phone,a.patient_name,a.appointment_date,a.start_time.slice(0,5),a.service_type);
                          return(
                            <div key={a.id} className="ah" onMouseEnter={()=>setHov(a.id)} onMouseLeave={()=>setHov(null)}
                              onClick={()=>{setSelAppt(a);setConfirmDel(false);setModal("detail");}}
                              style={{position:"absolute",top:y+2,left:3,right:3,background:sc.bg,borderLeft:`3px solid ${sc.dot}`,borderRadius:"0 5px 5px 0",padding:"4px 7px",cursor:"pointer",zIndex:3,minHeight:30,boxShadow:isH?"0 2px 12px rgba(123,82,191,0.15)":"none"}}>
                              <div style={{fontSize:11,fontWeight:500,color:sc.color,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{a.start_time.slice(0,5)} {TYPE_ICONS[a.service_type]||"◎"} {a.patient_name.split(" ")[0]}</div>
                              {isH&&(<div style={{fontSize:10,color:C.mid,marginTop:2,lineHeight:1.4}}>{a.patient_name}<br/>{a.service_type} · {a.status}{wa&&(<a href={wa} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} style={{display:"block",marginTop:3,color:"#25D366",fontWeight:600,textDecoration:"none"}}>📱 WhatsApp</a>)}</div>)}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ─── VISTA DÍA ─── */}
          {mode==="dia"&&(
            <div style={{padding:"0 24px 32px"}}>
              <div style={{background:C.surface,borderRadius:"0 0 12px 12px",border:`1px solid ${C.border}`,borderTop:"none",overflow:"hidden"}}>
                <div style={{display:"grid",gridTemplateColumns:"52px 1fr"}}>
                  <div style={{position:"relative",height:TOTAL,borderRight:`1px solid ${C.border}`}}>
                    {HOURS.map(h=><div key={h} style={{position:"absolute",top:(h-8)*PX,width:"100%",paddingTop:4,paddingRight:6,textAlign:"right"}}><span style={{fontSize:10,color:C.light}}>{String(h).padStart(2,"0")}:00</span></div>)}
                  </div>
                  <div style={{position:"relative",height:TOTAL}}>
                    {HOURS.map(h=><div key={h} style={{position:"absolute",top:(h-8)*PX,left:0,right:0,borderTop:`1px solid ${C.border}`}}/>)}
                    {selDay===TODAY&&(()=>{const now=new Date();const y=(now.getHours()-8)*PX+now.getMinutes()*(PX/60);return y>0&&y<TOTAL?(<div style={{position:"absolute",top:y,left:0,right:0,borderTop:`2px solid ${C.teal}`,zIndex:4}}><div style={{width:8,height:8,borderRadius:"50%",background:C.teal,marginTop:-5,marginLeft:-4}}/></div>):null;})()}
                    {dayAppts.length===0&&(<div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"100%",color:C.light,fontSize:13,fontStyle:"italic",flexDirection:"column",gap:8}}><span style={{fontSize:28,opacity:0.3}}>◎</span>Sin turnos para este día</div>)}
                    {dayAppts.map(a=>{
                      const y=timeToY(a.start_time.slice(0,5));const sc=STATUS[a.status]||STATUS.Pendiente;
                      const wa=waLink(a.patient_phone,a.patient_name,a.appointment_date,a.start_time.slice(0,5),a.service_type);
                      return(
                        <div key={a.id} className="ah" onClick={()=>{setSelAppt(a);setConfirmDel(false);setModal("detail");}}
                          style={{position:"absolute",top:y+2,left:12,right:12,background:sc.bg,borderLeft:`4px solid ${sc.dot}`,borderRadius:"0 9px 9px 0",padding:"10px 14px",minHeight:58,zIndex:3,cursor:"pointer",boxShadow:"0 1px 10px rgba(123,82,191,0.07)"}}>
                          <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:10}}>
                            <div>
                              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3}}>
                                <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,fontWeight:400,color:C.text}}>{a.patient_name}</span>
                                <span style={{fontSize:11,fontWeight:500,color:sc.color,background:sc.bg,padding:"2px 9px",borderRadius:20,border:`1px solid ${sc.dot}44`}}>{a.status}</span>
                              </div>
                              <div style={{fontSize:12,color:C.mid}}>{a.start_time.slice(0,5)} – {endT(a.start_time.slice(0,5))} hs · {TYPE_ICONS[a.service_type]||"◎"} {a.service_type}</div>
                              {a.patient_phone&&<div style={{fontSize:11,color:C.light,marginTop:3}}>📞 {a.patient_phone}</div>}
                            </div>
                            {wa&&(<a href={wa} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} style={{flexShrink:0,background:"#25D366",color:"#fff",padding:"5px 12px",borderRadius:6,fontSize:12,fontWeight:500,textDecoration:"none",boxShadow:"0 2px 8px rgba(37,211,102,0.3)"}}>📱 WA</a>)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB DISPONIBILIDAD ═══ */}
      {tab==="disponibilidad"&&(
        <div style={{padding:"24px",maxWidth:540}}>
          <h2 style={{fontFamily:"'Cormorant Garamond',serif",fontSize:26,fontStyle:"italic",color:C.text,marginBottom:4}}>Disponibilidad</h2>
          <p style={{fontSize:12,color:C.mid,marginBottom:22}}>Días y horarios de atención · Fechas bloqueadas</p>
          {[1,2,3,4,5,6,0].map(dow=>{
            const cfg=avail.find(a=>a.day_of_week===dow);const isOn=cfg?.is_active??false;
            return(
              <div key={dow} style={{background:C.surface,borderRadius:12,padding:"14px 18px",marginBottom:10,border:`1.5px solid ${isOn?C.tealLight:C.border}`,opacity:isOn?1:0.6,transition:"all .2s"}}>
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:36,height:36,borderRadius:9,background:isOn?C.tealLight:C.bg,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                    <span style={{fontSize:11,fontWeight:700,color:isOn?C.tealDark:C.light}}>{DAYS_S[dow]}</span>
                  </div>
                  <div style={{flex:1}}>
                    <p style={{fontSize:14,fontWeight:500,color:isOn?C.text:C.light}}>{DAYS_F[dow]}</p>
                    {isOn&&cfg&&(<div style={{display:"flex",gap:8,alignItems:"center",marginTop:5}}>
                      <input type="time" value={cfg.start_time.slice(0,5)} onChange={async e=>{try{await API.avail.upsert(token,{...cfg,start_time:e.target.value});await load(token);}catch(err){console.error(err);}}} style={{...inp,margin:0,padding:"5px 8px",width:"auto",fontSize:12}}/>
                      <span style={{fontSize:12,color:C.mid}}>→</span>
                      <input type="time" value={cfg.end_time.slice(0,5)} onChange={async e=>{try{await API.avail.upsert(token,{...cfg,end_time:e.target.value});await load(token);}catch(err){console.error(err);}}} style={{...inp,margin:0,padding:"5px 8px",width:"auto",fontSize:12}}/>
                    </div>)}
                  </div>
                  <div onClick={async()=>{try{if(cfg)await API.avail.upsert(token,{...cfg,is_active:!isOn});else await API.avail.upsert(token,{day_of_week:dow,start_time:"09:00",end_time:"19:00",is_active:true});await load(token);}catch(e){console.error(e);}}}
                    style={{width:46,height:26,borderRadius:13,background:isOn?C.teal:C.border,cursor:"pointer",position:"relative",transition:"all .25s",flexShrink:0}}>
                    <div style={{width:20,height:20,borderRadius:"50%",background:"#fff",position:"absolute",top:3,left:isOn?23:3,transition:"left .25s",boxShadow:"0 1px 4px rgba(0,0,0,0.15)"}}/>
                  </div>
                </div>
              </div>
            );
          })}
          <h3 style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontStyle:"italic",color:C.text,margin:"28px 0 14px"}}>Días bloqueados</h3>
          <div style={{display:"flex",gap:8,marginBottom:12}}>
            <input type="date" value={blockInp} min={TODAY} onChange={e=>setBlockInp(e.target.value)} style={{...inp,margin:0,flex:1}}/>
            <button onClick={async()=>{if(!blockInp)return;try{await API.blocked.create(token,{blocked_date:blockInp});await load(token);setBlockInp("");}catch(e){console.error(e);}}}
              style={{background:C.grad,border:"none",borderRadius:9,padding:"0 18px",color:"#fff",cursor:"pointer",fontSize:13,fontWeight:500,fontFamily:"'DM Sans',sans-serif",whiteSpace:"nowrap",boxShadow:"0 3px 12px rgba(123,82,191,0.25)"}}>Bloquear</button>
          </div>
          {blocked.length===0?<p style={{fontSize:12,color:C.light,textAlign:"center",padding:"14px 0",fontStyle:"italic"}}>Sin días bloqueados</p>
            :blocked.map(b=>(
              <div key={b.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",background:"rgba(220,80,80,0.06)",borderRadius:10,padding:"11px 16px",marginBottom:8,border:"1px solid rgba(220,80,80,0.14)"}}>
                <p style={{fontSize:13,color:"#B03030",fontWeight:500}}>{fmtLabel(b.blocked_date)}</p>
                <button onClick={async()=>{try{await API.blocked.remove(token,b.id);await load(token);}catch(e){console.error(e);}}} style={{background:"none",border:"none",cursor:"pointer",color:"#B03030",fontSize:20,padding:4,display:"flex",alignItems:"center"}}>×</button>
              </div>
            ))
          }
        </div>
      )}

      {/* ═══ MODAL NUEVO/EDITAR ═══ */}
      {(modal==="new"||modal==="edit")&&(
        <div className="fi" style={{position:"fixed",inset:0,background:"rgba(26,26,46,0.55)",zIndex:300,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div className="su" style={{background:C.bg,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:460,maxHeight:"90vh",overflowY:"auto",padding:"22px 22px 44px"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
              <p style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontStyle:"italic",color:C.text}}>{modal==="new"?"Nueva cita":"Editar cita"}</p>
              <button onClick={()=>setModal(null)} style={{background:C.border,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:18,color:C.mid,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
            </div>
            <div style={{display:"flex",gap:6,marginBottom:22}}>{[1,2].map(n=><div key={n} style={{flex:1,height:4,borderRadius:2,background:n<=step?C.grad:C.border,transition:"all .3s"}}/>)}</div>
            {step===1&&(<>
              <label style={{fontSize:10,letterSpacing:"0.18em",textTransform:"uppercase",color:C.light,display:"block",marginBottom:6}}>Fecha</label>
              <input type="date" value={form.appointment_date} min={TODAY} onChange={e=>setForm(f=>({...f,appointment_date:e.target.value,start_time:""}))} style={inp}/>
              <label style={{fontSize:10,letterSpacing:"0.18em",textTransform:"uppercase",color:C.light,display:"block",marginBottom:8}}>Horario (turnos de 1 hora)</label>
              {!form.appointment_date?<p style={{fontSize:12,color:C.light,marginBottom:14}}>Seleccioná una fecha primero</p>
                :slots.length===0?<div style={{background:C.purpleLight,borderRadius:10,padding:"11px 16px",marginBottom:14,fontSize:12,color:C.purpleDark,border:`1px solid ${C.purpleLight}`}}>Sin horarios disponibles para este día</div>
                :<div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6,marginBottom:14}}>
                  {slots.map(t=><div key={t} className="sl" onClick={()=>setForm(f=>({...f,start_time:t}))} style={{textAlign:"center",padding:"9px 4px",borderRadius:9,fontSize:13,border:`2px solid ${form.start_time===t?C.teal:C.border}`,background:form.start_time===t?C.tealLight:"#fff",color:form.start_time===t?C.tealDark:C.text,fontWeight:form.start_time===t?600:400}}>{t}</div>)}
                </div>}
              <label style={{fontSize:10,letterSpacing:"0.18em",textTransform:"uppercase",color:C.light,display:"block",marginBottom:8}}>Tipo de sesión</label>
              <div style={{display:"flex",flexDirection:"column",gap:7,marginBottom:22}}>
                {SERVICE_TYPES.map(s=><div key={s} className="sl" onClick={()=>setForm(f=>({...f,service_type:s}))} style={{padding:"11px 14px",borderRadius:10,border:`2px solid ${form.service_type===s?C.teal:C.border}`,background:form.service_type===s?C.tealLight:"#fff",display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:16}}>{TYPE_ICONS[s]}</span><p style={{fontSize:13,color:form.service_type===s?C.tealDark:C.text,fontWeight:form.service_type===s?600:400,flex:1}}>{s}</p>{form.service_type===s&&<span style={{color:C.teal}}>✓</span>}</div>)}
              </div>
              <button onClick={()=>form.appointment_date&&form.start_time&&setStep(2)} style={{...btnG(!!(form.appointment_date&&form.start_time)),width:"100%",padding:"13px"}}>Continuar →</button>
            </>)}
            {step===2&&(<>
              <div style={{background:C.tealLight,borderRadius:11,padding:"12px 16px",marginBottom:18,display:"flex",gap:10,alignItems:"center"}}>
                <span style={{fontSize:20}}>{TYPE_ICONS[form.service_type]}</span>
                <div><p style={{fontSize:13,fontWeight:600,color:C.tealDark}}>{fmtLabel(form.appointment_date)} · {form.start_time} – {endT(form.start_time)} hs</p><p style={{fontSize:11,color:C.tealDark,opacity:.8}}>{form.service_type}</p></div>
              </div>
              <label style={{fontSize:10,letterSpacing:"0.18em",textTransform:"uppercase",color:C.light,display:"block",marginBottom:6}}>Nombre del paciente *</label>
              <input value={form.patient_name} onChange={e=>setForm(f=>({...f,patient_name:e.target.value}))} placeholder="Nombre y apellido" style={inp}/>
              <label style={{fontSize:10,letterSpacing:"0.18em",textTransform:"uppercase",color:C.light,display:"block",marginBottom:6}}>Teléfono / WhatsApp</label>
              <input value={form.patient_phone} onChange={e=>setForm(f=>({...f,patient_phone:e.target.value}))} placeholder="+54 9 11 0000-0000" type="tel" style={inp}/>
              <label style={{fontSize:10,letterSpacing:"0.18em",textTransform:"uppercase",color:C.light,display:"block",marginBottom:6}}>Email</label>
              <input value={form.patient_email} onChange={e=>setForm(f=>({...f,patient_email:e.target.value}))} placeholder="email@ejemplo.com" type="email" style={inp}/>
              <label style={{fontSize:10,letterSpacing:"0.18em",textTransform:"uppercase",color:C.light,display:"block",marginBottom:8}}>Estado</label>
              <div style={{display:"flex",gap:7,marginBottom:14}}>
                {Object.entries(STATUS).map(([k,v])=><div key={k} className="sl" onClick={()=>setForm(f=>({...f,status:k}))} style={{flex:1,textAlign:"center",padding:"9px 4px",borderRadius:9,fontSize:11,border:`2px solid ${form.status===k?v.dot:C.border}`,background:form.status===k?v.bg:"transparent",color:form.status===k?v.color:C.mid,fontWeight:form.status===k?600:400}}>{k}</div>)}
              </div>
              <label style={{fontSize:10,letterSpacing:"0.18em",textTransform:"uppercase",color:C.light,display:"block",marginBottom:6}}>Notas</label>
              <textarea value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} placeholder="Observaciones opcionales…" rows={3} style={inp}/>
              <div style={{display:"flex",gap:9,marginTop:6}}>
                <button onClick={()=>setStep(1)} style={{...btnG(false),padding:"12px 18px"}}>← Volver</button>
                <button onClick={saveAppt} disabled={!form.patient_name||saving} style={{...btnG(!!form.patient_name),flex:1,padding:"12px"}}>{saving?"Guardando…":"Guardar turno"}</button>
              </div>
            </>)}
          </div>
        </div>
      )}

      {/* ═══ MODAL DETALLE ═══ */}
      {modal==="detail"&&selAppt&&(
        <div className="fi" style={{position:"fixed",inset:0,background:"rgba(26,26,46,0.55)",zIndex:300,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div className="su" style={{background:C.bg,borderRadius:"20px 20px 0 0",width:"100%",maxWidth:460,padding:"22px 22px 44px"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
              <p style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontStyle:"italic",color:C.text}}>Detalle del turno</p>
              <button onClick={()=>{setModal(null);setConfirmDel(false);}} style={{background:C.border,border:"none",borderRadius:"50%",width:32,height:32,cursor:"pointer",fontSize:18,color:C.mid,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
            </div>
            {(()=>{const sc=STATUS[selAppt.status]||STATUS.Pendiente;return(<div style={{display:"inline-flex",alignItems:"center",gap:6,background:sc.bg,borderRadius:20,padding:"5px 14px",marginBottom:18}}><div style={{width:7,height:7,borderRadius:"50%",background:sc.dot}}/><p style={{fontSize:12,color:sc.color,fontWeight:600}}>{selAppt.status}</p></div>);})()}
            {[
              {label:"Paciente",val:selAppt.patient_name,icon:"👤"},
              {label:"Horario",val:`${fmtFull(selAppt.appointment_date)} · ${selAppt.start_time.slice(0,5)} – ${endT(selAppt.start_time.slice(0,5))} hs`,icon:"🕐"},
              {label:"Tipo",val:`${TYPE_ICONS[selAppt.service_type]||"◎"} ${selAppt.service_type}`,icon:null},
              ...(selAppt.patient_phone?[{label:"Teléfono",val:selAppt.patient_phone,icon:"📱"}]:[]),
              ...(selAppt.patient_email?[{label:"Email",val:selAppt.patient_email,icon:"✉️"}]:[]),
              ...(selAppt.notes?[{label:"Notas",val:selAppt.notes,icon:"📝"}]:[]),
            ].map((r,i)=>(
              <div key={i} style={{display:"flex",gap:12,alignItems:"flex-start",marginBottom:12}}>
                <span style={{fontSize:14,marginTop:1,flexShrink:0}}>{r.icon}</span>
                <div><p style={{fontSize:10,color:C.light,letterSpacing:"0.14em",textTransform:"uppercase",marginBottom:2}}>{r.label}</p><p style={{fontSize:14,color:C.text}}>{r.val}</p></div>
              </div>
            ))}
            {waLink(selAppt.patient_phone,selAppt.patient_name,selAppt.appointment_date,selAppt.start_time.slice(0,5),selAppt.service_type)&&(
              <a href={waLink(selAppt.patient_phone,selAppt.patient_name,selAppt.appointment_date,selAppt.start_time.slice(0,5),selAppt.service_type)} target="_blank" rel="noreferrer"
                style={{display:"block",background:"rgba(37,211,102,0.1)",border:"1px solid rgba(37,211,102,0.3)",borderRadius:10,padding:"10px 16px",textAlign:"center",color:"#1A9940",fontWeight:600,fontSize:13,textDecoration:"none",marginBottom:16,fontFamily:"'DM Sans',sans-serif"}}>
                📱 Enviar recordatorio por WhatsApp
              </a>
            )}
            <div style={{height:1,background:C.border,margin:"14px 0"}}/>
            {!confirmDel?(
              <div style={{display:"flex",gap:9}}>
                <button onClick={()=>setConfirmDel(true)} style={{background:"rgba(220,80,80,0.08)",border:"1px solid rgba(220,80,80,0.18)",borderRadius:9,padding:"11px 14px",cursor:"pointer",color:"#B03030",display:"flex",alignItems:"center",gap:6,fontSize:13,fontWeight:500,fontFamily:"'DM Sans',sans-serif"}}>🗑 Eliminar</button>
                <button onClick={()=>{setForm({patient_name:selAppt.patient_name||"",patient_email:selAppt.patient_email||"",patient_phone:selAppt.patient_phone||"",service_type:selAppt.service_type||"Sesión individual",appointment_date:selAppt.appointment_date,start_time:selAppt.start_time.slice(0,5),status:selAppt.status||"Confirmado",notes:selAppt.notes||""});setStep(1);setModal("edit");}}
                  style={{flex:1,background:C.tealLight,border:"none",borderRadius:9,padding:"11px",cursor:"pointer",color:C.tealDark,display:"flex",alignItems:"center",justifyContent:"center",gap:6,fontSize:13,fontWeight:500,fontFamily:"'DM Sans',sans-serif"}}>✏️ Editar turno</button>
              </div>
            ):(
              <div style={{background:"rgba(220,80,80,0.06)",borderRadius:11,padding:"14px 16px",border:"1px solid rgba(220,80,80,0.14)"}}>
                <p style={{fontSize:13,color:"#B03030",marginBottom:12,fontWeight:500}}>¿Confirmar eliminación?</p>
                <div style={{display:"flex",gap:9}}>
                  <button onClick={()=>setConfirmDel(false)} style={{flex:1,background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,padding:"10px",cursor:"pointer",fontSize:13,color:C.mid,fontFamily:"'DM Sans',sans-serif"}}>Cancelar</button>
                  <button onClick={deleteAppt} style={{flex:1,background:"#DC5050",border:"none",borderRadius:8,padding:"10px",cursor:"pointer",fontSize:13,color:"#fff",fontWeight:600,fontFamily:"'DM Sans',sans-serif"}}>Sí, eliminar</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

