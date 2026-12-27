(() => {
  'use strict';
  const T=window.GotyText, $=id=>document.getElementById(id), deck=$('slidesDeck');
  const panel=document.createElement('aside');
  panel.id='textPanel'; panel.hidden=true;
  panel.setAttribute('aria-label','슬라이드 문구 편집');
  panel.innerHTML='<header><h2>문구 편집</h2><button id="editDone">완료</button></header>'+
    '<div class="ed-nav"><button id="editPrev" aria-label="이전 장">‹</button><select id="editPage" aria-label="슬라이드 선택"></select><button id="editNext" aria-label="다음 장">›</button></div>'+
    '<div class="ed-tools"><input type="search" id="editFind" placeholder="전체 문구 검색" aria-label="문구 검색"><button id="editUndo" title="실행 취소">취소</button><button id="editRedo" title="다시 실행">재실행</button></div>'+
    '<p id="editStatus" role="status" aria-live="polite"></p><div id="editFields"></div>'+
    '<footer><div><button id="editReset">이 장 복원</button><button id="editExport">내보내기</button><button id="editImport">불러오기</button><input hidden id="editFile" type="file" accept="application/json,.json"></div>'+
    '<button id="editPublish">웹 반영</button><p id="editMessage" role="status"></p></footer>';
  document.body.append(panel);
  const list=$('editFields'), picker=$('editPage'), find=$('editFind');
  let api, slides=[], current=0, demo=false, key='', changes={}, published={}, pubRev='', savedPubRev='', focused, dirty=false, webReady=false;
  let back=[], forward=[], group=null;
  const embeds=new Map();
  const pad=n=>String(n).padStart(2,'0');
  function hashMap(obj){
    let h=5381;
    for(const k of Object.keys(obj).sort()){
      const s=k+'\u0000'+obj[k]+'\u0001';
      for(let i=0;i<s.length;i++) h=(Math.imul(h,33)^s.charCodeAt(i))>>>0;
    }
    return h.toString(36);
  }
  function load(){
    try {
      const raw=JSON.parse(localStorage.getItem(key)||'{"version":1,"edits":{}}');
      savedPubRev=typeof raw.pubRev==='string'?raw.pubRev:'';
      return T.clean(raw);
    }
    catch { savedPubRev=''; return {}; }
  }
  const value=f=>changes[f.key]??published[f.key]??f.base;
  const fields=slide=>[...T.fields(slide),...(embeds.get(slide?.dataset.embedKind)||[])];
  function applyAll() {
    slides.forEach(s=>fields(s).forEach(f=>f.set(value(f))));
  }
  function packet(){
    return JSON.stringify({version:1,edits:{...published,...changes}},null,2)+'\n';
  }
  function note(text) { $('editMessage').textContent=text; }
  function buttons() {
    $('editUndo').disabled=!back.length; $('editRedo').disabled=!forward.length;
    $('editPrev').disabled=current===0; $('editNext').disabled=current===slides.length-1;
    $('editPublish').disabled=demo || !webReady;
    $('editStatus').textContent=dirty?'저장 공간 부족 · 내보내기로 보관해 줘':
      (demo?'데모 · ':'')+'이 브라우저에 자동 저장 · 수정 '+Object.keys(changes).length+'개';
  }
  function save() {
    try { localStorage.setItem(key,JSON.stringify({version:1,pubRev,edits:changes})); savedPubRev=pubRev; dirty=false; }
    catch { dirty=true; }
    buttons();
  }
  function checkpoint(id=null) {
    if (!id || id!==group) back.push({...changes});
    if (back.length>80) back.shift();
    group=id; forward=[];
  }
  function historyMove(from,to){
    if (!from.length) return;
    group=null; to.push({...changes}); changes=from.pop(); save(); applyAll(); render();
  }
  function setUser(f,s){
    if (s===(published[f.key]??f.base)) delete changes[f.key]; else changes[f.key]=s;
    f.set(value(f));
  }
  function clearFocus(){
    focused?.classList.remove('editing-target'); focused=null;
  }
  function highlight(f){
    clearFocus();
    if (!f.el.matches('.slide')) { focused=f.el; focused.classList.add('editing-target'); }
  }
  function row(f) {
    const wrap=document.createElement('div'), tag=document.createElement('span');
    wrap.className='ed-field'; wrap.dataset.key=f.key;
    tag.textContent=f.kind;
    const input=document.createElement('textarea');
    input.value=value(f); input.spellcheck=false; input.maxLength=2000;
    input.setAttribute('aria-label',f.kind+' · '+f.base.slice(0,50));
    const reset=document.createElement('button');reset.textContent='원문';reset.title='처음 문구로 되돌리기';
    const update=()=>{
      input.rows=Math.min(6,Math.max(1,input.value.split('\n').reduce((sum,s)=>sum+Math.max(1,Math.ceil(s.length/23)),0)));
      reset.disabled=input.value===f.base;
      wrap.classList.toggle('ed-changed',Object.hasOwn(changes,f.key));
    };
    input.onfocus=()=>highlight(f);
    input.onblur=()=>{group=null;clearFocus();};
    input.oninput=()=>{ checkpoint(f.key); setUser(f,input.value); save(); update(); };
    reset.onclick=()=>{checkpoint(); setUser(f,f.base); input.value=f.base; save(); update(); input.focus();};
    wrap.append(tag,reset,input); update(); return wrap;
  }
  function target(f) {
    const field=[...list.querySelectorAll('.ed-field')].find(n=>n.dataset.key===f.key);
    if (!field) return;
    field.scrollIntoView({block:'nearest'});
    const input=field.querySelector('textarea');
    input.focus({preventScroll:true}); input.select();
  }
  function render() {
    if(panel.hidden || !slides.length) return;
    clearFocus();
    const term=find.value.trim().toLowerCase();
    picker.replaceChildren(...slides.map((s,i)=>new Option(pad(i+1)+'  '+s.getAttribute('aria-label'),i)));
    picker.value=String(current);
    list.replaceChildren();list.scrollTop=0;
    if (term) {
      const seen=new Set();
      slides.forEach((s,i)=>fields(s).forEach(f=>{
        if (seen.has(f.key) || !value(f).toLowerCase().includes(term)) return;
        seen.add(f.key);
        const b=document.createElement('button');b.className='ed-hit';b.textContent=pad(i+1)+'   '+value(f);
        b.onclick=()=>{find.value='';goto(i);target(f);};
        list.append(b);
      }));
      if (!list.childElementCount) list.textContent='일치하는 문구가 없어.';
    } else {
      const s=slides[current];
      const options=[...s.querySelectorAll('[data-lidx],[data-fidx]')];
      if (options.length) {
        const select=document.createElement('select');select.className='ed-variant';
        select.setAttribute('aria-label','상세 항목 선택');
        options.forEach((o,i)=>select.add(new Option((i+1)+' · '+o.textContent.trim().replace(/\s+/g,' ').slice(0,36),i,false,o.classList.contains('is-active'))));
        select.onchange=()=>{options[select.selectedIndex].click();};
        list.append(select);
      }
      if (s.querySelector('video') || s.dataset.embedKind) {
        const info=document.createElement('p');
        info.textContent=s.querySelector('video')?'영상에 입힌 글자는 영상 원본에서 수정해 줘.':
          '질문과 경품은 방송에 보일 문구만 바뀌어. 추첨 결과와 지급 기록은 유지돼.';
        list.append(info);
      }
      fields(s).forEach(f=>list.append(row(f)));
    }
    buttons();
  }
  function goto(idx){
    if (idx<0||idx>=slides.length) return;
    find.value=''; api.move(idx); current=idx; render();
  }
  function open(){
    if (!panel.hidden || document.body.classList.contains('obs-clean')) return;
    api.closeOverview();api.stopAllSfx();
    slides[current]?.querySelector('video')?.pause();
    document.body.classList.add('editing-deck');document.body.classList.remove('cursor-idle');
    $('openEditor').setAttribute('aria-expanded','true');
    panel.hidden=false;find.value='';api.fitStage();render();
    note(demo?'데모 수정본은 방송용과 별도로 저장돼.':'화면의 글자를 누르거나 목록에서 수정해 줘.');
    picker.focus({preventScroll:true});
  }
  function close(){
    if (dirty && !confirm('자동 저장에 실패했어. 내보내지 않고 닫을까?')) return;
    clearFocus();panel.hidden=true;
    document.body.classList.remove('editing-deck');$('openEditor').setAttribute('aria-expanded','false');
    document.activeElement?.blur();api.fitStage();
  }
  function rebind(slide){
    const i=slides.indexOf(slide);
    if(i<0)return;
    T.scan(slide,i+1).forEach(f=>f.set(value(f)));
    if(i===current && !panel.hidden && !panel.contains(document.activeElement)) render();
  }
  function bindFrame(frame) {
    const kind=frame.closest('#sharedRouletteOverlay')?'roulette':'qna';
    try {
      if (!frame.contentDocument?.body) return;
      const records=T.embedded(frame.contentDocument,kind);
      embeds.set(kind,records); records.forEach(f=>f.set(value(f)));
      if (slides[current]?.dataset.embedKind===kind && !panel.querySelector('textarea:focus')) render();
      frame.contentWindow.addEventListener('keydown',e=>{
        if(!panel.hidden){e.preventDefault();e.stopImmediatePropagation();if(e.key==='Escape')close();}
      },true);
      frame.contentDocument.addEventListener('click',e=>{
        if(panel.hidden)return;
        e.preventDefault();e.stopImmediatePropagation();
        const matched=records.filter(x=>x.el.contains(e.target));
        const f=matched.find(x=>value(x)===e.target.textContent.trim()) || (matched.length===1 && matched[0]);
        if(f)target(f);
      },true);
    } catch { /* Other origins cannot expose slide copy. */ }
  }
  document.addEventListener('load',e=>{if(e.target.matches?.('iframe.ls-embed-iframe'))bindFrame(e.target);},true);
  deck.addEventListener('click',e=>{
    const slide=e.target.closest('.slide');
    if (!slide) return;
    if (panel.hidden) {
      if(e.target.closest('[data-fidx],[data-lidx]')) queueMicrotask(()=>rebind(slide));
      return;
    }
    if(e.target.closest('[data-fidx],[data-lidx]')&&!e.target.closest('span,.s05-item__title')) {
      queueMicrotask(()=>{rebind(slide);render();});return;
    }
    e.stopPropagation();e.preventDefault();
    for(let t=e.target;t&&t!==slide;t=t.parentElement) {
      const f=T.fields(slide).find(x=>x.el===t);
      if (f) { if(find.value){find.value='';render();} target(f);return; }
    }
  },true);
  $('openEditor').onclick=open;$('editDone').onclick=close;
  $('editPrev').onclick=()=>goto(current-1); $('editNext').onclick=()=>goto(current+1);
  picker.onchange=()=>goto(+picker.value);find.oninput=render;
  $('editUndo').onclick=()=>historyMove(back,forward);
  $('editRedo').onclick=()=>historyMove(forward,back);
  $('editReset').onclick=()=>{
    if (!confirm('현재 장의 편집 내용을 공개본으로 되돌릴까? 공통 문구는 유지돼.')) return;
    checkpoint(); for (const k of Object.keys(changes)) if(k.startsWith('s'+(current+1)+'/'))delete changes[k];
    save();applyAll();render();
  };
  $('editExport').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([packet()],{type:'application/json'}));
    a.download='goty-문구-'+new Date().toISOString().slice(0,10)+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  $('editImport').onclick=()=>$('editFile').click();
  $('editFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    try {
      if(file.size>2e6) throw Error();
      const data=T.clean(JSON.parse(await file.text()));
      if(!confirm('이 브라우저의 편집 내용을 불러온 파일로 교체할까?'))return;
      checkpoint();changes={};
      for(const [k,v] of Object.entries(data))if(published[k]!==v)changes[k]=v;
      save();applyAll();render();note('파일을 불러왔어. 실행 취소로 되돌릴 수 있어.');
    } catch {note('불러올 수 없어. 내보낸 JSON 파일을 확인해 줘.');}
  };
  $('editPublish').onclick=async()=>{
    if(demo||!webReady)return;
    if(!confirm('전체 문구 파일을 복사하고 GitHub 편집기를 열까? 기존 내용을 전체 선택해 붙여넣고 변경을 커밋하면 공개돼.'))return;
    try {
      await navigator.clipboard.writeText(packet());
      note('GitHub에서 Ctrl+A → Ctrl+V → Commit changes. 저장소 쓰기 권한이 필요해.');
      const a=document.createElement('a');
      a.href='https://github.com/rrumo/rrumo.github.io/edit/main/live/text.json';
      a.textContent='GitHub 편집기 열기';a.target='_blank';a.rel='noopener noreferrer';
      $('editMessage').append(' ',a);a.click();
    } catch {note('클립보드 사용이 차단됐어. 내보내기로 받은 파일을 live/text.json에 반영해 줘.');}
  };
  window.addEventListener('keydown',e=>{
    if(panel.hidden || e.isComposing) return;
    if(e.key==='Escape'){e.preventDefault(); if(find.value){find.value='';render();}else close();}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();note('이 브라우저에 저장했어.');}
  });
  window.addEventListener('storage',e=>{if(e.key===key&&panel.hidden){changes=load();back=[];forward=[];applyAll();}});
  window.GotyEditor={
    get active(){return !panel.hidden;},open,rebind,
    visit(i){current=i;render();},
    setup(controller){
      api=controller;
      fetch('text.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{
        published=T.clean(data);pubRev=hashMap(published);webReady=true;
        if (savedPubRev && savedPubRev!==pubRev && Object.keys(changes).length) {
          changes={};
          save();
        } else if (Object.keys(changes).length) {
          let pruned=false;
          for (const [k,v] of Object.entries(changes)) {
            if (published[k]===v) { delete changes[k]; pruned=true; }
          }
          if (pruned || !savedPubRev) save();
        }
        applyAll();buttons();
        if(!panel.contains(document.activeElement)||!panel.querySelector('textarea:focus'))render();
      }).catch(()=>{note('공개 문구 파일을 읽지 못했어. 로컬 편집은 가능해.');});
    },
    mount(items,isDemo) {
      slides=items;demo=isDemo;embeds.clear();key='balguldan:goty26:copy:v2:'+(demo?'demo':'live');
      try { localStorage.removeItem('balguldan:goty26:copy:v1:'+(demo?'demo':'live')); } catch {}
      changes=load();back=[];forward=[];
      slides.forEach((s,i)=>T.scan(s,i+1));applyAll();
    }
  };
})();
