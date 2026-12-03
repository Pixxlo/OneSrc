import{a as l,b,c as f}from"./chunks/chunk-EP6FAXEK.js";import{c as n,d as m,f as c,g as $}from"./chunks/chunk-6JT2WRNN.js";import"./chunks/chunk-NWUBQRIU.js";var w=Math.max(...l.map(a=>a.sqft)),p=n("#plans"),k=n("#count"),r=0,g="price-asc",d=null,i={down:10,apr:6.5,years:30};function E(a){let t=a*(1-i.down/100),s=i.apr/100/12,e=i.years*12;return s?t*s*Math.pow(1+s,e)/(Math.pow(1+s,e)-1):t/e}var S=a=>a.style==="model"?"design?home=model":`design?home=${a.style}&garage=${a.garage||3}`;function x(a){let t=["Trim package included","Cabinetry package included",...a.tags];return`<div>
      <p class="blurb">${c(a.blurb)}</p>
      <ul class="tags">${t.map(s=>`<li>${c(s)}</li>`).join("")}</ul>
      <div class="actions">
        <a class="btn" href="contact?plan=${a.id}">Ask about ${c(f(a))}</a>
        ${a.style?`<a class="btn btn-ghost" href="${S(a)}">See ${b[a.style]} in 3D</a>`:""}
      </div>
    </div>
    <div class="estimate" data-price="${a.price}">
      <h3>Payment estimate</h3>
      <div class="est-row"><label for="dn-${a.id}">Down payment</label><input id="dn-${a.id}" type="range" min="0" max="30" step="1" value="${i.down}" data-k="down"><output class="num" data-o="down"></output></div>
      <div class="est-row"><label for="ap-${a.id}">Interest rate</label><input id="ap-${a.id}" type="range" min="4" max="9" step="0.125" value="${i.apr}" data-k="apr"><output class="num" data-o="apr"></output></div>
      <div class="est-row"><label for="yr-${a.id}">Loan length</label><select id="yr-${a.id}" data-k="years"><option value="30">30 years</option><option value="15">15 years</option></select><span></span></div>
      <p class="est-out num"><span data-o="pay"></span> <small>a month</small></p>
      <p class="fine">Principal and interest on the starting price. Taxes, insurance and HOA dues are extra, and 6.5% is only an example rate. Ask a lender for yours.</p>
    </div>`}function y(){let a=n(".estimate",p);if(!a)return;let t=+a.dataset.price;n("[data-o=down]",a).textContent=`${i.down}% (${$(t*i.down/100)})`,n("[data-o=apr]",a).textContent=i.apr.toFixed(3).replace(/0+$/,"").replace(/\.$/,"")+"%",n("[data-o=pay]",a).textContent=$(E(t)),n("[data-k=years]",a).value=String(i.years)}function u(){let a=l.filter(e=>!r||e.beds===r),[t,s]=g.split("-");a.sort((e,o)=>(e[t]-o[t])*(s==="asc"?1:-1)||e.price-o.price),p.innerHTML=a.map(e=>{let o=e.id===d,h=e.sqft.toLocaleString("en-US");return`<li class="plan${o?" open":""}" id="${e.id}">
      <button class="plan-row" type="button" aria-expanded="${o}" aria-controls="d-${e.id}" data-id="${e.id}">
        <span class="p-name">${c(e.name)}</span>
        <span class="p-beds num">${e.beds}</span>
        <span class="p-baths num">${e.baths}</span>
        <span class="p-size num"><span class="dim" style="width:calc((100% - 5.5rem) * ${(e.sqft/w).toFixed(3)})"></span>${h}</span>
        <span class="p-meta">${e.beds} beds, ${e.baths} baths, ${h} sq ft</span>
        <span class="p-price num">${$(e.price)}</span>
        <span class="p-tog" aria-hidden="true"></span>
      </button>
      <div class="plan-detail" id="d-${e.id}"${o?"":" hidden"}>${o?x(e):""}</div>
    </li>`}).join(""),k.textContent=`Showing ${a.length} of ${l.length} plans`,y()}p.addEventListener("click",a=>{let t=a.target.closest(".plan-row");if(!t)return;d=d===t.dataset.id?null:t.dataset.id,u();let s=n(`.plan-row[data-id="${t.dataset.id}"]`,p);s&&s.focus({preventScroll:!0}),history.replaceState(null,"",d?`#${d}`:location.pathname+location.search)});p.addEventListener("input",a=>{let t=a.target.dataset.k;t&&(i[t]=+a.target.value,y())});m("[data-beds]").forEach(a=>a.addEventListener("click",()=>{r=+a.dataset.beds,m("[data-beds]").forEach(t=>t.setAttribute("aria-pressed",String(t===a))),d&&r&&l.find(t=>t.id===d).beds!==r&&(d=null),u()}));n("#sort").addEventListener("change",a=>{g=a.target.value,u()});function v(){let a=location.hash.slice(1),t=l.find(s=>s.id===a);t&&(d=a,r&&t.beds!==r&&(r=0,m("[data-beds]").forEach(s=>s.setAttribute("aria-pressed",String(s.dataset.beds==="0")))),u(),requestAnimationFrame(()=>document.getElementById(a).scrollIntoView({block:"start"})))}window.addEventListener("hashchange",v);u();v();
