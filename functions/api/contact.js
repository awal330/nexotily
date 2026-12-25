const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
export async function onRequestPost({request,env}){
  if(!env.RESEND_API_KEY||!env.CONTACT_FROM)return json({error:'Contact email is not configured yet. The site owner must add RESEND_API_KEY and CONTACT_FROM in Cloudflare Pages secrets.'},503);
  let data;try{data=await request.json()}catch{return json({error:'Invalid request.'},400)}
  if(data.website)return json({ok:true});
  const name=String(data.name||'').trim().slice(0,100),email=String(data.email||'').trim().slice(0,254),message=String(data.message||'').trim().slice(0,5000);
  if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||message.length<10)return json({error:'Please provide a valid name, email and message (at least 10 characters).'},400);
  const safe=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  try{
    const res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Authorization':`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:env.CONTACT_FROM,to:['freelancerawal22@gmail.com'],reply_to:email,subject:`Nexotily contact message from ${name}`,html:`<h2>New Nexotily contact message</h2><p><b>Name:</b> ${safe(name)}</p><p><b>Email:</b> ${safe(email)}</p><p><b>Message:</b></p><p>${safe(message).replace(/\n/g,'<br>')}</p>`})});
    const result=await res.json();if(!res.ok)return json({error:'Email provider could not send the message. Please try again later.'},502);
    return json({ok:true,id:result.id||null});
  }catch{return json({error:'Unable to send your message right now. Please try again later.'},502)}
}
