import React, { useEffect, useMemo, useState } from "react";
import { toISODate } from "./lib";

type Session = { userId: string; nome: string; cognome: string; role: "admin"|"user" };
type Slot = {
  id: string;
  facility: string;
  title: string;
  weekday: number;
  startTime: string;
  endTime: string;
  capacity: number;
  active: boolean;
  booked: number;
  remaining: number;
  unlimited: boolean;
};

async function api<T>(path: string, opts?: RequestInit): Promise<T>{
  const res = await fetch(path, { ...opts, headers: { "Content-Type":"application/json", ...(opts?.headers||{}) }});
  const data = await res.json().catch(()=> ({}));
  if(!res.ok) throw new Error(data?.error || `Errore ${res.status}`);
  return data as T;
}

export default function App(){
  const [session, setSession] = useState<Session|null>(() => {
    const raw = localStorage.getItem("sport27_session");
    return raw ? JSON.parse(raw) : null;
  });

  useEffect(()=>{
    if(session) localStorage.setItem("sport27_session", JSON.stringify(session));
    else localStorage.removeItem("sport27_session");
  },[session]);

  return (
    <div className="container">
      <TopNav session={session} onLogout={()=>setSession(null)} />
      {!session ? (
        <Login onLogin={setSession} />
      ) : (
        <Home session={session} />
      )}
    </div>
  );
}

function TopNav({session,onLogout}:{session:Session|null;onLogout:()=>void}){
  return (
    <div className="nav">
      <div className="brand">SPORT·IZAR <span className="badge">Prenotazioni</span></div>
      {session ? (
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          <span className="badge">{session.nome} {session.cognome} · {session.role.toUpperCase()}</span>
          <button className="btn" onClick={onLogout}>Esci</button>
        </div>
      ) : (
        <span className="badge">Accesso richiesto</span>
      )}
    </div>
  );
}

function Login({onLogin}:{onLogin:(s:Session)=>void}){
  const [nome,setNome]=useState("");
  const [cognome,setCognome]=useState("");
  const [pin,setPin]=useState("");
  const [err,setErr]=useState<string|null>(null);
  const [loading,setLoading]=useState(false);

  async function submit(e:React.FormEvent){
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try{
      const data = await api<Session>("/.netlify/functions/login", {
        method:"POST",
        body: JSON.stringify({ nome, cognome, pin })
      });
      onLogin(data);
    }catch(e:any){
      setErr(e.message || "Errore");
    }finally{
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-2">
      <div className="card">
        <div className="h1">Accesso prenotazioni</div>
        <div className="p">Inserisci <b>Nome</b>, <b>Cognome</b> e <b>PIN</b>.</div>
        <form className="row" onSubmit={submit} style={{marginTop:12}}>
          <div>
            <div className="label">Nome</div>
            <input className="input" value={nome} onChange={e=>setNome(e.target.value)} placeholder="Es. Massimo" />
          </div>
          <div>
            <div className="label">Cognome</div>
            <input className="input" value={cognome} onChange={e=>setCognome(e.target.value)} placeholder="Es. Meneghelli" />
          </div>
          <div>
            <div className="label">PIN</div>
            <input className="input" value={pin} onChange={e=>setPin(e.target.value)} placeholder="Corso27!" type="password" />
          </div>
          <button className="btn btn-primary" disabled={loading || !nome || !cognome || !pin}>
            {loading ? "Accesso..." : "Accedi"}
          </button>
          {err && <div className="p" style={{color:"#ffb4b4"}}>{err}</div>}
        </form>
      </div>
      <div className="card">
        <div className="h1">Regole</div>
        <div className="p">• 1 prenotazione al giorno<br/>• Capienza automatica per fascia<br/>• Sincronizzazione online</div>
        <div className="p" style={{marginTop:10}}>
          Se non trovi il tuo nome, avvisa l’Admin.
        </div>
      </div>
    </div>
  );
}

function Home({session}:{session:Session}){
  const [date, setDate] = useState(()=>toISODate(new Date()));
  const [facility, setFacility] = useState("PALESTRA");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [my, setMy] = useState<{slotId:string, date:string}|null>(null);
  const [err, setErr] = useState<string|null>(null);
  const [loading, setLoading] = useState(false);

  async function refresh(){
    setErr(null);
    setLoading(true);
    try{
      const data = await api<{slots:Slot[], myBooking: {slotId:string, date:string}|null}>(`/.netlify/functions/availability?date=${encodeURIComponent(date)}&facility=${encodeURIComponent(facility)}&userId=${encodeURIComponent(session.userId)}`);
      setSlots(data.slots);
      setMy(data.myBooking);
    }catch(e:any){
      setErr(e.message || "Errore");
    }finally{
      setLoading(false);
    }
  }

  useEffect(()=>{ refresh(); },[date, facility]);

  async function book(slotId:string){
    setErr(null);
    try{
      await api<{ok:boolean}>(`/.netlify/functions/book`, { method:"POST", body: JSON.stringify({ userId: session.userId, date, slotId })});
      await refresh();
    }catch(e:any){
      setErr(e.message || "Errore");
    }
  }

  async function cancel(){
    setErr(null);
    try{
      await api<{ok:boolean}>(`/.netlify/functions/cancel`, { method:"POST", body: JSON.stringify({ userId: session.userId, date })});
      await refresh();
    }catch(e:any){
      setErr(e.message || "Errore");
    }
  }

  return (
    <div className="grid" style={{marginTop:14}}>
      <div className="card">
        <div className="h1">Prenota attività</div>
        <div className="p">Seleziona data e impianto, poi scegli la fascia oraria.</div>
        <div className="grid" style={{gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginTop:12}}>
          <div>
            <div className="label">Data</div>
            <input className="input" type="date" value={date} onChange={e=>setDate(e.target.value)} />
          </div>
          <div>
            <div className="label">Impianto</div>
            <select className="input" value={facility} onChange={e=>setFacility(e.target.value)}>
              <option value="PALESTRA">PALESTRA</option>
              <option value="CAMPI">CAMPI</option>
              <option value="PISCINA">PISCINA</option>
            </select>
          </div>
          <div>
            <div className="label">Stato</div>
            <div className="badge">{loading ? "Aggiorno..." : "Pronto"}</div>
          </div>
        </div>

        {my && my.date === date ? (
          <div style={{marginTop:12}} className="kpi">
            <span>Hai già prenotato per oggi</span>
            <span className="mono">slotId: {my.slotId}</span>
            <button className="btn" onClick={cancel}>Annulla prenotazione</button>
          </div>
        ) : (
          <div className="p" style={{marginTop:12}}>Nessuna prenotazione per questa data.</div>
        )}

        {err && <div className="p" style={{color:"#ffb4b4", marginTop:10}}>{err}</div>}
      </div>

      <div className="card">
        <div className="h1">Fasce disponibili</div>
        <div className="p">Posti rimanenti aggiornati online.</div>
        <div style={{marginTop:10, overflowX:"auto"}}>
          <table className="table">
            <thead>
              <tr style={{color:"var(--muted)", fontSize:12}}>
                <th className="cell" align="left">Fascia</th>
                <th className="cell" align="left">Posti</th>
                <th className="cell"></th>
              </tr>
            </thead>
            <tbody>
              {slots.map(s=> {
                const disabled = (my && my.date===date) || (!s.unlimited && s.remaining<=0) || !s.active;
                return (
                  <tr key={s.id} className="tr">
                    <td className="cell">
                      <div><b>{s.title}</b></div>
                      <div className="p" style={{margin:0}}>{s.startTime}–{s.endTime}</div>
                    </td>
                    <td className="cell">
                      <div className="kpi">
                        <span>Prenotati: {s.booked}</span>
                        <span>{s.unlimited ? "Illimitati" : `Rimasti: ${s.remaining}`}</span>
                      </div>
                    </td>
                    <td className="cell" align="right">
                      <button className="btn btn-primary" disabled={disabled} onClick={()=>book(s.id)}>
                        {(!s.unlimited && s.remaining<=0) ? "Pieno" : "Prenota"}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {slots.length===0 && (
                <tr><td className="cell" colSpan={3} style={{color:"var(--muted)"}}>Nessuno slot per la selezione corrente.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {session.role==="admin" && (
          <div className="p" style={{marginTop:10}}>
            Admin: usa gli endpoint seed in Netlify Functions per caricare utenti/slot (vedi README).
          </div>
        )}
      </div>
    </div>
  );
}
