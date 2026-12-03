import{a as o,b}from"./chunks/chunk-IKFGH4GO.js";import{c,d,f as r,g as p}from"./chunks/chunk-6JT2WRNN.js";import"./chunks/chunk-NWUBQRIU.js";var u=c("#plans"),e=0,n=null;function m(s){let a=s*.9,t=.065/12,i=360;return a*t*Math.pow(1+t,i)/(Math.pow(1+t,i)-1)}function $(s){return`<div>
      <p class="blurb">${r(s.blurb)}</p>
      <p class="est">About <strong class="num">${p(m(s.price))}</strong> a month with 10% down, at an example 6.5% rate over 30 years. Taxes, insurance and HOA dues are extra.</p>
    </div>
    <div class="actions">
      <a class="btn" href="contact?plan=${s.id}">Ask about ${r(b(s))}</a>
      ${s.model?'<a class="btn btn-ghost" href="design">See it in 3D</a>':""}
    </div>`}function l(){let s=o.filter(a=>!e||a.beds===e);u.innerHTML=s.map(a=>{let t=a.id===n,i=a.sqft.toLocaleString("en-US");return`<li class="plan${t?" open":""}" id="${a.id}">
      <button class="plan-row" type="button" aria-expanded="${t}" aria-controls="d-${a.id}" data-id="${a.id}">
        <span class="p-name">${r(a.name)}</span>
        <span class="p-beds num">${a.beds}</span>
        <span class="p-baths num">${a.baths}</span>
        <span class="p-size num">${i}</span>
        <span class="p-meta">${a.beds} beds, ${a.baths} baths, ${i} sq ft</span>
        <span class="p-price num">${p(a.price)}</span>
        <span class="p-tog" aria-hidden="true"></span>
      </button>
      <div class="plan-detail" id="d-${a.id}"${t?"":" hidden"}>${t?$(a):""}</div>
    </li>`}).join("")}u.addEventListener("click",s=>{let a=s.target.closest(".plan-row");if(!a)return;n=n===a.dataset.id?null:a.dataset.id,l();let t=c(`.plan-row[data-id="${a.dataset.id}"]`,u);t&&t.focus({preventScroll:!0}),history.replaceState(null,"",n?`#${n}`:location.pathname+location.search)});d("[data-beds]").forEach(s=>s.addEventListener("click",()=>{e=+s.dataset.beds,d("[data-beds]").forEach(a=>a.setAttribute("aria-pressed",String(a===s))),n&&e&&o.find(a=>a.id===n).beds!==e&&(n=null),l()}));function h(){let s=location.hash.slice(1),a=o.find(t=>t.id===s);a&&(n=s,e&&a.beds!==e&&(e=0,d("[data-beds]").forEach(t=>t.setAttribute("aria-pressed",String(t.dataset.beds==="0")))),l(),requestAnimationFrame(()=>document.getElementById(s).scrollIntoView({block:"center"})))}window.addEventListener("hashchange",h);l();h();
