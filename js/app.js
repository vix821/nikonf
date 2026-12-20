/* 尼康 F 卡口资料库 — 应用逻辑 */
(function(){
'use strict';

/* ---------- 数据加载 ---------- */
window.LENSES = window.LENSES || [];
window.CAMERAS = window.CAMERAS || [];

var LENS_CATS = ['定焦','变焦','微距','鱼眼','移轴','增倍镜'];
var CAM_CLS = [
  ['数码-专业','专业数码单反'],['数码-准专业','准专业数码单反'],['数码-中端','中端数码单反'],
  ['数码-入门','入门数码单反'],['胶片-专业','专业胶片单反'],['胶片-中端','中端胶片单反'],['胶片-入门','入门胶片单反']
];

var state = { tab:'lens', q:'', brand:'全部', fm:'全部', cat:'全部', sort:'默认', lensTray:[], camTray:[] };

/* ---------- 工具 ---------- */
function $(s){ return document.querySelector(s); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
function overall(it){ var r=it.r, ks=Object.keys(r), s=0; ks.forEach(function(k){s+=r[k];}); return s/ks.length; }
function stars(it){ var o=overall(it)/2; var full=Math.round(o); var str=''; for(var i=0;i<5;i++) str+= i<full?'★':'☆'; return str; }
function yn(y){ return y? y+' 年':'—'; }
function px(p){ return p? '¥'+p.toLocaleString('zh-CN') : '—'; }
var toastTimer;
function toast(msg){
  var t=document.getElementById('toast');
  if(!t){ t=document.createElement('div'); t.id='toast';
    t.style.cssText='position:fixed;top:70px;left:50%;transform:translateX(-50%);background:#1a1d21;color:#ffd81e;padding:10px 20px;border-radius:10px;z-index:200;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.3);display:none';
    document.body.appendChild(t); }
  t.textContent=msg; t.style.display='block';
  clearTimeout(toastTimer); toastTimer=setTimeout(function(){t.style.display='none';},1800);
}

/* ---------- 筛选控件 ---------- */
function norm(s){ return String(s||'').toLowerCase().replace(/\s+/g,''); }
function matchQ(it){
  if(!state.q) return true;
  var hay = norm(it.name+' '+it.b+' '+it.fl+' '+it.ap+' '+it.fm+' '+it.y+' '+(it.px||''));
  return state.q.toLowerCase().split(/[\s\/]+/).every(function(t){ return t && hay.indexOf(t)>=0; });
}
function filtered(){
  var list = state.tab==='lens' ? LENSES : CAMERAS;
  return list.filter(function(it){
    if(!matchQ(it)) return false;
    if(state.brand!=='全部' && it.b!==state.brand) return false;
    if(state.fm!=='全部' && it.fm!==state.fm) return false;
    if(state.tab==='lens'){ if(state.cat!=='全部' && it.t!==state.cat) return false; }
    else { if(state.cat!=='全部' && it.cls!==state.cat) return false; }
    return true;
  });
}
function sortList(list){
  var s=state.sort;
  if(s==='默认') return list;
  return list.slice().sort(function(a,b){
    if(s==='价格↑') return (a.p||0)-(b.p||0);
    if(s==='价格↓') return (b.p||0)-(a.p||0);
    if(s==='评分') return overall(b)-overall(a);
    if(s==='年份↑') return (a.y||0)-(b.y||0);
    if(s==='年份↓') return (b.y||0)-(a.y||0);
    return 0;
  });
}

function buildToolbar(){
  $('#hdCount').textContent = '镜头 '+LENSES.length+' 款 · 相机 '+CAMERAS.length+' 款';
  var isLens = state.tab==='lens';
  /* 品牌 */
  var brands=['全部'];
  (isLens?LENSES:CAMERAS).forEach(function(it){ if(brands.indexOf(it.b)<0) brands.push(it.b); });
  var brand=$('#brand'); brand.innerHTML=brands.map(function(b){return '<option>'+b+'</option>';}).join('');
  brand.value = brands.indexOf(state.brand)>=0 ? state.brand : '全部';
  /* 画幅 */
  var fm=$('#format');
  fm.innerHTML='<option>全部画幅</option><option value="FX">FX 全画幅</option><option value="DX">DX APS-C</option>';
  fm.value = state.fm==='全部' ? '全部画幅' : state.fm;
  /* 分类 chips */
  var chips=$('#chips'); var html='<button class="chip'+(state.cat==='全部'?' on':'')+'" data-c="全部">全部</button>';
  if(isLens){ LENS_CATS.forEach(function(c){ html+='<button class="chip'+(state.cat===c?' on':'')+'" data-c="'+c+'">'+c+'</button>'; }); }
  else { CAM_CLS.forEach(function(c){ html+='<button class="chip'+(state.cat===c[0]?' on':'')+'" data-c="'+c[0]+'">'+c[1]+'</button>'; }); }
  chips.innerHTML=html;
  chips.querySelectorAll('.chip').forEach(function(b){
    b.onclick=function(){ state.cat=b.getAttribute('data-c'); buildToolbar(); render(); };
  });
}

/* ---------- 卡片 ---------- */
function cardHTML(it){
  var tags='';
  if(state.tab==='lens'){
    tags='<span class="tag hl">'+esc(it.fl)+'</span><span class="tag hl">'+esc(it.ap)+'</span>'
      +'<span class="tag">'+esc(it.fm)+'</span><span class="tag">'+esc(it.y||'')+'</span>';
  } else {
    tags='<span class="tag hl">'+esc(it.px||'')+'</span><span class="tag hl">'+esc(it.fm||'')+'</span>'
      +'<span class="tag">'+esc(it.cls.replace('数码-','').replace('胶片-',''))+'</span><span class="tag">'+esc(it.y||'')+'</span>';
  }
  var o=overall(it), o1=o.toFixed(1);
  var tray = state.tab==='lens' ? state.lensTray : state.camTray;
  var inTray = tray.some(function(x){return x.id===it.id;});
  return '<div class="card" data-id="'+it.id+'">'
    +'<button class="addbtn '+(inTray?'in':'')+'" data-add="'+it.id+'" title="'+(inTray?'移出对比':'加入对比')+'">'+(inTray?'✓':'+')+'</button>'
    +'<div class="brand">'+esc(it.b)+'</div>'
    +'<h3>'+esc(it.name)+'</h3>'
    +'<div class="key">'+tags+'</div>'
    +'<div class="foot"><span class="stars" title="综合评分 '+o1+'">'+stars(it)+' '+o1+'</span>'
    +'<span class="price">'+(it.p?'<b>¥'+it.p.toLocaleString('zh-CN')+'</b>':'—')+'</span></div>'
    +'</div>';
}

function render(){
  var list=sortList(filtered());
  var main=$('#main');
  if(!list.length){ main.innerHTML='<div class="empty">没有匹配的结果，试试放宽筛选条件。</div>'; return; }
  var html='';
  if(state.tab==='lens'){
    LENS_CATS.forEach(function(c){
      var sub=list.filter(function(it){return it.t===c;});
      if(!sub.length) return;
      html+='<section class="section"><h2>'+c+'镜头<span class="num">'+sub.length+' 款</span></h2><div class="grid">'+sub.map(cardHTML).join('')+'</div></section>';
    });
  } else {
    CAM_CLS.forEach(function(c){
      var sub=list.filter(function(it){return it.cls===c[0];});
      if(!sub.length) return;
      html+='<section class="section"><h2>'+c[1]+'<span class="num">'+sub.length+' 款</span></h2><div class="grid">'+sub.map(cardHTML).join('')+'</div></section>';
    });
  }
  main.innerHTML=html;
  /* 卡片点击 -> 详情 */
  main.querySelectorAll('.card').forEach(function(el){
    el.onclick=function(e){ if(e.target.closest('.addbtn')) return; openDetail(+el.getAttribute('data-id')); };
  });
  /* 加对比 */
  main.querySelectorAll('.addbtn').forEach(function(b){
    b.onclick=function(){ toggleTray(+b.getAttribute('data-add'), b); };
  });
}

/* ---------- 对比托盘 ---------- */
function curTray(){ return state.tab==='lens' ? state.lensTray : state.camTray; }
function allItems(){ return state.tab==='lens' ? LENSES : CAMERAS; }
function toggleTray(id, btn){
  var tray=curTray(), list=allItems(), it=list.find(function(x){return x.id===id;});
  var i=tray.findIndex(function(x){return x.id===id;});
  if(i>=0){ tray.splice(i,1); if(btn){btn.classList.remove('in'); btn.textContent='+'; btn.title='加入对比';} }
  else{
    if(tray.length>=4){ toast('最多同时对比 4 件'); return; }
    tray.push(it);
    if(btn){btn.classList.add('in'); btn.textContent='✓'; btn.title='移出对比';}
  }
  renderTray();
}
function renderTray(){
  var tray=curTray();
  var t=$('#tray'), info=$('#trayInfo'), slots=$('#traySlots'), go=$('#cmpGo');
  t.classList.toggle('show', tray.length>0);
  if(!tray.length) return;
  var type=state.tab==='lens'?'镜头':'相机';
  info.innerHTML=type+'对比 <b>'+tray.length+'/4</b>';
  slots.innerHTML='';
  for(var i=0;i<4;i++){
    var it=tray[i];
    var d=document.createElement('div');
    d.className='slot'+(it?' full':'');
    if(it){ d.textContent=it.name; d.title='点击移出'; d.onclick=function(id){return function(){toggleTray(id);};}(it.id); }
    else d.textContent='+';
    slots.appendChild(d);
  }
  go.disabled=tray.length<2;
  go.style.opacity=tray.length<2?'.45':'1';
}

/* ---------- 详情弹窗 ---------- */
function barHTML(lb,v){ return '<div class="score-row"><span class="lb">'+lb+'</span><span class="bar"><i style="width:'+v*10+'%"></i></span><span class="v">'+v.toFixed(1)+'</span></div>'; }
function openDetail(id){
  var list=allItems(), it=list.find(function(x){return x.id===id;});
  if(!it) return;
  var isLens=state.tab==='lens';
  var rows='';
  if(isLens){
    rows=[
      ['品牌',it.b],['类型',it.t+'镜头'+(it.g?' · '+it.g:'')],['焦距',it.fl],['最大光圈',it.ap],
      ['光圈叶片',it.bl?it.bl+' 片':'—'],['镜组结构',it.el||'—'],['最近对焦距离',it.mfd||'—'],
      ['最大放大倍率',it.mag||'—'],['滤镜口径',it.f?it.f+'mm':'—'],['重量',it.w?it.w+' g':'—'],
      ['对焦马达',it.af||'—'],['适用画幅',it.fm],['发布年份',yn(it.y)],['参考价（二手）',px(it.p)]
    ];
    var scoreHTML=barHTML('成像素质',it.r.s)+barHTML('性价比',it.r.v)+barHTML('虚化',it.r.b)+barHTML('做工',it.r.q)+barHTML('对焦',it.r.a);
  } else {
    rows=[
      ['品牌',it.b],['定位',it.cls.replace('数码-','').replace('胶片-','')],['画幅',it.fm],['有效像素',it.px||'—'],
      ['传感器',it.sns||'—'],['感光度',it.iso||'—'],['快门速度',it.sh||'—'],['连拍速度',it.fps||'—'],
      ['对焦点',it.afp||'—'],['视频',it.v||'—'],['屏幕',it.sc||'—'],['重量',it.wt?it.wt+' g':'—'],
      ['存储',it.card||'—'],['发布年份',yn(it.y)],['参考价（二手）',px(it.p)]
    ];
    var scoreHTML=barHTML('画质',it.r.s)+barHTML('性价比',it.r.v)+barHTML('做工',it.r.q)+barHTML('对焦',it.r.a)+barHTML('视频',it.r.m);
  }
  var o=overall(it), o1=o.toFixed(1);
  var verdict = o>=8.5?'顶级之选':o>=8?'强烈推荐':o>=7.5?'值得入手':o>=7?'中规中矩':'谨慎选择';
  var tags=isLens
    ? '<span class="tag">'+esc(it.fl)+'</span><span class="tag">'+esc(it.ap)+'</span><span class="tag">'+esc(it.fm)+'</span>'
    : '<span class="tag">'+esc(it.px||'')+'</span><span class="tag">'+esc(it.fm||'')+'</span><span class="tag">'+esc(it.y||'')+'</span>';
  $('#detailBox').innerHTML =
    '<button class="close" id="mClose">✕</button>'
    +'<div class="m-head"><div class="brand">'+esc(it.b)+'</div><h2>'+esc(it.name)+'</h2></div>'
    +'<div class="m-tags">'+tags+'</div>'
    +'<div class="overall"><div class="big">'+o1+'</div><div class="txt">综合评分 / 10<br><span style="font-size:14px;color:#ffd81e">'+stars(it)+'</span> · '+verdict+'</div></div>'
    +(it.d?'<div class="m-desc">'+esc(it.d)+'</div>':'')
    +'<div class="m-cols"><div><table class="spec-table">'+rows.map(function(r){return '<tr><td>'+r[0]+'</td><td>'+esc(r[1])+'</td></tr>';}).join('')+'</table></div>'
    +'<div class="score-panel"><h4>编辑评分</h4>'+scoreHTML+'</div></div>'
    +'<div class="m-foot"><button class="btn-main" id="mAdd">加入对比</button><button class="btn-ghost" id="mDone">关闭</button></div>';
  $('#detailBg').classList.add('show');
  $('#mClose').onclick=function(){$('#detailBg').classList.remove('show');};
  $('#mDone').onclick=function(){$('#detailBg').classList.remove('show');};
  $('#mAdd').onclick=function(){
    var tray=curTray();
    if(tray.some(function(x){return x.id===it.id;})){ toast('已在对比列表中'); return; }
    toggleTray(it.id);
    $('#mAdd').textContent='已加入对比 ✓';
    $('#detailBg').classList.remove('show');
  };
  $('#detailBg').onclick=function(e){ if(e.target===this) this.classList.remove('show'); };
}

/* ---------- 对比弹窗 ---------- */
function cmpRow(label, get, bestDir){
  var items=curTray();
  if(!items.length) return '';
  var vals=items.map(get);
  var bestI=-1, bestV;
  vals.forEach(function(v,i){
    if(v==null||v===undefined||v===''||v==='—') return;
    if(bestI<0 || (bestDir==='min'? v<bestV : v>bestV)){ bestI=i; bestV=v; }
  });
  var tds=vals.map(function(v,i){ var cls=(i===bestI && bestI>=0)?' class="best"':''; return '<td'+cls+'>'+esc(v)+'</td>'; }).join('');
  return '<tr><td class="row-label">'+label+'</td>'+tds+'</tr>';
}
function openCompare(){
  var items=curTray();
  if(items.length<2){ toast('至少选择 2 件才能对比'); return; }
  var isLens=state.tab==='lens';
  var head='<tr><th style="text-align:left;min-width:96px">'+ (isLens?'镜头':'相机') +'</th>'
    + items.map(function(it){ return '<th>'+esc(it.b)+'<span class="sub">'+esc(it.name)+'</span><span class="x" data-x="'+it.id+'">✕</span></th>'; }).join('') +'</tr>';
  var rows=[];
  function L(lb,get,dir){ rows.push(cmpRow(lb,get,dir)); }
  L('品牌',function(it){return it.b;});
  if(isLens){
    rows.push('<tr class="section-label"><td colspan="'+(items.length+1)+'">基本参数</td></tr>');
    L('类型',function(it){return it.t;});
    L('焦距',function(it){return it.fl;});
    L('最大光圈',function(it){return it.ap;});
    L('光圈叶片',function(it){return it.bl?it.bl+' 片':'';});
    L('镜组结构',function(it){return it.el;});
    L('最近对焦',function(it){return it.mfd;},'min');
    L('最大放大倍率',function(it){return it.mag;},'max');
    L('滤镜口径',function(it){return it.f?it.f+'mm':'';});
    L('重量',function(it){return it.w?it.w+' g':'';},'min');
    L('对焦马达',function(it){return it.af;});
    L('适用画幅',function(it){return it.fm;});
    L('发布年份',function(it){return it.y;},'max');
    L('参考价 ¥',function(it){return it.p?it.p.toLocaleString('zh-CN'):'';},'min');
    rows.push('<tr class="section-label"><td colspan="'+(items.length+1)+'">评分对比（0–10）</td></tr>');
    L('成像素质',function(it){return it.r.s.toFixed(1);},'max');
    L('性价比',function(it){return it.r.v.toFixed(1);},'max');
    L('虚化',function(it){return it.r.b.toFixed(1);},'max');
    L('做工',function(it){return it.r.q.toFixed(1);},'max');
    L('对焦',function(it){return it.r.a.toFixed(1);},'max');
  } else {
    rows.push('<tr class="section-label"><td colspan="'+(items.length+1)+'">基本参数</td></tr>');
    L('定位',function(it){return it.cls.replace('数码-','').replace('胶片-','');});
    L('画幅',function(it){return it.fm;});
    L('有效像素',function(it){return it.px;});
    L('传感器',function(it){return it.sns;});
    L('感光度',function(it){return it.iso;});
    L('快门速度',function(it){return it.sh;});
    L('连拍速度',function(it){return it.fps;});
    L('对焦点',function(it){return it.afp;});
    L('视频',function(it){return it.v;});
    L('屏幕',function(it){return it.sc;});
    L('重量',function(it){return it.wt?it.wt+' g':'';},'min');
    L('存储',function(it){return it.card;});
    L('发布年份',function(it){return it.y;},'max');
    L('参考价 ¥',function(it){return it.p?it.p.toLocaleString('zh-CN'):'';},'min');
    rows.push('<tr class="section-label"><td colspan="'+(items.length+1)+'">评分对比（0–10）</td></tr>');
    L('画质',function(it){return it.r.s.toFixed(1);},'max');
    L('性价比',function(it){return it.r.v.toFixed(1);},'max');
    L('做工',function(it){return it.r.q.toFixed(1);},'max');
    L('对焦',function(it){return it.r.a.toFixed(1);},'max');
    L('视频能力',function(it){return it.r.m.toFixed(1);},'max');
  }
  rows.push('<tr class="section-label"><td colspan="'+(items.length+1)+'">综合</td></tr>');
  rows.push(cmpRow('综合评分',function(it){return overall(it).toFixed(1);},'max'));
  $('#cmpBox').innerHTML='<button class="close" id="cmpClose">✕</button>'
    +'<h2 style="margin-bottom:4px">'+(isLens?'镜头':'相机')+'对比</h2>'
    +'<p style="color:var(--sub);font-size:12.5px;margin-bottom:12px">标注 ★ 的单元格为该行最优值'+(isLens?'（重量/价格/最近对焦越低越好，其余越高越好）':'（重量/价格越低越好，其余越高越好）')+'。</p>'
    +'<div class="cmp-wrap"><table class="cmp-table">'+head+rows.join('')+'</table></div>'
    +'<p class="cmp-note">评分与价格为编辑参考数据，仅供参考；请结合实际需求与样张做最终判断。</p>';
  $('#cmpBg').classList.add('show');
  $('#cmpClose').onclick=function(){$('#cmpBg').classList.remove('show');};
  $('#cmpBg').onclick=function(e){ if(e.target===this) this.classList.remove('show'); };
  $('#cmpBox').querySelectorAll('.x').forEach(function(b){
    b.onclick=function(){ toggleTray(+b.getAttribute('data-x')); if(curTray().length>=2) openCompare(); else $('#cmpBg').classList.remove('show'); };
  });
}

/* ---------- 事件绑定 ---------- */
function bindEvents(){
  document.querySelectorAll('nav button').forEach(function(b){
    b.onclick=function(){
      state.tab=b.getAttribute('data-tab');
      document.querySelectorAll('nav button').forEach(function(x){x.classList.toggle('on',x===b);});
      state.cat='全部'; state.brand='全部'; state.fm='全部'; state.q='';
      $('#q').value='';
      buildToolbar(); render(); renderTray();
    };
  });
  var deb;
  $('#q').addEventListener('input',function(){ clearTimeout(deb); deb=setTimeout(function(){ state.q=$('#q').value.trim(); render(); },180); });
  $('#brand').addEventListener('change',function(){ state.brand=this.value; render(); });
  $('#format').addEventListener('change',function(){ state.fm=this.value==='全部画幅'?'全部':this.value; render(); });
  $('#sort').addEventListener('change',function(){ state.sort=this.value; render(); });
  $('#cmpGo').onclick=openCompare;
  $('#cmpClear').onclick=function(){ var t=curTray(); t.length=0; renderTray(); render(); };
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ $('#detailBg').classList.remove('show'); $('#cmpBg').classList.remove('show'); } });
}

/* ---------- 启动 ---------- */
function init(){
  var sort=$('#sort');
  sort.innerHTML='<option>默认排序</option><option>价格↑</option><option>价格↓</option><option>评分</option><option>年份↑</option><option>年份↓</option>';
  sort.value='默认排序';
  bindEvents();
  buildToolbar();
  render();
  renderTray();
}
init();
})();
