'use strict'
const FarsiFix = (() => {
  const digit = /[0-9۰-۹٠-٩]/g
  const numeric = /[0-9۰-۹٠-٩]/.source
  const protectedPatterns = [
    /```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\r\n]*`/g,
    /^(?:[ \t]*(?:const |let |var |function |import |from |def |class |return |SELECT |INSERT |UPDATE |DELETE |#include|\/\/|[#$] |<\/?[a-z!]|[\w.$]+\s*\(|[\w.$]+[ \t]*=)| {4}|\t).*$/gim,
    /<[^<>\n]+>|\b[\w.$]+\([^()\n]*\)|[{}][^\r\n]*[{}]/g,
    /(?:\b[a-z][\w+.-]*:\/\/|www\.)[^\s،؛؟<>]+|(?<![^\s،؛؟<>])[^\s@،؛؟<>]+@[^\s@،؛؟<>]+|\b(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s،؛؟]*)?/gi,
    /(?:[a-z]:[\\/]|\\\\)[^\r\n"<>|]*?(?:\.[a-z0-9]{1,10}(?=\s|$|[،؛؟])|(?=[\r\n"<>|]|$))|(?:^|[\s"'(])(?:~?\/|\.{1,2}[\\/])[^\s]+|(?<![^\s،؛؟])[^\s،؛؟]*[\\/][^\s،؛؟]+/gim,
    new RegExp('(?:v(?:ersion)?[ \\t]*|نسخه[ٔ‌ی]*[ \\t]+)'+numeric+'+(?:[._-]'+numeric+'+)*','gi'),
    new RegExp('(?<!'+numeric+')'+numeric+'+(?:[.,٫٬:/–-]'+numeric+'+)+','g'),
    new RegExp('[+＋]?\\(?'+numeric+'(?:[ ()–.\\t-]*'+numeric+'){6,}\\)?','g'),
    /(?:تلفن|شماره|تماس|موبایل|داخلی|تاریخ)[ :：\t]*[+()۰-۹٠-٩0-9][۰-۹٠-٩0-9 .()/-]*[۰-۹٠-٩0-9)]/g,
    /(?:^|[ \t])(?:[۰-۹٠-٩0-9]{1,2}\s+)?(?:فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)[ \t]+[0-9۰-۹٠-٩]{2,4}/gm,
    /[a-z_$][\w۰-۹٠-٩.-]*|(?<![0-9۰-۹٠-٩])[0-9۰-۹٠-٩]+[a-z_][\w.-]*/gi,
    /^[ \t]*[۰-۹٠-٩0-9]+[.)‌-]/gm
  ]
  const list = /^\s*(?:[-–—*+#•▪◦●]|[۰-۹٠-٩0-9]+[.)،-]|[آ-یA-Za-z]\))/
  const marks = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g
  const names = {1564:'ALM',8206:'LRM',8207:'RLM',8234:'LRE',8235:'RLE',8236:'PDF',8237:'LRO',8238:'RLO',8294:'LRI',8295:'RLI',8296:'FSI',8297:'PDI'}
  function analyze(source, options={}, accepted=new Set()) {
    if(options.strip || options.spaces){
      const after=options.spaces?' ':''
      const reason=options.spaces?'تبدیل نیم‌فاصله به فاصلهٔ معمولی':'حذف نیم‌فاصله (U+200C)'
      const edits=Array.from(source.matchAll(/\u200c/g),(m,i)=>({
        start:m.index,offset:m.index-i*(1-after.length),before:m[0],after,reason
      }))
      return {output:source.replace(/\u200c/g,after),edits,suggestions:[],warnings:inspect(source)}
    }
    return clean(source,options,accepted)
  }
  function inspect(source){
    return Array.from(source.matchAll(marks),m=>({start:m.index,reason:'جهت‌نمای نامرئی '+names[m[0].charCodeAt()]+' (U+'+m[0].charCodeAt().toString(16).toUpperCase().padStart(4,'0')+')'}))
  }
  // Only propose moves when a Persian date label anchors the detached day.
  // Never infer missing digits or move content across paragraph boundaries.
  function splitDate(line,base){
    const match=line.match(/^([ \t]*)([0-9۰-۹٠-٩]{4})[ \t]*(?:(می[ ‌]?باشد|است|بود|خواهد بود)[ \t]*[.۔]?[ \t]*)?\/[ \t]*([0-9۰-۹٠-٩]{1,2})[ \t]*\/[ \t]+(.{0,500}?(?:متولد|تاریخ|مورخ|تولد|صدور|انقضا|ثبت|پایان)[ \t]+)([0-9۰-۹٠-٩]{1,2})(?=$|[ \t.،؛؟])/u)
    if(!match) return
    const [whole,indent,year,ending,month,middle,day]=match
    const num=s=>Number(s.replace(digit,d=>String(d.charCodeAt(0)&15)))
    if(num(year)<1200 || num(year)>2199 || num(month)<1 || num(month)>12 || num(day)<1 || num(day)>31 || /[\/\\@<>]/.test(middle)) return
    const prefix=whole.slice(indent.length,whole.length-middle.length-day.length)
    const tail=ending?' '+prefix.slice(year.length,prefix.indexOf('/')).trim():''
    const date=year+'/'+month+'/'+day
    const start=base+indent.length
    const id='date-'+start
    return {id,start,date,before:whole.slice(indent.length),after:middle+date+tail,
      reason:'تاریخ جداشده در متن PDF',parts:[
        {start,before:prefix,after:'',reason:'انتقال بخش ابتدایی تاریخ',id},
        {start:base+whole.length-day.length,before:day,after:date+tail,reason:'اتصال تاریخ و بازگرداندن پایان جمله',id}
      ]}
  }
  function clean(source, options, accepted) {
    const mask = new Uint8Array(source.length)
    for (const pattern of protectedPatterns)
      for (const m of source.matchAll(pattern)) mask.fill(1,m.index,m.index+m[0].length)
    const edits=[], suggestions=[], warnings=inspect(source)
    function change(start,before,after,reason,kind='') {
      if(before===after || mask.subarray(start,start+before.length).includes(1)) return
      const id=kind+'-'+start
      const item={start,before,after,reason,id}
      if(kind) suggestions.push(item)
      if(!kind || accepted.has(id)) edits.push(item)
    }
    let previous='', previousEnd=-1
    for(const lineMatch of source.matchAll(/[^\r\n]+|\r\n|[\r\n]/g)){
      const line=lineMatch[0], base=lineMatch.index
      if (/^[\r\n]/.test(line)) continue
      const repair=splitDate(line,base)
      if(repair && !mask[repair.start+repair.parts[0].before.length]){
        warnings.push(repair)
        for(const part of repair.parts){
          mask.fill(1,part.start,part.start+part.before.length)
          if(accepted.has(repair.id)) edits.push(part)
        }
      }else if(/^[ \t]*[0-9۰-۹٠-٩]{4}[^/\r\n]{0,22}\/[ \t]*[0-9۰-۹٠-٩]{1,2}[ \t]*\/[ \t]*(?:$|[آ-ی])/.test(line)){
        warnings.push({start:base,reason:'تاریخ ناقص یا جابه‌جا است. جای روز را در سند اصلی بررسی کنید.'})
      }
      const possibleArabic=/[أإةىًٌٍَُِّْ]|(?:^|\s)(?:في|على|هذا|هذه|منذ|الذي|التي|اللغة)(?=\s|$)/.test(line)
      if(possibleArabic && /[يك]/.test(line)) warnings.push({start:base,reason:'زبان این خط ممکن است عربی باشد. «ي» و «ك» را دستی بررسی کنید.'})
      if(options.letters!==false && !possibleArabic)
        for(const m of line.matchAll(/[يك]/g)) change(base+m.index,m[0],m[0]==='ي'?'ی':'ک','تبدیل حرف عربی به فارسی')
      if(options.trim!==false){
        const end=line.match(/[ \t]+$/)
        if(end) change(base+end.index,end[0],'','حذف فاصلهٔ انتهای خط')
      }
      if(options.spacing!==false){
        for(const m of line.matchAll(/[ \t]+/g)){
          const left=line[m.index-1], right=line[m.index+m[0].length]
          if(left && right && /[،؛؟]/.test(right)) change(base+m.index,m[0],'','حذف فاصلهٔ پیش از نشانه')
          else if(left && right && /[،؛؟]/.test(left)) change(base+m.index,m[0],' ','تنظیم فاصلهٔ پس از نشانه')
        }
        for(const m of line.matchAll(/[،؛؟](?=[\p{L}\p{N}«(])/gu))
          if(!mask[base+m.index]) change(base+m.index+1,'',' ','افزودن فاصله پس از نشانه')
      }
      if(options.digits){
        for(const m of line.matchAll(digit))
          change(base+m.index,m[0],String.fromCharCode((options.digits==='latin'?48:1776)+(m[0].charCodeAt()&15)),'یکدست‌سازی رقم در نثر','digit')
      }
      if(options.zwnj){
        for(const m of line.matchAll(/(?:^|[\s«(])(ن?م[یي]) +(?=(?:روم|روی|رود|رویم|روید|روند|[کك]ن(?:م|[یي]|د|[یي]م|[یي]د|ند)|خواهم|شود|شوم|شوند|بینم|نویسم|خوانم|توانم|دانم)(?![\p{L}\u200c]))/gu)){
          const gap=m[0].match(/ +$/)[0]
          change(base+m.index+m[0].length-gap.length,gap,'‌','نیم‌فاصله پس از پیشوند فعل','zwnj')
        }
      }
      const br=source[base-2]==='\r' && source[base-1]==='\n'?'\r\n':source[base-1]
      if(options.join && previous && previousEnd===base-br.length &&
          !list.test(previous) && !list.test(line) && /[آ-ی،][ \t]*$/.test(previous) && /^[آ-ی]/.test(line) &&
          !mask[base-1] && !mask[base] && !mask[base-br.length-1])
        change(base-br.length,br,options.trim===false && /[ \t]$/.test(previous)?'':' ','اتصال احتمالی دو خط PDF','join')
      const odd=line.match(/[\uFB50-\uFDFF\uFE70-\uFEFC\uFFFD]|(?:[آ-ی] ){4}[آ-ی]|(?:^|\s)(?:مالس|یسراف|تسا|نیا|نتم)(?=\s|$|[.،])/)
      if(odd) warnings.push({start:base+odd.index,reason:'احتمال خرابی ترتیب حروف یا استخراج PDF. با اصل سند مقایسه و دستی ویرایش کنید.'})
      previous=line
      previousEnd=base+line.length
    }
    edits.sort((a,b)=>a.start-b.start || a.before.length-b.before.length)
    suggestions.sort((a,b)=>a.start-b.start)
    let output='', cursor=0
    for(const e of edits){
      output+=source.slice(cursor,e.start)
      e.offset=output.length
      output+=e.after
      cursor=e.start+e.before.length
    }
    warnings.sort((a,b)=>a.start-b.start)
    return {output:output+source.slice(cursor),edits,suggestions,warnings}
  }
  return {analyze}
})()
if(typeof module!=='undefined') module.exports=FarsiFix
