import {FormEvent, useEffect, useState} from 'react';

const API=import.meta.env.VITE_API_URL ?? '/api/v1';
type Requester=(url:string,init:RequestInit)=>Promise<Response>;
type Status={enabled:boolean;configured:boolean;connected:boolean;gmail_address?:string;scopes:string[];read_enabled:boolean};
type Draft={draft_id:string;status:string};
type Intent={draft_id:string;preview:{to:string;cc:string;bcc:string;subject:string};confirmation_token:string;expires_in:number;warning:string};
type Message={id:string;from:string;subject:string;date:string;snippet:string};

export function GmailConsole({request,onBack}:{request:Requester;onBack:()=>void}){
  const [status,setStatus]=useState<Status|null>(null); const [error,setError]=useState('');
  const [busy,setBusy]=useState(false); const [to,setTo]=useState(''); const [cc,setCc]=useState(''); const [bcc,setBcc]=useState('');
  const [subject,setSubject]=useState(''); const [body,setBody]=useState('');
  const [draft,setDraft]=useState<Draft|null>(null); const [intent,setIntent]=useState<Intent|null>(null);
  const [query,setQuery]=useState('in:inbox'); const [messages,setMessages]=useState<Message[]>([]);
  async function json(url:string,init:RequestInit={}){const r=await request(url,init);const data=await r.json();if(!r.ok)throw new Error(typeof data.detail==='string'?data.detail:'Gmail request failed');return data}
  async function refresh(){try{setStatus(await json(`${API}/integrations/gmail/status`))}catch(e){setError(e instanceof Error?e.message:'Status failed')}}
  useEffect(()=>{void refresh()},[]);
  async function connect(){setBusy(true);setError('');try{const data=await json(`${API}/integrations/gmail/oauth/start`,{method:'POST'});window.open(data.authorization_url,'gmail-oauth','noopener,noreferrer')}catch(e){setError(e instanceof Error?e.message:'Connection failed')}finally{setBusy(false)}}
  async function disconnect(){setBusy(true);setError('');try{await json(`${API}/integrations/gmail/connection`,{method:'DELETE'});setDraft(null);setIntent(null);await refresh()}catch(e){setError(e instanceof Error?e.message:'Disconnect failed')}finally{setBusy(false)}}
  async function createDraft(e:FormEvent){e.preventDefault();setBusy(true);setError('');setIntent(null);try{const data=await json(`${API}/integrations/gmail/drafts`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({to:to.split(',').map(x=>x.trim()).filter(Boolean),cc:cc.split(',').map(x=>x.trim()).filter(Boolean),bcc:bcc.split(',').map(x=>x.trim()).filter(Boolean),subject,body})});setDraft(data)}catch(e){setError(e instanceof Error?e.message:'Draft failed')}finally{setBusy(false)}}
  async function prepare(){if(!draft)return;setBusy(true);setError('');try{setIntent(await json(`${API}/integrations/gmail/drafts/${encodeURIComponent(draft.draft_id)}/send-intent`,{method:'POST'}))}catch(e){setError(e instanceof Error?e.message:'Preview failed')}finally{setBusy(false)}}
  async function send(){if(!intent||!window.confirm(`Send this Gmail draft to ${intent.preview.to}?`))return;setBusy(true);setError('');try{await json(`${API}/integrations/gmail/drafts/${encodeURIComponent(intent.draft_id)}/send`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirmation_token:intent.confirmation_token})});setDraft(null);setIntent(null);setTo('');setCc('');setBcc('');setSubject('');setBody('')}catch(e){setError(e instanceof Error?e.message:'Send failed')}finally{setBusy(false)}}
  async function search(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{const data=await json(`${API}/integrations/gmail/messages?q=${encodeURIComponent(query)}&max_results=10`);setMessages(data.messages)}catch(e){setError(e instanceof Error?e.message:'Search failed')}finally{setBusy(false)}}
  return <main className="gmail-page" id="main-content"><nav><div className="brand"><span className="mark">G</span>Gmail workspace</div><button className="logout" onClick={onBack}>Back</button></nav>
    <header className="gmail-head"><div><p className="eyebrow">USER-SCOPED OAUTH</p><h1>Mail tools with a human checkpoint.</h1></div><div className="gmail-status"><b>{status?.connected?'Connected':'Not connected'}</b><span>{status?.gmail_address??(status?.enabled?'OAuth ready':'Integration disabled')}</span>{status?.connected?<button onClick={()=>void disconnect()} disabled={busy} aria-busy={busy}>Disconnect</button>:<button onClick={()=>void connect()} disabled={busy||!status?.configured} aria-busy={busy}>Connect Gmail</button>}<button className="compact" onClick={()=>void refresh()}>Refresh status</button></div></header>
    {error&&<div className="error" role="alert">{error}</div>}
    <section className="gmail-grid">
      <form className="gmail-compose" onSubmit={createDraft}><h2>Create a draft</h2><label>To<input value={to} onChange={e=>setTo(e.target.value)} placeholder="person@example.com" required/></label><label>Cc<input value={cc} onChange={e=>setCc(e.target.value)} placeholder="optional, comma-separated"/></label><label>Bcc<input value={bcc} onChange={e=>setBcc(e.target.value)} placeholder="optional, comma-separated"/></label><label>Subject<input value={subject} onChange={e=>setSubject(e.target.value)} required/></label><label>Plain-text body<textarea value={body} onChange={e=>setBody(e.target.value)} required/></label><button disabled={busy||!status?.connected}>Create draft</button></form>
      <article className="gmail-send"><h2>Review and send</h2>{!draft&&<p>Create a Gmail draft first. Agents can prepare drafts, but only this confirmation flow can send them.</p>}{draft&&!intent&&<><p>Draft <code>{draft.draft_id}</code> is ready.</p><button onClick={()=>void prepare()} disabled={busy}>Load final preview</button></>}{intent&&<><dl><dt>To</dt><dd>{intent.preview.to}</dd><dt>Cc</dt><dd>{intent.preview.cc||'—'}</dd><dt>Bcc</dt><dd>{intent.preview.bcc||'—'}</dd><dt>Subject</dt><dd>{intent.preview.subject}</dd></dl><div className="gmail-warning">Sending is irreversible. Confirm only after reviewing the recipients and subject.</div><button className="danger" onClick={()=>void send()} disabled={busy}>Confirm and send</button></>}</article>
      {status?.read_enabled&&<article className="gmail-search"><h2>Search mail metadata</h2><form onSubmit={search}><input value={query} onChange={e=>setQuery(e.target.value)}/><button disabled={busy||!status.connected}>Search</button></form>{messages.map(m=><details key={m.id}><summary>{m.subject||'(no subject)'}<span>{m.from}</span></summary><p>{m.snippet}</p><small>{m.date}</small></details>)}</article>}
    </section>
  </main>
}
