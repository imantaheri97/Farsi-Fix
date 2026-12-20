'use strict'
const $=id=>document.getElementById(id)
const paths={
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .4-1 2 M12 17h.01',
  text:'M4 7V4h16v3M12 4v16M8 20h8',
  paste:'M8 5H5q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-2 M8 3h7v4H8z M7 12h8M7 16h5',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  file:'M5 2h9l5 5v15H5z M14 2v6h5 M9 12h6M9 16h5',
  arrow:'M20 12H4m7-7-7 7 7 7',
  spark:'M10 4Q11 13 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 4ZM19 1v6m-3-3h6M4 3v4M2 5h4',
  right:'M3 5h18M9 10h12M3 15h18M9 20h12',
  left:'M3 5h18M3 10h12M3 15h18M3 20h12',
  diff:'M3 7h17l-4-4M21 17H4l4 4',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  copy:'M10 9h9q2 0 2 2v8q0 2-2 2h-9q-2 0-2-2v-8q0-2 2-2M15 6V3H3v12h2',
  shield:'M12 2 3 6q0 13 9 16 9-3 9-16z M8 12l3 3 5-6',
  sliders:'M3 7h4m6 0h8M3 17h9m6 0h3M13 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M18 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  close:'M5 5l14 14M5 19 19 5'
}
for(const el of document.querySelectorAll('[data-i]')){
  el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[el.dataset.i]+'"/></svg>')
}
const sample='سلام ،امروز يك خبر خوب دارم!\nنسخهٔ v2.1.0 (ویندوز 11) منتشر شد.\n\nبرای دریافت فایل ،روی لينك زیر کلیک کنید.\nhttps://example.com/download'
const source=$('source'), output=$('output'), modal=$('modal'), body=$('body')
const accepted=new Set(), rejected=new Set()
const fa=n=>n.toLocaleString('fa-IR')
let result, timer, demo=true
function expand(on){
  document.body.classList.toggle('expanded',on)
  $('expand').setAttribute('aria-pressed',String(on))
  $('expand').querySelector('span').textContent=on?'خروج':'تمام‌صفحه'
  window.scrollTo(0,0)
}
$('expand').onclick=async()=>{
  const on=!document.body.classList.contains('expanded')
  expand(on)
  try{
    if(on) await document.documentElement.requestFullscreen()
    else if(document.fullscreenElement) await document.exitFullscreen()
  }catch{ /* The expanded layout also works without native fullscreen. */ }
}
document.onfullscreenchange=()=>expand(!!document.fullscreenElement)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !modal.open && document.body.classList.contains('expanded')) expand(false)
})
function notify(message){
  $('toast').textContent=message
  clearTimeout(timer)
  timer=setTimeout(()=>$('toast').textContent='',3500)
}
function element(parent,tag,value,cls=''){
  const el=document.createElement(tag)
  el.className=cls
  el.textContent=value
  parent.append(el)
  return el
}
function button(parent,text,action,cls=''){
  element(parent,'button',text,cls).onclick=action
}
function openPanel(title){
  $('bulk').hidden=true
  $('bulk').replaceChildren()
  $('title').textContent=title
  body.replaceChildren()
  body.scrollTop=0
  if(!modal.open) modal.showModal()
}
$('close').onclick=()=>modal.close()
modal.onclick=e=>{
  const {left,right,top,bottom}=modal.getBoundingClientRect()
  if(e.target===modal && (e.clientX<left || e.clientX>right || e.clientY<top || e.clientY>bottom)) modal.close()
}
function appendPreview(text){
  let from=0
  for(const m of text.matchAll(/[0-9۰-۹٠-٩]{4}\/[0-9۰-۹٠-٩]{1,2}\/[0-9۰-۹٠-٩]{1,2}/g)){
    output.append(text.slice(from,m.index))
    element(output,'bdi',m[0]).dir='ltr'
    from=m.index+m[0].length
  }
  output.append(text.slice(from))
}
function render(){
  $('found').hidden=true
  const settings={strip:$('strip').checked,spaces:$('spaces').checked}
  for(const input of document.querySelectorAll('.settings input,.settings select')){
    input.disabled=settings.strip || settings.spaces
    if(input.type==='checkbox') settings[input.id]=input.checked
  }
  if(settings.digits) settings.digits=$('target').value
  result=FarsiFix.analyze(source.value,settings,accepted)
  const {edits,suggestions,warnings}=result
  output.replaceChildren()
  let cursor=0
  for(const edit of edits){
    if(!edit.after) continue
    appendPreview(result.output.slice(cursor,edit.offset))
    const marked=element(output,'mark',edit.after)
    marked.title=edit.reason
    if(edit.id?.startsWith('date-')){
      const date=edit.after.split(' ')[0]
      marked.replaceChildren()
      element(marked,'bdi',date).dir='ltr'
      marked.append(edit.after.slice(date.length))
    }
    cursor=edit.offset+edit.after.length
  }
  appendPreview(result.output.slice(cursor))
  $('count').textContent=fa(Array.from(source.value).length)+' نویسه'
  $('stats').textContent=fa(edits.length)+' تغییر'
  const area=$('review')
  area.replaceChildren()
  area.hidden=!suggestions.length && !warnings.length && !settings.digits && !settings.zwnj && !settings.join
  const dates=warnings.filter(w=>w.date)
  if(warnings.length) button(area,dates.length?'بررسی تاریخ‌های PDF و هشدارها ('+fa(warnings.length)+')':fa(warnings.length)+' هشدار برای بررسی دستی',()=>details('warnings'))
  if(suggestions.length) button(area,'بررسی پیشنهادها · '+fa(groupedSuggestions().filter(s=>!accepted.has(s.id)&&!rejected.has(s.id)).length)+' در انتظار',reviewSuggestions,'reviewButton')
  else if(!area.hidden && !warnings.length) element(area,'small','پیشنهادی برای این متن پیدا نشد.')
}
function reset(){
  accepted.clear()
  rejected.clear()
  render()
}
function tab(show){
  $('workspace').classList.toggle('show',show)
  $('tabIn').classList.toggle('active',!show)
  $('tabOut').classList.toggle('active',show)
}
$('tabIn').onclick=()=>tab(false)
$('preview').onclick=$('tabOut').onclick=()=>{tab(true);output.focus({preventScroll:true})}
for(const dir of ['rtl','ltr']) $(dir).onclick=()=>{
  output.dir=dir
  for(const d of ['rtl','ltr']) $(d).setAttribute('aria-pressed',String(d===dir))
}
source.oninput=()=>{demo=false;reset()}
source.onpaste=()=>{if(demo) source.select()}
function replace(text,isDemo=false){
  source.value=text
  demo=isDemo
  tab(false)
  reset()
  source.focus()
  if(isDemo) source.select()
}
$('paste').onclick=async()=>{
  try{replace(await navigator.clipboard.readText())}
  catch{source.focus();source.select();notify('از گزینهٔ چسباندن دستگاه یا Ctrl+V استفاده کنید.')}
}
$('clear').onclick=()=>replace('')
$('sample').onclick=()=>{
  if(source.value && !demo){
    openPanel('متن نمونه جایگزین متن فعلی شود؟')
    button(body,'جایگزینی با نمونه',()=>{modal.close();replace(sample,true)},'border')
  }else replace(sample,true)
}
for(const input of document.querySelectorAll('input,select')) input.onchange=()=>{
  if(input.checked && input.closest('.strip')) $(input.id==='strip'?'spaces':'strip').checked=false
  const group=input.id==='target'||input.id==='digits'?'digit':input.id
  for(const set of [accepted,rejected]) for(const id of set) if(id.startsWith(group+'-')) set.delete(id)
  render()
}
function describe(s){
  if(!s) return '∅'
  return Array.from(s,c=>({' ':'فاصله','\t':'تب','\n':'شکست خط','‌':'نیم‌فاصله'}[c]||c)+' (U+'+c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')+')').join(' + ')
}
function comparison(parent,item){
  const {start,before,after}=item
  const left=source.value.slice(Math.max(0,start-19),start).split('\n').pop()
  const right=source.value.slice(start+before.length,start+before.length+19).split('\n')[0]
  for(const [label,value] of [['قبل',before],['بعد',after]]){
    const line=element(parent,'div','','example')
    element(line,'small',label)
    const phrase=element(line,'bdi',left)
    phrase.dir='rtl'
    element(phrase,'mark',value==='\n'?' ↵ ':value || '│')
    phrase.append(right)
  }
}
// Present consecutive digit edits as one decision, retaining exact character diffs.
function groupedSuggestions(){
  const groups=[]
  for(const item of result.suggestions){
    const last=groups.at(-1)
    if(item.id.startsWith('digit-') && last?.id.startsWith('digit-') &&
       item.start===last.start+last.before.length){
      last.before+=item.before
      last.after+=item.after
      last.ids.push(item.id)
    }else groups.push({...item,ids:[item.id]})
  }
  return groups
}
function reviewSuggestions(){
  openPanel('بررسی پیشنهادها')
  const bulk=$('bulk'), rows=groupedSuggestions()
  bulk.hidden=false
  const summary=element(bulk,'small','')
  const actions=element(bulk,'div','','choices')
  function update(){
    const yes=rows.filter(s=>accepted.has(s.id)).length
    const no=rows.filter(s=>rejected.has(s.id)).length
    summary.textContent=fa(rows.length-yes-no)+' در انتظار · '+fa(yes)+' قبول‌شده · '+fa(no)+' ردشده'
  }
  function all(accept){
    for(const {id} of result.suggestions){
      rejected.delete(id)
      if(accept) accepted.add(id)
      else accepted.delete(id)
    }
    render()
    reviewSuggestions()
  }
  button(actions,'قبول همه',()=>all(true),'accept')
  button(actions,'برگرداندن همه',()=>all(false))
  button(actions,'دیدن نتیجه',()=>{modal.close();tab(true);output.scrollIntoView({block:'center'})},'done')
  update()
  let pos=0
  function more(){
    const stop=Math.min(rows.length,pos+50)
    for(;pos<stop;pos++){
      const item=rows[pos], id=item.id
      const row=element(body,'section','','suggestion')
      element(row,'strong',item.reason)
      comparison(row,item)
      const controls=element(row,'div','','choices')
      function decide(set){
        for(const part of item.ids){
          accepted.delete(part)
          rejected.delete(part)
          set?.add(part)
        }
        render()
        update()
        draw()
      }
      function draw(){
        controls.replaceChildren()
        if(accepted.has(id)||rejected.has(id)){
          element(controls,'span',accepted.has(id)?'✓ قبول شد':'رد شد')
          button(controls,'برگرداندن',()=>decide(null))
        }else{
          button(controls,'قبول',()=>decide(accepted),'accept')
          button(controls,'رد',()=>decide(rejected))
        }
      }
      draw()
    }
    if(pos<rows.length) button(body,'نمایش بیشتر',e=>{e.currentTarget.remove();more()},'border')
  }
  more()
}
function locate(key,index){
  const rows=result[key], item=rows[index], start=item.start
  modal.close()
  tab(false)
  demo=false
  const found=$('found')
  found.hidden=false
  found.replaceChildren()
  const context=element(found,'div','','context')
  element(context,'strong',fa(index+1)+' از '+fa(rows.length)+' · '+item.reason)
  if(item.before!==undefined) comparison(context,item)
  else element(context,'bdi',source.value.slice(Math.max(0,start-18),start+24))
  const controls=element(found,'div','','choices')
  if(index) button(controls,'قبلی',()=>locate(key,index-1))
  if(index+1<rows.length) button(controls,'بعدی',()=>locate(key,index+1))
  button(controls,'فهرست',()=>details(key))
  button(controls,'بستن',()=>{found.hidden=true})
  // Match the textarea's soft wrapping, even for very long paragraphs.
  const mirror=element(document.body,'div',source.value.slice(0,start),'mirror')
  mirror.style.width=source.clientWidth+'px'
  const anchor=element(mirror,'span',source.value[start]||'\u200b')
  mirror.append(source.value.slice(start+1))
  const top=anchor.offsetTop
  mirror.remove()
  source.focus({preventScroll:true})
  const size=item.before?.length || (source.value.codePointAt(start)>65535?2:1)
  source.setSelectionRange(start,start+size)
  source.scrollTop=Math.max(0,top-source.clientHeight/2+20)
  found.scrollIntoView({block:'start'})
}
function details(key){
  openPanel(key==='edits'?'تغییرات اعمال‌شده':'بررسی دستی')
  const rows=result[key]
  if(!rows.length) element(body,'p','تغییری اعمال نشده است.')
  let pos=0,line=1,lineStart=0
  function more(){
    const limit=Math.min(rows.length,pos+100)
    for(;pos<limit;pos++){
      const index=pos, item=rows[index], {start}=item
      while(true){
        const next=source.value.indexOf('\n',lineStart)
        if(next<0 || next>=start) break
        line++;lineStart=next+1
      }
      const row=element(body,'section','','row')
      const desc=element(row,'div','')
      element(desc,'small','خط '+fa(line)+'، نویسهٔ '+fa(Array.from(source.value.slice(lineStart,start)).length+1)+' · '+item.reason)
      if(key==='edits'){
        comparison(desc,item)
        element(desc,'small','از '+describe(item.before)+' به '+describe(item.after))
      }else if(item.date){
        comparison(desc,item)
        element(desc,'small','با سند اصلی تطبیق دهید. این تغییر فقط با تأیید شما انجام می‌شود.')
        const actions=element(desc,'div','','choices')
        const drawDate=()=>{
          actions.replaceChildren()
          const active=accepted.has(item.id)
          element(actions,'bdi',item.date).dir='ltr'
          button(actions,active?'برگرداندن تاریخ':'اعمال این تاریخ',()=>{
            if(active) accepted.delete(item.id)
            else accepted.add(item.id)
            render()
            drawDate()
          },'accept')
        }
        drawDate()
      }else element(desc,'bdi',source.value.slice(Math.max(0,start-15),start+22))
      button(row,'یافتن در متن',()=>locate(key,index))
    }
    if(pos<rows.length) button(body,'موارد بیشتر',e=>{e.currentTarget.remove();more()},'border')
  }
  more()
}
$('changes').onclick=()=>details('edits')
$('copy').onclick=async()=>{
  if(!result.output) return notify('ابتدا متن را وارد کنید.')
  try{await navigator.clipboard.writeText(result.output);notify('متن کپی شد.')}
  catch{
    const field=element(document.body,'textarea',result.output)
    field.select()
    const ok=document.execCommand('copy')
    field.remove()
    if(!ok){tab(true);const selection=getSelection();selection.selectAllChildren(output)}
    notify(ok?'متن کپی شد.':'متن انتخاب شد. از گزینهٔ کپی دستگاه استفاده کنید.')
  }
}
function save(html){
  const text=html?'<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Farsi Fix</title><div style="white-space:pre-wrap;overflow-wrap:anywhere;font:18px/2 Tahoma,sans-serif">'+result.output.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</div></html>':result.output
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:(html?'text/html':'text/plain')+';charset=utf-8'}))
  a.download='farsi-fix.'+(html?'html':'txt')
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  modal.close()
}
$('download').onclick=()=>{
  if(!result.output) return notify('ابتدا متن را وارد کنید.')
  openPanel('دانلود خروجی')
  button(body,'متن ساده (TXT · UTF-8)',()=>save(false),'border')
  button(body,'صفحهٔ راست‌به‌چپ (HTML)',()=>save(true),'border')
}
$('help').onclick=()=>{
  openPanel('راهنمای فارسیِ به‌هم‌ریخته')
  for(const line of [
    'متن نمونه را با متن خود جایگزین کنید. پیش‌نمایش زنده است. دکمه‌های جهت فقط نحوهٔ نمایش را عوض می‌کنند. رنگ بنفش نویسه‌های تازه را نشان می‌دهد.',
    '«نمایش تغییرات» و سپس «یافتن در متن» را بزنید. برای درج، خط عمودی جای اضافه شدن نویسه و رنگ زرد نویسهٔ کناری را نشان می‌دهد. ∅ یعنی جای خالی.',
    'در «بررسی پیشنهادها» قبل و بعد را مقایسه کنید. «قبول همه» همهٔ موارد فهرست را اعمال می‌کند. «برگرداندن همه» همهٔ تصمیم‌های این فهرست را پاک می‌کند. ویرایش متن اصلی تصمیم‌های قبلی را پاک می‌کند.',
    'اگر روز و سال در یک خط از هم جدا شده باشند، روی «بررسی تاریخ‌های PDF و هشدارها» بزنید و نتیجه را با سند مقایسه کنید. هر تاریخ تأیید جداگانه می‌خواهد.',
    'جهت‌نماها حفظ می‌شوند. تشخیص کد، زبان و خرابی PDF تقریبی است. کد را بین بک‌تیک بگذارید. اگر حروف واقعاً جابه‌جا شده‌اند، متن اصلی را با سند مقایسه و دستی اصلاح کنید.',
    'متن به جایی ارسال یا در برنامه ذخیره نمی‌شود. ظاهر متن ساده به برنامهٔ مقصد بستگی دارد.'
  ]) element(body,'p',line)
}
source.value=sample
render()
