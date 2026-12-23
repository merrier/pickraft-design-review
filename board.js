import {invitation,openLink,remember} from './invite.js'
const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const symbols={
 search:'M20 20l-5-5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
 panels:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
 chat:'M21 14a4 4 0 0 1-4 4H9l-6 4V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4zM8 9h8M8 13h4',
 page:'M6 2.5h12a1 1 0 0 1 1 1v17a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1zM10 18.5h4',
 prev:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 fit:'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',
 check:'M5 12l4.5 4.5L19 7',close:'M6 6l12 12M6 18L18 6',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
 menu:'M3 5h18M3 12h18M3 19h18', refresh:'M4 9a8.5 8.5 0 0 1 15-3l1 2m0-5v5h-5M20 15a8.5 8.5 0 0 1-15 3l-1-2m0 5v-5h5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .6-1 1.2-1 2M12 17h.01',
 pin:'M12 22S4.5 15 4.5 10a7.5 7.5 0 1 1 15 0c0 5-7.5 12-7.5 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 moon:'M20 15a9 9 0 0 1-11-11A9 9 0 1 0 20 15Z',
 photo:'M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7M4 17l6-6 9 9M16 6h6m-3-3v6'
}
const icon=(name,n=18,cls='')=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[name]+'"/></svg>'
const btn=(name,act,label,cls='',disabled=false)=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+(label?'aria-label="'+label+'" title="'+label+'"':'')+(disabled?' disabled':'')+'>'+name+'</button>'
const ib=(name,act,label,disabled)=>btn(icon(name),act,label,'icon',disabled)
const labels={owner:'负责人',designer:'设计师',agent:'AI',pending:'待决定',accepted:'已采纳',later:'暂缓',rejected:'未采纳',review:'待复验',done:'已通过',accept:'采纳',reject:'不采纳',reply:'回复',approve:'复验通过',return:'继续调整',reopen:'重新打开',submit:'提交复验'}
const num=n=>'D'+String(n).padStart(3,'0'),status=s=>'<span class="status '+s+'">'+labels[s]+'</span>'
const base='https://pickraft-review.halegazelle128.chatgpt.site/v1/'
const requested=new URLSearchParams(location.hash.slice(1)).get('scene')
let key=openLink()
window.addEventListener('hashchange',()=>{
 if(invitation(new URL(location.href))!==null)location.reload()
})
let current=requested,tab='pages',filter='',focus=null,scale=1,busy=false,model=[],version='',board={issues:[],history:[],checks:[],extra:[]},toastTimer,sequence=0
let results=[],invalid=false
const collapsed=new Set(),drafts=new Map(),pictures=new Map()
const all=()=>[...model,...board.extra.map(item=>({...item,group:'补充截图',mode:'协作成员上传',extra:true,theme:'light'}))]
const selected=()=>all().find(c=>c.id===current)
const issues=s=>board.issues.filter(i=>i.scene===s)
const checked=s=>board.checks.some(c=>c.scene===s)
const finished=s=>checked(s)||(issues(s).length&&issues(s).every(i=>i.state==='done'||i.state==='rejected'))
const draft=()=>drafts.get(current)||{}
const setDraft=data=>drafts.set(current,{...draft(),...data})
const description=s=>s.state+(s.theme==='dark'&&!s.state.includes('深色')?' · 深色':'')
const byId=n=>board.issues.find(i=>i.id===Number(n))
const publicImage=s=>'./images/'+encodeURIComponent(s.file)
const date=time=>new Date(time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})
function toast(text){
 $('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500)
}
async function api(path,body,secret=key){
 const form=body instanceof FormData
 const r=await fetch(base+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+secret,...(body&&!form?{'Content-Type':'application/json'}:{})},body:!body?undefined:form?body:JSON.stringify(body),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:globalThis.AbortSignal?.timeout?.(15000)})
 if(!r.ok){const message=(await r.json().catch(()=>null))?.error||'服务暂时不可用';throw Object.assign(new Error(message),{status:r.status})}
 return path.startsWith('files/')?r.blob():r.json()
}
function resolveImages(root=document){
 for(const img of root.querySelectorAll('img[data-src]')){
  const file=img.dataset.src
  if(!pictures.has(file))pictures.set(file,api('files/'+file).then(blob=>URL.createObjectURL(blob)))
  pictures.get(file).then(url=>{if(img.isConnected)img.src=url}).catch(()=>{pictures.delete(file);img.alt='图片读取失败'})
 }
}
function image(s){return s.extra?'data-src="'+esc(s.file)+'"':'src="'+publicImage(s)+'"'}
function closeMenu(){$('backdrop').hidden=true;document.body.classList.remove('open')}
function openMenu(){$('backdrop').hidden=false;document.body.classList.add('open');if(innerWidth>760)$('search').focus()}
function choose(id,pin=null){
 if(!all().some(c=>c.id===id))return
 current=id;focus=pin;scale=1;closeMenu();render()
 if(!selected().extra)history.replaceState(null,'',location.pathname+'?scene='+encodeURIComponent(current))
 $('stage').scrollTo(0,0);$('thread').scrollTop=0
 if(pin)$('issue-'+pin)?.scrollIntoView({block:'nearest'})
}
function view(mode){
 tab=mode;filter='';$('search').value='';$('tree').scrollTop=0;render()
 if(matchMedia('(max-width:1040px)').matches)openMenu()
}
async function refresh(silent=false){
 if(!key)return
 const count=++sequence
 if(!board.role&&invalid){invalid=false;render()}
 try{
  const response=await api('board')
  if(count!==sequence)return
  if(silent&&($('modal').open||document.activeElement?.matches('input,textarea')||(!invalid&&JSON.stringify(board)===JSON.stringify(response))))return
  invalid=false;board=response;remember(key)
  if($('modal').open&&$('join'))$('modal').close()
  if(model.length&&!selected())current=model[0].id
  render()
 }catch(e){
  if(count!==sequence)return
  invalid=true
  if(e.status===401){
   remember('');key='';board={issues:[],history:[],checks:[],extra:[]};tab='pages';filter='';focus=null
  }
  if(!board.role)render()
  if(!silent)toast(e.status?e.message:'协作服务暂时无法连接，请重试')
 }
}
async function write(data,after,path='change'){
 if(busy)return
 busy=true
 try{
  const result=await api(path,data)
  $('modal').close()
  after?.(result)
  await refresh()
  if(invalid)toast('已保存，请刷新核对')
 }catch(e){
  const msg=e.status?e.message:'连接中断，请刷新核对后重试'
  if($('modal').open&&$('error'))$('error').textContent=msg
  else toast(msg)
  if(e.status===409){$('modal').close();toast(msg);await refresh()}
 }finally{busy=false}
}
function tabs(){
 $('tabs').innerHTML=btn(icon('panels')+'场景走查','pages','',''+(tab==='pages'?'active':''))+(board.role?btn(icon('chat')+'全部建议 '+board.issues.length,'issues','',tab==='issues'?'active':''):'')
 $('login').disabled=!!key&&!board.role&&!invalid
 $('login').innerHTML=icon('user',17)+(board.role?labels[board.role]:key?(invalid?'重新连接':'正在加入…'):'协作登录')
 $('extra').hidden=!board.role
 $('stats').innerHTML='<div class="flex spread"><h2>小程序场景</h2><span class="version">v'+esc(version)+'</span></div><p>'+new Set(model.map(i=>i.route)).size+' 个页面 · '+all().length+' 个场景'+(board.role?' · 已核对 '+all().filter(i=>finished(i.id)).length:'')+'</p>'+(board.role?'<div class="meter"><i style="width:'+100*all().filter(i=>finished(i.id)).length/all().length+'%"></i></div>':'')
}
function tree(){
 const q=$('search').value.trim().toLowerCase(),match=s=>s&&[s.group,s.title,description(s),s.note,s.route,s.id].join(' ').toLowerCase().includes(q)
 const options=tab==='pages'?(board.role?['','open','checked','dark']:['','dark']):['','pending','accepted','review','done','later','rejected']
 const titles={...labels,open:'待走查',checked:'已核对',dark:'深色','':'全部'}
 $('filters').innerHTML=options.map(k=>btn(titles[k]+(tab==='issues'&&k?' '+board.issues.filter(i=>i.state===k).length:''),'filter:'+k,'',filter===k?'active':'')).join('')
 let html=''
 if(tab==='issues'){
  results=board.issues.filter(i=>(!filter||i.state===filter)&&(match(all().find(s=>s.id===i.scene))||(num(i.id)+' '+i.body).toLowerCase().includes(q)))
  html=results.map(i=>{
   const s=all().find(s=>s.id===i.scene)
   return btn('<div class="flex spread"><b>'+num(i.id)+'</b>'+status(i.state)+'</div><p>'+esc(i.body)+'</p><span class="ellipsis">'+esc(s?s.title+' · '+description(s):i.scene)+'</span>','issue:'+i.id,'','queue '+(focus===i.id?'active':''))
  }).join('')
 }else{
  results=all().filter(s=>match(s)&&(!filter||filter==='dark'&&s.theme==='dark'||filter==='checked'&&finished(s.id)||filter==='open'&&!finished(s.id)))
  for(const g of new Set(results.map(s=>s.group))){
   const rows=results.filter(t=>t.group===g),fold=collapsed.has(g)&&!q
   html+=btn(icon(fold?'next':'down',15)+esc(g)+'<b>'+rows.length+'</b>','fold:'+esc(g),'','group')
   if(fold)continue
   for(const t of new Set(rows.map(s=>s.title))){
    const items=rows.filter(s=>s.title===t),picked=items.some(s=>s.id===current)
    const done=items.every(s=>finished(s.id))
    html+=btn(icon(done?'check':'page',17,done?'green':'')+'<span>'+esc(t)+'</span><b>'+items.length+'</b>','pick:'+items[0].id,'','row '+(picked?'active':''))
   }
  }
 }
 $('tree').innerHTML=html||'<div class="blank">'+(tab==='issues'?'暂无符合条件的建议':'没有找到相关场景')+'</div>'
}
function variants(){
 const s=selected();if(!s)return[]
 const group=all().filter(i=>i.group===s.group&&i.title===s.title)
 const filtered=tab==='pages'?group.filter(i=>results.some(r=>r.id===i.id)):[]
 return filtered.some(i=>i.id===s.id)?filtered:group
}
function strip(){
 const s=selected(),rows=variants(),list=tab==='pages'&&results.some(s=>s.id===current)?results:all()
 $('strip').innerHTML=ib('prev','prev','上一个场景',current===list[0]?.id)+'<div id="variants">'+rows.map(v=>btn('<img '+image(v)+' alt=""><span><b>'+esc(description(v))+'</b><small>'+(board.role?(finished(v.id)?'已核对':issues(v.id).length?issues(v.id).length+' 条建议':'待走查'):v.theme==='dark'?'深色模式':'浅色模式')+'</small></span>','pick:'+v.id,'','variant '+(s.id===v.id?'active':''))).join('')+'</div>'+ib('next','next','下一个场景',current===list.at(-1)?.id)
 const bar=$('variants'),active=bar.querySelector('.active')
 if(active)bar.scrollLeft+=active.getBoundingClientRect().left-bar.getBoundingClientRect().left-(bar.clientWidth-active.offsetWidth)/2
}
function resize(){
 const stage=$('stage'),im=$('phone')
 if(!im?.naturalHeight)return
 const css=getComputedStyle(stage)
 const w=stage.clientWidth-parseFloat(css.paddingLeft)*2,h=stage.clientHeight-parseFloat(css.paddingTop)*2
 const fit=Math.min(w,h*im.naturalWidth/im.naturalHeight)
 $('canvas').style.width=Math.round(fit*scale)+'px'
}
function pins(){
 const make=(p,text,cls,act,tip)=>'<button type="button" class="pin '+cls+'" style="left:'+p.x+'%;top:'+p.y+'%" aria-label="'+tip+'" data-act="'+act+'">'+text+'</button>'
 const notes=issues(current).filter(i=>i.x!==null)
 $('pins').innerHTML=notes.map(i=>make(i,i.id,(focus===i.id?'focus ':'')+(i.state==='done'?'closed':''),'locate:'+i.id,'查看 '+num(i.id))).join('')+(draft().pt?make(draft().pt,'+','draft','clear','新标注'):'')
}
function canvas(){
 const s=selected()
 $('crumb').innerHTML='<span>'+esc(s.group)+'</span>'+icon('next',14)+'<strong>'+esc(s.title)+'</strong>'+icon('next',14)+'<span>'+esc(description(s))+'</span>'
 $('zoom').innerHTML=ib('minus','minus','缩小',scale<=.65)+btn(Math.round(scale*100)+'%','fit','恢复适应窗口','')+ib('plus','plus','放大',scale>=3)+'<span class="divider"></span>'+ib('fit','fit','适应窗口')
 if($('phone')?.dataset.id!==s.id){
  $('canvas').style.width=''
  $('canvas').innerHTML='<div class="shot"><img '+image(s)+' data-id="'+s.id+'" id="phone" alt="'+esc(s.title+'，'+description(s))+'" draggable="false"><div id="pins"></div></div>'
  $('phone').onload=resize
  $('phone').onerror=()=>toast('未加载到截图，请刷新重试')
 }
 $('phone').parentNode.classList.toggle('mark',!!board.role)
 pins();resize()
}
function mark(x,y){
 if(!board.role)return access()
 setDraft({pt:x==null?null:{x,y}});focus=null
 pins();thread();$('note').focus()
}
function navigate(delta){
 const list=tab==='pages'&&results.some(s=>s.id===current)?results:all(),i=list.findIndex(x=>x.id===current)
 if(list[i+delta]){
  if(tab!=='pages'){filter='';$('search').value='';tab='pages'}collapsed.delete(list[i+delta].group);choose(list[i+delta].id)
  $('tree').querySelector('.active')?.scrollIntoView({block:'nearest'})
 }
}
function render(){
 if(!model.length)return
 if(!selected())current=model[0].id
 tabs();tree();canvas();strip();thread();resolveImages()
}

function issueView(i){
 const history=board.history.filter(h=>h.issue===i.id)
 let actions=['reply']
 if(board.role==='owner'){
  if(['pending','later','accepted','rejected'].includes(i.state)){
   if(i.state!=='accepted')actions.unshift('accept')
   else actions.unshift('submit')
   if(i.state!=='later')actions.push('later')
   if(i.state!=='rejected')actions.push('reject')
  }
  if(i.state==='done')actions.push('reopen')
 }else if(i.state==='review')actions=['approve','return','reply']
 const trail=history.map(h=>'<div class="event"><small>'+labels[h.author]+' · '+labels[h.action]+' · '+date(h.time)+'</small>'+(h.note?'<div>'+esc(h.note)+'</div>':'')+(h.image?btn('查看前后对比','compare:'+h.issue+':'+h.revision,'','link'):'')+'</div>').join('')
 return '<article id="issue-'+i.id+'" class="issue '+(i.id===focus?'active':'')+'"><div class="flex spread">'+btn((i.x==null?'整页':icon('pin',16))+' '+num(i.id),'locate:'+i.id,'定位建议','link')+status(i.state)+'</div><p>'+esc(i.body)+'</p><small>'+labels[i.author]+' · '+date(i.created)+'</small>'+trail+'<div class="buttons">'+actions.map(a=>btn(labels[a],'action:'+i.id+':'+a,'',a==='accept'||a==='approve'||a==='submit'?'primary':'outline')).join('')+'</div></article>'
}
function thread(){
 const s=selected(),items=issues(current),d=draft(),ok=checked(current)
 const heading='<h1>'+esc(s.title)+' · '+esc(description(s))+'</h1><div class="meta">'+(s.theme==='dark'?icon('moon',15)+'深色 · ':'')+esc(s.mode)+(s.extra?'':' · '+s.w+' × '+s.h)+'</div>'+(s.note?'<p class="note">'+esc(s.note)+'</p>':'')
 if(key&&!board.role){
  $('thread').innerHTML=heading+'<div class="section" role="status"><h2>'+(invalid?'暂时无法连接协作服务':'正在加入协作…')+'</h2>'+(invalid?'<p class="note">请检查网络后重试，无需重新输入链接。</p>'+btn('重新连接','access','','primary'):'')+'</div>'
  return
 }
 if(!board.role){
  $('thread').innerHTML=heading+'<div class="section"><h2>设计建议</h2><div class="notice">'+icon('pin',21)+'<h3>在截图上标注问题</h3><p>使用专属协作链接进入后，点击截图定位，写下遇到的问题和期望效果。</p>'+btn('进入协作','access','','primary')+'</div></div><div class="section"><h3>本轮走查</h3><p class="note">逐页查看常规流程、弹窗和异常状态。下方缩略图可以切换同一页面的不同状态。</p><p class="note">截图来自微信开发者工具，使用隔离的测试数据。系统权限、分享和手势请在真机复核。</p></div>'
  return
 }
 const prompt=d.pt?icon('pin',16)+' 已定位 · '+d.pt.x+'% / '+d.pt.y+'%':'点击画面标注，或直接写整页意见'
 $('thread').innerHTML=heading+'<div class="section"><div class="flex spread"><h2>设计建议 <span class="count">'+items.length+'</span></h2>'+ib('refresh','refresh','同步反馈')+'</div>'+
 '<form class="entry" id="entry"><div class="flex spread"><label for="note">'+prompt+'</label>'+(d.pt?btn('清除','clear','','link'):'')+'</div><textarea rows="3" maxlength="1600" id="note" placeholder="哪里不够清楚？希望怎样调整？"></textarea>'+
 '<div class="flex spread"><small>'+(d.pt?'位置标注':'整页建议')+'</small><button id="submit" class="primary" type="submit">提交建议</button></div></form>'+
 (!items.length?btn(icon('check')+(ok?'已看，无问题 · 撤销':'已看，没有问题'),'check','',ok?'done checked':'done outline'):'')+'</div>'+
 '<div id="items" class="section">'+(items.length?items.map(issueView).join(''):'<div class="blank">'+icon('chat',25)+'这个场景还没有建议</div>')+'</div>'
 $('note').value=d.text||'';$('submit').disabled=!d.text?.trim()
 $('note').oninput=e=>{setDraft({text:e.target.value,nonce:null});$('submit').disabled=!e.target.value.trim()}
 $('entry').onsubmit=e=>{
  e.preventDefault();const data=draft(),id=current
  if(!data.text?.trim())return
  const nonce=data.nonce||crypto.randomUUID();setDraft({nonce})
  write({action:'pin',scene:id,version:s.extra?'补充截图':version,body:data.text.trim(),x:data.pt?.x??null,y:data.pt?.y??null,nonce},r=>{
   drafts.delete(id);if(current===id)focus=r.id;toast('已提交，等待负责人决定')
  })
 }
}
function modal(title,html,cls=''){
 const panel=$('modal')
 panel.className=cls
 panel.innerHTML='<div class="flex spread"><h2>'+esc(title)+'</h2>'+ib('close','close','关闭')+'</div>'+html+'<p id="error" role="alert" style="color:var(--accent)"></p>'
 if(!panel.open)panel.showModal()
 resolveImages(panel)
}
const fileField='<label>截图（PNG 或 JPG，最多 5 MB）<input type="file" accept="image/png,image/jpeg" id="file" class="field" required></label><small>请先遮挡个人资料和订单编号。仅协作成员可见。</small>'
function fileOk(){
 const f=$('file')?.files[0]
 if(f&&(['image/png','image/jpeg'].includes(f.type))&&f.size<=5242880)return true
 $('error').textContent='请选择 5 MB 以内的 PNG 或 JPG 文件';return false
}
function extra(){
 modal('补充截图','<form id="extraForm"><label>页面<input class="field" name="title" maxlength="44" required placeholder="例如，任务详情"></label><label>场景与设备<input class="field" name="state" maxlength="44" required placeholder="例如，保存权限拒绝 · iOS"></label>'+fileField+'<p><button class="primary">添加到本轮走查</button></p></form>')
 $('extraForm').onsubmit=e=>{
  e.preventDefault();if(!fileOk())return
  const data=new FormData(e.target);data.set('image',$('file').files[0])
  write(data,r=>{current=r.id;scale=1;tab='pages';filter='';$('search').value='';toast('已添加到补充截图')},'extra')
 }
}
function decision(i,action){
 const must=['reply','return','submit'].includes(action)
 modal(num(i.id)+' · '+labels[action],'<p>'+esc(i.body)+'</p>'+(action==='accept'?'<p class="sub">采纳后，AI 可以读取这条建议及讨论。实际改动会在你发起修改任务后进行。</p>':'')+'<form id="decision"><label>'+(action==='submit'?'修改说明':must?'填写说明':'补充说明（选填）')+'<textarea id="comment" rows="3" maxlength="1600" '+(must?'required':'')+'></textarea></label>'+(action==='submit'?fileField:'')+'<p><button class="primary">'+(action==='reply'?'发送回复':'确认'+labels[action])+'</button></p></form>')
 $('decision').onsubmit=e=>{
  e.preventDefault();const input={id:i.id,revision:i.revision,action,note:$('comment').value.trim()}
  if(must&&!input.note){$('error').textContent='请填写说明';return}
  let body=input
  if(action==='submit'){
   if(!fileOk())return
   body=new FormData();body.append('image',$('file').files[0]);body.append('data',JSON.stringify(input))
  }
  write(body,()=>{focus=i.id;toast('已保存 · '+labels[action])})
 }
}
function compare(id,revision){
 const item=board.history.find(h=>h.issue===id&&h.revision===revision)
 modal(num(id)+' · 修改对比','<p class="sub">'+esc(item.note)+'</p><div class="pair"><div>改前<img '+image(selected())+' alt="改前截图"></div><div>改后<img data-src="'+esc(item.image)+'" alt="改后截图"></div></div>','compare')
}
function access(){
 if(key&&!board.role){if(invalid)refresh();return}
 if(board.role){
  modal('当前身份 · '+labels[board.role],'<p>协作链接相当于访问凭证，请勿公开。退出会清除当前标签页的登录状态和未提交草稿。</p><p>'+btn('退出协作','logout','','outline')+'</p>');return
 }
 modal('进入协作','<p class="sub">粘贴负责人提供的完整专属链接。公开访客可以浏览截图，协作成员可以标注和查看反馈。</p><form id="join"><input class="field" id="pass" type="password" required autocomplete="off" aria-label="专属链接" placeholder="专属链接"><button class="primary">进入工作台</button></form>')
 $('join').onsubmit=async e=>{
  e.preventDefault()
  const input=$('pass').value.trim()
  let token
  try{token=/^[0-9a-f]{64}$/.test(input)?input:invitation(new URL(input))}catch{}
  if(!token){$('error').textContent='链接格式不正确';return}
  try{
   const res=await api('board',null,token)
   key=token;remember(key);board=res;sequence++;invalid=false;$('modal').close();render()
  }catch(e){$('error').textContent=e.status?e.message:'暂时无法连接，请稍后重试'}
 }
}
function guide(){
 modal('使用说明','<p>选择页面，在底部缩略图切换场景。可用左右方向键逐张查看，点加号放大截图。</p><p><b>设计师</b>　点击画面标注，也可以写整页意见。看过且无需调整的场景可以标记「已看，没有问题」。</p><p><b>负责人</b>　在「全部建议」决定采纳、暂缓或不采纳。AI 读取已采纳建议，提交修改说明和改后截图。</p><p><b>复验</b>　查看前后对比，设计师可通过或说明需要继续调整的地方。退回后由负责人重新决定。</p><p class="sub">开发者工具使用隔离数据。相册授权、微信分享、订阅通知和实际设备适配请另做真机确认。</p>')
}
$('guide').innerHTML=icon('help',20);$('lens').innerHTML=icon('search',17);$('menu').innerHTML=icon('menu')
$('guide').onclick=guide;$('login').onclick=()=>invalid&&key?refresh():access();$('extra').onclick=extra
$('menu').onclick=openMenu;$('backdrop').onclick=closeMenu
$('search').oninput=()=>{tree();$('tree').scrollTop=0;strip();resolveImages()}
$('canvas').onclick=e=>{
 if(e.target.id!=='phone')return
 const r=e.target.getBoundingClientRect()
 mark(+(100*(e.clientX-r.left)/r.width).toFixed(1),+(100*(e.clientY-r.top)/r.height).toFixed(1))
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]')
 if(!el||busy)return
 const [act,id,a]=el.dataset.act.split(':')
 switch(act){
  case 'pick':choose(id);break
  case 'prev':navigate(-1);break
  case 'next':navigate(1);break
  case 'minus':case 'plus':case 'fit':
   scale=act==='fit'?1:Math.max(.65,Math.min(3,scale+(act==='plus'?.25:-.25)));canvas();break
  case 'fold':if(collapsed.has(id))collapsed.delete(id);else collapsed.add(id);tree();break
  case 'filter':filter=id;tree();$('tree').scrollTop=0;strip();resolveImages();break
  case 'pages':case 'issues':view(act);break
  case 'issue':case 'locate':{
   const pin=byId(id);choose(pin.scene,pin.id)
   if(pin.x!=null)$('pins').querySelector('.focus')?.scrollIntoView({block:'nearest',inline:'nearest'})
   if(matchMedia('(max-width:760px)').matches&&act==='locate')$('issue-'+id)?.scrollIntoView({block:'nearest'})
   break
  }
  case 'clear':mark(null,null);break
  case 'refresh':refresh();break
  case 'check':write({action:'check',scene:current,checked:!checked(current)},()=>toast('走查状态已记录'));break
  case 'action':decision(byId(id),a);break
  case 'compare':compare(+id,+a);break
  case 'access':access();break
  case 'logout':remember('');location.replace(location.pathname+'?scene='+encodeURIComponent(current));break
  case 'close':$('modal').close()
 }
})
document.addEventListener('keydown',e=>{
 if($('modal').open||e.target.matches('input,textarea')||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape')closeMenu()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')navigate(e.key==='ArrowRight'?1:-1)
})
window.addEventListener('online',()=>{if(key&&invalid)refresh()})
window.addEventListener('beforeunload',e=>{if([...drafts.values()].some(d=>d.text?.trim())){e.preventDefault();e.returnValue=''}})
new ResizeObserver(resize).observe($('stage'))
async function init(){
 const auth=key?refresh():null
 const r=await fetch('./scenes.json',{cache:'no-cache'})
 const data=await r.json();version=data.version;model=data.scenes
 current=current||new URLSearchParams(location.search).get('scene')||'discover'
 render();await auth
 if(key&&!board.role&&invalid)setTimeout(()=>{if(key&&!board.role&&invalid)refresh()},1200)
 setInterval(()=>{if(key&&!busy&&!document.hidden&&!$('modal').open&&!document.activeElement?.matches('textarea,input'))refresh(true)},20000)
}
init().catch(()=>{$('tree').innerHTML='<p class="blank">场景加载失败，请刷新页面。</p>'})

