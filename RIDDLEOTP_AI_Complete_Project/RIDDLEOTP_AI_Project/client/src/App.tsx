import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, ArrowUpRight, AudioLines, Check, ChevronRight, CircleHelp, Fingerprint, Gauge, LockKeyhole, Menu, RefreshCw, ShieldCheck, Sparkles, Terminal, Zap } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const API = '/api';
type EventItem = { type: string; at: string; detail?: string };
const riddles: Record<string,string[]> = {
  welcome: ['A gate awaits, a secret sleeps. What tiny code the messenger keeps?'],
  sent: ['A silver bird has crossed the night. Which six small stars arrived in flight?'],
  rhythm: ['Four beats awaken the sleeping core. Can your fingertips open the door?'],
  waiting: ['I move without feet and count every chime. What asks you to wait a little time?'],
  success: ['The lock has smiled, the stars align. Which secret now is yours to find?'],
  error: ['The key met the lock, yet would not stay. Which digit wandered away?'],
  security: ['I count each knock and guard each gate. Who keeps the watch while you await?']
};
function riddle(kind:string){const a=riddles[kind]||riddles.welcome;return a[Math.floor(Math.random()*a.length)]}
async function request(path:string, body?:unknown){
  const res = await fetch(API+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  const data = await res.json(); if(!res.ok) throw new Error(data.error||'The riddle has no answer yet.'); return data;
}
export default function App(){
  const [page,setPage]=useState('home'),[phone,setPhone]=useState(''),[session,setSession]=useState(''),[otp,setOtp]=useState(''),[demoOtp,setDemoOtp]=useState(''),[challenge,setChallenge]=useState<any>(null);
  const [taps,setTaps]=useState<number[]>([]),[progress,setProgress]=useState(0),[message,setMessage]=useState(riddle('welcome')),[verified,setVerified]=useState(false),[busy,setBusy]=useState(false),[events,setEvents]=useState<EventItem[]>([]),[analytics,setAnalytics]=useState<any>(null),[error,setError]=useState('');
  const [mode,setMode]=useState('classic');
  const percent=Math.min(100,progress);
  const chartData=useMemo(()=>analytics?.timeline||[],[analytics]);
  useEffect(()=>{loadAnalytics();const id=setInterval(loadAnalytics,5000);return()=>clearInterval(id)},[]);
  async function loadAnalytics(){try{setAnalytics(await request('/analytics'))}catch{}}
  function fail(e:any){setError(e.message||'Something slipped between the stars.');setMessage(riddle('error'))}
  async function start(){
    setError(''); if(!/^\d{10}$/.test(phone)){setError('A ten-digit path is needed to reach the messenger.');setMessage(riddle('error'));return}
    setBusy(true);try{const d=await request('/auth/start',{phone});setSession(d.sessionId);setDemoOtp(d.demoOtp||'');setMessage(riddle('sent'));setPage('auth');setEvents(v=>[{type:'INITIAL OTP ISSUED',at:new Date().toLocaleTimeString()},...v]);loadAnalytics()}catch(e){fail(e)}finally{setBusy(false)}
  }
  async function beginChallenge(){
    if(!session)return;setError('');setTaps([]);setProgress(0);setBusy(true);
    try{const d=await request('/rhythm/challenge',{sessionId:session,mode});setChallenge(d);setMessage(riddle('rhythm'))}catch(e){fail(e)}finally{setBusy(false)}
  }
  async function tap(){
    if(!challenge||busy||percent>=100)return;
    const next=[...taps,Date.now()];setTaps(next);setProgress(Math.min(100,next.length*25));
    if(navigator.vibrate)navigator.vibrate(18);
    if(next.length===4){
      setBusy(true);
      try{
        const d=await request('/rhythm/resend',{sessionId:session,challengeId:challenge.challengeId,taps:next.map((t,i)=>t-(next[0]||t))});
        setMessage(d.riddle||riddle('sent'));setDemoOtp(d.demoOtp||demoOtp);setEvents(v=>[{type:'RHYTHM RESEND APPROVED',at:new Date().toLocaleTimeString()},...v]);setChallenge(null);loadAnalytics();
      }catch(e){fail(e);setProgress(75)}finally{setBusy(false)}
    }else setMessage(riddle('rhythm'));
  }
  async function verify(){
    setError('');setBusy(true);try{await request('/auth/verify',{sessionId:session,otp});setVerified(true);setMessage(riddle('success'));setPage('success');setEvents(v=>[{type:'OTP VERIFIED',at:new Date().toLocaleTimeString()},...v]);loadAnalytics()}catch(e){fail(e)}finally{setBusy(false)}
  }
  function reset(){setTaps([]);setProgress(0);setChallenge(null);setMessage(riddle('rhythm'))}
  const nav=[['home','Overview'],['auth','Authentication'],['lab','Rhythm Lab'],['analytics','Live Analytics'],['history','Activity Log'],['about','Innovation']];
  return <div className="app-shell">
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/><div className="grid-bg"/>
    <header className="topbar">
      <button className="brand" onClick={()=>setPage('home')}><span className="brand-mark"><Fingerprint size={23}/></span><span>RIDDLE<span className="cyan">OTP</span><small>INTELLIGENCE SYSTEM</small></span></button>
      <nav>{nav.map(([id,label])=><button key={id} className={page===id?'nav-active':''} onClick={()=>setPage(id)}>{label}</button>)}</nav>
      <div className="top-status"><i/> SYSTEM ONLINE <span className="status-divider"/> <span className="version">DEMO / v1.0</span></div>
    </header>
    <main>
      <AnimatePresence mode="wait">
      {page==='home'&&<motion.section key="home" className="hero page" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-10}}>
        <div className="hero-copy"><div className="eyebrow"><Sparkles size={14}/> A NEW KIND OF AUTHENTICATION</div>
          <h1>THE SECRET DOESN'T<br/>OPEN WITH A <span>CLICK.</span><br/><em>IT OPENS WITH A RHYTHM.</em></h1>
          <p>Four beats. One secret. Infinite possibilities. Meet a playful authentication experience where your rhythm unlocks the next message.</p>
          <div className="hero-actions"><button className="primary" onClick={()=>setPage('auth')}>Enter the experience <ArrowUpRight size={17}/></button><button className="secondary" onClick={()=>setPage('about')}>Explore the innovation <ChevronRight size={16}/></button></div>
          <div className="hero-proof"><span><ShieldCheck size={15}/> SERVER-VALIDATED CHALLENGE</span><span><Activity size={15}/> LIVE EVENT METRICS</span></div>
        </div>
        <div className="hero-visual"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/><motion.div className="core" animate={{rotate:360}} transition={{duration:34,repeat:Infinity,ease:'linear'}}><div className="core-inner"><Fingerprint size={82}/><span>R / AI</span></div></motion.div><div className="float-tag tag-one"><span className="dot"/> RHYTHM ENGINE <b>ACTIVE</b></div><div className="float-tag tag-two"><AudioLines size={16}/> SIGNAL DETECTED</div><div className="float-tag tag-three"><LockKeyhole size={15}/> ENCRYPTED SESSION</div></div>
        <div className="hero-bottom"><div><b>01</b><span>RHYTHM<br/>INTELLIGENCE</span></div><div><b>02</b><span>RIDDLE<br/>COMMUNICATION</span></div><div><b>03</b><span>SECURITY-FIRST<br/>DEMO FLOW</span></div><div className="scroll-hint">SCROLL TO EXPLORE <span>↓</span></div></div>
      </motion.section>}
      {page==='auth'&&<motion.section key="auth" className="page" initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} exit={{opacity:0}}>
        <div className="section-heading"><div><div className="eyebrow"><LockKeyhole size={14}/> AUTHENTICATION COMMAND CENTER</div><h2>Unlock the <span>sequence.</span></h2><p>Every beat brings the secret closer. The ordinary button is only a decoy.</p></div><div className="live-pill"><i/> LIVE SESSION</div></div>
        <div className="dashboard-grid">
          <aside className="panel side-panel"><div className="panel-label">SECURITY INTELLIGENCE <ShieldCheck size={16}/></div><div className="security-score"><div className="score-ring"><b>98</b><small>/100</small></div><div><b>GUARDIAN STATUS</b><span className="green">● NOMINAL</span></div></div><div className="mini-stat"><span>SESSION STATE</span><b>{verified?'VERIFIED':session?'ACTIVE':'STANDBY'}</b></div><div className="mini-stat"><span>OTP REQUESTS</span><b>{analytics?.totalRequests??0}</b></div><div className="mini-stat"><span>FAILED ATTEMPTS</span><b>{analytics?.failedAttempts??0}</b></div><div className="side-note"><ShieldCheck size={18}/><span>Server-side challenge validation is enabled for this demo.</span></div></aside>
          <section className="panel main-panel">
            <div className="panel-label">RHYTHM AUTHENTICATION CORE <span className="live-dot"/></div>
            {!session?<div className="start-form"><div className="form-icon"><LockKeyhole size={27}/></div><h3>Initialize your session</h3><p>Where should the secret messenger travel?</p><label>DEMO MOBILE NUMBER</label><input value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,'').slice(0,10))} placeholder="Enter 10-digit number" inputMode="numeric"/><button className="primary full" disabled={busy} onClick={start}>{busy?'INITIALIZING...':'SEND INITIAL DEMO OTP'} <ChevronRight size={17}/></button><div className="hint">DEMO MODE · No SMS is sent</div></div>:
            <><div className="otp-state"><span className="state-chip"><i/> {verified?'VERIFIED':'OTP CHALLENGE ACTIVE'}</span><span className="mono">SESSION {session.slice(0,8).toUpperCase()}</span></div>
              <div className="rhythm-stage"><div className="ring-wrap"><svg viewBox="0 0 220 220"><circle className="ring-track" cx="110" cy="110" r="94"/><circle className="ring-progress" cx="110" cy="110" r="94" style={{strokeDasharray:590,strokeDashoffset:590-(590*percent/100)}}/></svg><motion.button whileTap={{scale:.94}} className="tap-core" onClick={tap} disabled={!challenge||busy||percent>=100}><motion.div className="tap-orb" animate={{scale:[1,1.05,1]}} transition={{duration:2,repeat:Infinity}}><Fingerprint size={48}/></motion.div><b>{percent}%</b><small>{challenge?'TAP TO BUILD':'AWAITING RHYTHM'}</small></motion.button></div><div className="tap-meta"><div><b>{taps.length}<small>/4</small></b><span>BEATS CAPTURED</span></div><div><b>{percent}%</b><span>RHYTHM VALUE</span></div><div><b>{mode.toUpperCase()}</b><span>ACTIVE MODE</span></div></div></div>
              <div className="mode-row"><label>RHYTHM PROFILE</label><select value={mode} onChange={e=>{setMode(e.target.value);reset()}}><option value="classic">Classic · 4 beats</option><option value="rapid">Rapid · 4 beats</option><option value="custom">Custom · 4 beats</option></select></div>
              <div className="waveform">{Array.from({length:28},(_,i)=><i key={i} style={{height:`${12+((taps[i%Math.max(1,taps.length)]||i*17)%40)}px`,opacity:i<taps.length*7?1:.24}}/>)}</div>
              <div className="rhythm-actions"><button className="secondary" onClick={beginChallenge} disabled={busy}>{challenge?'NEW CHALLENGE':'ARM RHYTHM ENGINE'} <Zap size={15}/></button><button className="ghost" onClick={reset}>RESET</button></div>
              <div className="otp-box"><div><label>VERIFICATION CODE</label><span className="demo-label">DEMO OTP: {demoOtp||'—'}</span></div><input value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="6-digit code" inputMode="numeric"/><button className="primary" onClick={verify} disabled={busy||otp.length!==6}>VERIFY <Check size={15}/></button></div>
              <div className="resend-row"><div><b>CONVENTIONAL RESEND</b><small>Intentionally inactive by challenge design</small></div><button className="disabled-resend" disabled aria-disabled="true"><RefreshCw size={14}/> RESEND OTP</button></div>
            </>}
            <div className="riddle-banner"><div className="riddle-icon"><CircleHelp size={19}/></div><div><span>RIDDLE INTELLIGENCE · TRANSMISSION</span><p>{message}</p></div><Sparkles size={16}/></div>
            {error&&<div className="error-line">{error}</div>}
          </section>
          <aside className="panel side-panel riddle-side"><div className="panel-label">RIDDLE INTELLIGENCE <Sparkles size={16}/></div><div className="assistant-orb"><Sparkles size={27}/></div><h3>THE ORACLE</h3><p className="oracle-copy">I speak in puzzles, yet guard the path to your secret.</p><div className="oracle-quote">“{message}”</div><div className="mini-stat"><span>ENGINE MODE</span><b>CONTEXTUAL</b></div><div className="mini-stat"><span>MESSAGES THIS SESSION</span><b>{events.length+1}</b></div></aside>
        </div>
      </motion.section>}
      {page==='lab'&&<motion.section key="lab" className="page" initial={{opacity:0}} animate={{opacity:1}}><div className="section-heading"><div><div className="eyebrow"><Activity size={14}/> INTERACTIVE EXPERIMENT</div><h2>Rhythm <span>intelligence lab.</span></h2><p>Explore how taps become a session challenge.</p></div></div><div className="lab-grid"><div className="panel lab-card"><div className="panel-label">TAP VALUE MODEL</div><div className="value-list">{[25,50,75,100].map((v,i)=><div key={v}><b>0{i+1}</b><span>{i+1} {i===0?'TAP':'TAPS'}</span><div className="value-bar"><i style={{width:v+'%'}}/></div><strong>{v}%</strong></div>)}</div><p className="muted">The demonstration maps each valid tap to an additional 25 percentage points. Server validation checks the submitted sequence length and challenge state.</p></div><div className="panel lab-card"><div className="panel-label">RHYTHM SIGNATURE</div><div className="signature-visual">{Array.from({length:36},(_,i)=><i key={i} style={{height:(10+Math.abs(Math.sin(i*.7))*70)+'px'}}/>)}</div><h3>Session-specific interaction trace</h3><p className="muted">A visualization of timing and sequence data. It is not a biometric identity factor and does not uniquely identify a person.</p><button className="primary" onClick={()=>setPage('auth')}>Try the rhythm engine <ArrowUpRight size={16}/></button></div></div></motion.section>}
      {page==='analytics'&&<motion.section key="analytics" className="page" initial={{opacity:0}} animate={{opacity:1}}><div className="section-heading"><div><div className="eyebrow"><Gauge size={14}/> TELEMETRY & PERFORMANCE</div><h2>Live <span>analytics.</span></h2><p>Metrics are calculated from backend events generated by this running demo.</p></div><button className="secondary" onClick={loadAnalytics}><RefreshCw size={15}/> Refresh metrics</button></div><div className="metric-grid">{[['OTP REQUESTS',analytics?.totalRequests??0],['VERIFICATIONS',analytics?.successfulVerifications??0],['FAILED ATTEMPTS',analytics?.failedAttempts??0],['RHYTHM COMPLETION',`${analytics?.rhythmCompletionRate??0}%`]].map(([l,v])=><div className="panel metric" key={String(l)}><span>{l}</span><b>{v}</b><small>BACKEND EVENT DATA</small></div>)}</div><div className="panel chart-panel"><div className="panel-label">EVENT ACTIVITY TIMELINE <span className="green">● LIVE</span></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#36e5ef" stopOpacity={.35}/><stop offset="100%" stopColor="#36e5ef" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#20283c" strokeDasharray="3 3"/><XAxis dataKey="label" stroke="#7e8ba8"/><YAxis stroke="#7e8ba8" allowDecimals={false}/><Tooltip contentStyle={{background:'#10172a',border:'1px solid #34425e',borderRadius:10}}/><Area type="monotone" dataKey="events" stroke="#46e7ed" fill="url(#glow)" strokeWidth={2}/></AreaChart></ResponsiveContainer></div></div></motion.section>}
      {page==='history'&&<motion.section key="history" className="page" initial={{opacity:0}} animate={{opacity:1}}><div className="section-heading"><div><div className="eyebrow"><Terminal size={14}/> AUDIT TRAIL</div><h2>Activity <span>log.</span></h2><p>Recent events from this browser session.</p></div></div><div className="panel history-panel">{events.length?events.map((e,i)=><div className="history-item" key={i}><span className="history-dot"/><div><b>{e.type}</b><small>{e.at}</small></div><span className="green">RECORDED</span></div>):<div className="empty-state"><Activity size={30}/><p>No local events yet. The first signal is waiting to be sent.</p></div>}</div></motion.section>}
      {page==='about'&&<motion.section key="about" className="page" initial={{opacity:0}} animate={{opacity:1}}><div className="section-heading"><div><div className="eyebrow"><Sparkles size={14}/> THE THINKING BEHIND THE EXPERIENCE</div><h2>Not another <span>OTP screen.</span></h2><p>Three constraints. One connected product experience.</p></div></div><div className="about-grid">{[['01','THE ELEMENT','Resend OTP','A familiar control becomes the center of the challenge.'],['02','THE INPUT','Rhythm tapping','Progress grows with every tap; only a completed challenge can request a resend.'],['03','THE ANNOYANCE','Riddle-only communication','The system wraps its state messages in playful puzzles.']].map(x=><div className="panel about-card" key={x[0]}><b>{x[0]}</b><span>{x[1]}</span><h3>{x[2]}</h3><p>{x[3]}</p></div>)}</div><div className="panel principles"><h3>Engineering principles</h3><p>Authentication decisions remain server-side. Riddles are presentation only. Demo OTP is simulated. Rhythm signatures are interaction traces, not biometric identity claims. This prototype demonstrates a playful control mechanism, not a stronger security factor.</p></div></motion.section>}
      {page==='success'&&<motion.section key="success" className="success-page page" initial={{opacity:0,scale:.96}} animate={{opacity:1,scale:1}}><div className="success-orb"><ShieldCheck size={75}/></div><div className="eyebrow"><Sparkles size={14}/> AUTHENTICATION COMPLETE</div><h1>THE RHYTHM<br/><span>WAS THE KEY.</span></h1><p>“The lock has smiled, the stars align. Which secret now is yours to find?”</p><button className="primary" onClick={()=>{setSession('');setVerified(false);setOtp('');setProgress(0);setTaps([]);setPage('home')}}>Return to command center <ArrowUpRight size={16}/></button></motion.section>}
      </AnimatePresence>
    </main>
    <footer><span>© 2026 RIDDLEOTP AI</span><span>NO CLICKS. JUST RHYTHMS. ONLY RIDDLES.</span><span>BUILT FOR THE SPIN <Zap size={12}/></span></footer>
  </div>
}
