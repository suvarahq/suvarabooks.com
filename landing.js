const el = id => document.getElementById(id);
const modal = document.querySelector('dialog');
const books = [
  ['Nisha Sen','Tamarind Table','Client dinner','1,480','12','In review'],
  ['Lotus Studio','Office Mart','Office supplies','3,250','16','With client'],
  ['Aarav Shah','City Cab','Business travel','640','18','Closed'],
  ['Maple Design','Netlink','Internet bill','1,179','21','Closed']
];
const statuses = books.map(row=>row[5]);
function render(message){
  const n = statuses.filter(s=>s==='Closed').length;
  el('count').textContent = n+' / 4';
  el('closed').textContent = n;
  el('review').textContent = 3-n;
  document.querySelector('.ring').style.setProperty('--progress',n*25+'%');
  el('hint').textContent = message || 'Open Nisha’s receipt and check it against the card payment.';
  el('rows').innerHTML = books.map(([name,merchant],i)=>{
    const status = statuses[i];
    const description = status==='Closed'?'January complete':status==='With client'?'Receipt requested':'Receipt ready';
    return `<button class="row" type="button" data-index="${i}"><span>${name}<small>${description}</small></span><em class="${status.split(' ')[0]}">${status}</em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
  }).join('');
}
render();
function show(title,content){
  el('heading').textContent=title;
  el('detail').innerHTML=content;
  modal.showModal();
}
el('rows').onclick=e=>{
  const row=e.target.closest('button');
  if(!row)return;
  const i=Number(row.dataset.index);
  const [name,merchant,category,amount,date]=books[i];
  const waiting=statuses[i]==='With client',closed=statuses[i]==='Closed';
  show(name+' · January',`<p>Sample card payment</p><h3>${merchant} · ₹${amount}</h3><p>${date} January · ${category}</p>`+
    (waiting?'<p>The client has been asked to attach the receipt. The payment stays open until they reply.</p>':
    `<div class="receipt"><strong>${merchant}</strong><p>Receipt · ${date} January</p>Total paid &nbsp; ₹${amount}</div>`+
    (closed?'<p>Receipt matched and January closed.</p>':'<p>This is the last open payment. Check the merchant, date and amount before approving.</p><button class="primary" id="approve">Match receipt &amp; close January</button>')));
  if(el('approve')) el('approve').onclick=()=>{
    statuses[i]='Closed';
    modal.close();
    render('Nisha’s books are closed. Waiting for a receipt from Lotus Studio.');
    el('rows').firstChild.focus({preventScroll:true});
  };
};
el('reset').onclick=()=>{statuses[0]='In review';render()};
document.querySelectorAll('[data-video]').forEach(button=>button.onclick=()=>{
  const key=button.dataset.video;
  const revision={'invoices': 'c121bc3487', 'client': '082967efcd', 'ca': 'deab0d4190', 'receipt': '462de6ba3e'}[key];
  const titles={ca:'CA practice walkthrough',client:'Client walkthrough',receipt:'From card alert to receipt',invoices:'Find missing invoices'};
  show(titles[key],`<video controls playsinline src="media/${key}.mp4?v=${revision}" poster="media/${key}.jpg?v=${revision}"></video>`);
  modal.querySelector('video').play().catch(()=>{});
});
modal.onclose=()=>el('detail').replaceChildren();


const field = (label,name,type='text') =>
  `<label>${label}<input name="${name}" type="${type}" autocomplete="${name}" maxlength="180" required></label>`;
const dropdown = (label,name,options) =>
  `<label>${label}<select name="${name}" required><option value="">Select one</option>${options.map(x=>'<option>'+x+'</option>').join('')}</select></label>`;
function signup(kind){
  const pilot = kind==='pilot';
  const title = pilot?'Apply for the CA pilot':'Join the waitlist';
  show(title,`<form id="signup" method="post">
    <p>${pilot?'Tell us about your practice so we can follow up about a pilot with your team.':'Get an email when early access opens for you.'}</p>
    ${pilot?field('Your name','name')+field('Firm name','organization'):''}
    ${field('Email address','email','email')}
    ${pilot?dropdown('Approximate client count','clients',['1–10','11–50','51–200','201+']):dropdown('I’m joining as','role',['Founder or director','Professional','Individual','Business owner','CA or practice staff','Other'])}
    <small>Send the draft in your email app to complete your request. You can also write directly to hello@suvarabooks.com.</small>
    <button class="primary">Open email draft</button></form>`);
  const form=el('signup');
  form.onsubmit=e=>{
    e.preventDefault();
    const fields = new FormData(form);
    const subject = pilot ? 'CA pilot application' : 'Waitlist request';
    const body = ['Hello suvarabooks,', '',pilot?'I’d like to apply for the CA pilot.':'Please add me to the waitlist.', '',
      ...Array.from(fields,([key,value])=>({name:'Name',organization:'Firm',email:'Email',clients:'Approximate client count',role:'Role'}[key] + ': '+value))
    ].join('\r\n');
    location.href='mailto:hello@suvarabooks.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  };
}
document.querySelectorAll('[data-signup]').forEach(b=>b.onclick=()=>signup(b.dataset.signup));
