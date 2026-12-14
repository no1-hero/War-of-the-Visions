(() => {
  const resume = document.querySelector('[data-home-formation]');
  if (!resume) return;
  const title=resume.querySelector('[data-home-formation-title]');
  const note=document.querySelector('[data-home-formation-note]');
  if(!title||!note)return;
  const draftKey = 'visions-workshop:last-party:v1';
  const update = () => {
    let draft = '';
    try { draft = localStorage.getItem(draftKey) || ''; } catch {}
    const parsed = new URLSearchParams(draft);
    const hasParty = draft.startsWith('?') && draft.length <= 16000 &&
      ['unit','p2-unit','p3-unit','p4-unit','p5-unit'].some(key => parsed.get(key)?.trim());
    title.textContent = hasParty ? 'Resume Formation' : 'Start a Formation';
    note.textContent = hasParty
      ? 'Open your saved draft.'
      : 'Choose units and gear.';
  };
  update();
  window.addEventListener('pageshow',update);
  window.addEventListener('storage',event=>{if(event.key===draftKey||event.key===null)update();});
})();

(() => {
  const menu=document.querySelector('.player-nav-mobile');
  const toggle=menu?.querySelector('summary');
  if(!menu?.contains||!toggle) return;
  const close=(returnFocus=false)=>{
    if(!menu.open)return;
    menu.open=false;
    if(returnFocus)toggle.focus();
  };
  document.addEventListener('click',event=>{
    if(!menu.contains(event.target)||event.target.closest?.('a[href]'))close();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&menu.open){event.preventDefault();close(true);}
  });
  window.addEventListener('pageshow',()=>close());
})();

(() => {
  const toggle=document.querySelector('[data-workshop-sidebar-toggle]');
  if(!toggle)return;
  const key='visions-workshop:sidebar-collapsed:v2';
  const legacyKey='visions-workshop:formation-sidebar-collapsed:v1';
  let collapsed=false;
  const apply=()=>{
    document.body.toggleAttribute('data-workshop-sidebar-collapsed',collapsed);
    toggle.setAttribute('aria-expanded',String(!collapsed));
    const label=collapsed?'Show sidebar':'Hide sidebar';
    toggle.setAttribute('aria-label',label);
    toggle.setAttribute('title',label);
  };
  const restore=()=>{
    try{collapsed=(localStorage.getItem(key)??localStorage.getItem(legacyKey))==='true';}catch{}
    apply();
  };
  restore();
  toggle.hidden=false;
  toggle.addEventListener('click',()=>{
    collapsed=!collapsed;
    apply();
    try{localStorage.setItem(key,String(collapsed));}catch{}
  });
  window.addEventListener('pageshow',restore);
  window.addEventListener('storage',event=>{if(event.key===key||event.key===legacyKey||event.key===null)restore();});
})();

// The hint is local to this browser, not a site or account setting.
(() => {
 const link=document.querySelector('[data-workshop-mailbox]'),hint=document.querySelector('[data-workshop-mailbox-hint]'),dismiss=hint?.querySelector('[data-workshop-mailbox-dismiss]');
 if(!link)return;
 const key='visions-workshop:mailbox-hint-dismissed:v1';
 let seen=false;
 const render=()=>{const show=Boolean(hint&&!seen);if(hint)hint.hidden=!show;link.toggleAttribute('data-mailbox-unread',show);};
 const refresh=()=>{try{seen=seen||localStorage.getItem(key)==='true';}catch{}render();};
 const hide=()=>{seen=true;try{localStorage.setItem(key,'true');}catch{}render();};
 refresh();
 link.addEventListener('click',hide);
 dismiss?.addEventListener('click',()=>{hide();link.focus();});
 window.addEventListener('pageshow',refresh);
 window.addEventListener('storage',event=>{if(event.key===key||event.key===null)refresh();});
})();
