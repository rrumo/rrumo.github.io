/* Slide text is data. Only literal text belongs in an override, never a DOM snapshot. */
(() => {
  'use strict';
  const registry = new WeakMap();
  const original = new WeakMap();
  const variants = '#s05HeroTitle,#s05HeroMeta,#s05HeroDesc,#s05HeroAnalogy,#s05PeakOdoWrap,#s08Name,#s08Count,#s08Desc';
  const label = el => {
    if (el.matches('.slot-odo')) return '숫자';
    if (el.closest('svg')) return '차트';
    if (el.matches('h1,h2,h3,h4,.slide-title')) return '제목';
    if (el.matches('p,.slide-sub')) return '설명';
    if (el.matches('strong,b')) return '강조';
    if (el.closest('button')) return '항목';
    return '문구';
  };
  function clean(packet) {
    if (!packet || packet.version !== 1 || !packet.edits || Array.isArray(packet.edits) || typeof packet.edits !== 'object') throw Error('형식이 다른 파일이야.');
    const entries = Object.entries(packet.edits);
    if (entries.length > 6000) throw Error('문구 수를 확인해 줘.');
    for (const [key, value] of entries) {
      if (!/^(?:s\d+|shared)[a-zA-Z0-9:/_.-]{1,180}$/.test(key) || typeof value !== 'string' || value.length > 2000) throw Error('문구 형식을 확인해 줘.');
    }
    return Object.fromEntries(entries);
  }
  function signature(s) {
    let n = 5381;
    for (const ch of s) n = (Math.imul(n,33) ^ ch.codePointAt(0)) >>> 0;
    return n.toString(36);
  }
  function atomic(el) {
    const kinetic = el.querySelector(':scope > .k-line') !== null;
    const digits = el.matches('.slot-odo');
    const base = digits ? Number(el.dataset.raw).toLocaleString('ko-KR') :
      [...el.childNodes].map(n => n.nodeName === 'BR' ? '\n' : n.textContent).join('').trim();
    const saved = [...el.childNodes];
    let current = base;
    return {el, base, set(value) {
      if (current === value) return;
      current = value;
      if (value === base) {
        el.replaceChildren(...saved);
      } else if (digits && /^[0-9]{1,15}$/.test(value.replaceAll(',',''))) {
        const box = document.createElement('template');
        box.innerHTML = window.RecapKinetic.createSlotOdometer(Number(value.replaceAll(',','')));
        el.replaceChildren(...box.content.firstElementChild.childNodes);
      } else {
        const nodes = [];
        let delay = 35;
        value.split('\n').forEach((line, i) => {
          if (i) nodes.push(document.createElement('br'));
          if (!kinetic) { nodes.push(document.createTextNode(line)); return; }
          for (const word of line.split(/(\s+)/)) {
            if (!word.trim()) { nodes.push(document.createTextNode(word)); continue; }
            const wrap = document.createElement('span'), inner = document.createElement('span');
            wrap.className='k-line'; inner.className='k-word';
            inner.style.setProperty('--d', (delay+=28)+'ms');
            inner.textContent=word;
            wrap.append(inner); nodes.push(wrap);
          }
        });
        el.replaceChildren(...nodes);
      }
    }};
  }
  function plain(node) {
    const raw = node.data, base = raw.trim(), i = raw.indexOf(base);
    return {el:node.parentElement, base, set(value) {
      const next = raw.slice(0,i)+value+raw.slice(i+base.length);
      if (node.data !== next) node.data=next;
    }};
  }
  function scan(root, number) {
    // The recap renderer replaces all children in these containers on selection.
    // A cached line break must not carry the previous item's body into its successor.
    for (const el of root.querySelectorAll(variants)) original.delete(el);
    const records=[];
    function add(node, path, build) {
      if (!original.has(node)) original.set(node,build());
      const field=original.get(node);
      if (!field.base) return;
      let variant='';
      const widget=field.el.closest(variants);
      if (widget) {
        const isLive=widget.id.startsWith('s05');
        const attr=isLive?'data-lidx':'data-fidx';
        variant='/item'+(root.querySelector('['+attr+'].is-active')?.getAttribute(attr) || '0');
      }
      const key='s'+number+'/'+path+variant+'-'+signature(field.base);
      const record={...field,key,kind:label(field.el)};
      records.push(record);
    }
    function walk(el,path) {
      if (el.matches('script,style,video,iframe,template,canvas,svg:not(#s04WaveSvg),defs,title,desc')) return;
      if (el !== root && (original.has(el) || el.matches('.slot-odo') ||
          (el.children.length && [...el.children].every(n=>n.matches('.k-line,br'))))) {
        add(el,path,()=>atomic(el));
        return;
      }
      [...el.childNodes].forEach((n,j)=>{
        const sub=path+'.'+j;
        if (n.nodeType===Node.ELEMENT_NODE) walk(n,sub);
        else if (n.nodeType===Node.TEXT_NODE && (original.has(n)||n.data.trim())) add(n,sub,()=>plain(n));
      });
    }
    walk(root,'p');
    // Operator chapter name is also editable on video-only slides.
    const attr = root.getAttributeNode('aria-label');
    if (attr) {
      if (!original.has(attr)) original.set(attr,attr.value);
      const base=original.get(attr);
      records.push({el:root,kind:'개요 이름',base,key:'s'+number+'/label-'+signature(base),set:v=>{
        attr.value=v;
        if (root.classList.contains('is-active')) document.getElementById('slideNowLabel').textContent=v;
      }});
    }
    if (root.dataset.ribbon !== '') {
      const tracks=[...document.querySelectorAll('.bg-kinetic-ribbon__track')];
      if (tracks.length) {
        const base='BALGULDAN GOTY 2026';
        records.push({el:tracks[0],key:'shared/ribbon',kind:'공통 배경',base,set:v=>{
          for (const t of tracks) t.textContent=(v+'\u00a0\u00a0\u00a0·\u00a0\u00a0\u00a0').repeat(3);
        }});
      }
    }
    registry.set(root,records);
    return records;
  }
  // Only authored interface copy. Never read roster data, ticket details or drawn entries.
  function embedded(doc,kind) {
    const entries=[];
    const selectors=kind==='qna' ? ['.standby-heading','.standby-sub','.stage-title-en','.stat-pill > span'] :
      ['.rt-code'];
    selectors.forEach((sel,k)=>doc.querySelectorAll(sel).forEach((el,i)=>{
      [...el.childNodes].forEach((n,j)=>{
        if (n.nodeType!==3 || (!original.has(n) && !n.data.trim())) return;
        if (!original.has(n)) original.set(n,plain(n));
        const field=original.get(n);
        entries.push({...field,kind:'공통 '+(kind==='qna'?'Q&A':'추첨'),key:'shared/'+kind+'.'+k+'.'+i+'.'+j+'-'+signature(field.base)});
      });
    }));
    const data=doc.defaultView.deckCopy;
    data?.fields.forEach((f,i)=>{
      const base=String(f.text);
      let last=base;
      entries.push({el:doc.querySelector(f.selector)||doc.body,kind:f.kind,base,
        key:'shared/'+kind+'/copy.'+i+'-'+signature(base),
        set(v){ if(v!==last){last=v;data.set(f.id,v);} }});
    });
    return entries;
  }
  window.GotyText={scan,fields:el=>registry.get(el)||[],clean,embedded};
})();
