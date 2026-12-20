const test=require('node:test')
const assert=require('node:assert/strict')
const {analyze}=require('./engine')
const optional={digits:'fa',zwnj:true,join:true}

function applyAll(text,opts){
  const choices=new Set(analyze(text,opts).suggestions.map(s=>s.id))
  return analyze(text,opts,choices).output
}
function verify(input,expected,opts={}){
  const first=applyAll(input,opts)
  assert.equal(first,expected)
  assert.equal(applyAll(first,opts),first,'اجرای دوم باید بی‌اثر باشد')
}
for(const text of [
  'نسخهٔ v2.1.0 (ویندوز 11)',
  'دما ۳۶٫۵ درجه است',
  'لینک https://example.com/a?q=1 و ایمیل test@example.com',
  'مسیر C:\\Users\\Demo\\file.txt',
  'تاریخ 1402/03/11 و 2024-06-14 و 12 مهر 1403',
  'تلفن +98 912 123 4567 یا 021-1234 5678',
  'کد `مي روم ،يك 123` و https://example.org/يك?q=5',
  'const x = "يك ،دو 343"  \n```js\nمي روم 1  \n```',
  'مسیر /tmp/يك/123.txt و C:\\My Files\\يك 123.txt',
  'نسخه 12 و v2.1.0 و دما 36.5 و ۳۶٫۵'
]){
  test(text,()=>{
    verify(text,text)
    if(!text.includes('ویندوز')){
      verify(text,text,optional)
      verify(text,text,{...optional,digits:'latin'})
    }
  })
}
test('تنها رقم‌های نثر پس از قبول',()=>{
  const s='نسخهٔ v2.1.0 (ویندوز 11)'
  assert.equal(analyze(s,optional).output,s)
  verify(s,'نسخهٔ v2.1.0 (ویندوز ۱۱)',optional)
})
test('دو الگوی تاریخ شکسته با اطلاعات ساختگی و تأیید جداگانه',()=>{
  const text='۱۳۹۰/۰۴/ جشن کتاب مورخ ۱۲\n\n۱۴۰۳ می باشد . /۰۷/ مهلت ثبت تا تاریخ ۲۳'
  const r=analyze(text,optional)
  assert.equal(r.output,text)
  assert.equal(r.warnings.length,2)
  assert.equal(r.suggestions.length,0)
  const fixed=analyze(text,optional,new Set(r.warnings.map(w=>w.id)))
  assert.equal(fixed.output,'جشن کتاب مورخ ۱۳۹۰/۰۴/۱۲\n\nمهلت ثبت تا تاریخ ۱۴۰۳/۰۷/۲۳ می باشد .')
  verify(fixed.output,fixed.output,optional)
  assert.equal(analyze(text).output,text)
})
test('تاریخ سالم، تاریخ نامعتبر و کد تغییر نمی‌کنند',()=>{
  for(const text of ['تاریخ 1403/01/18','1401/15/ تاریخ 09','1390/06/ نامعلوم 27','1390/06/\n\nتاریخ 27','```\n1402/12/ تاریخ 23\n```']){
    assert.ok(!analyze(text).warnings.some(w=>w.date))
    verify(text,text)
  }
})
test('پاراگراف، فهرست، تلفن، شکست خط و نیم‌فاصله',()=>{
  const original='يك گزارش از 3 شهر  \r\nبه دستم رسید.\r\n\r\nتلفن 0912 345 6789\n\nمی‌روم و مي روم.\n1. سلام\n2. دنيا\n- پایان\n'
  verify(original,'یک گزارش از ۳ شهر به دستم رسید.\r\n\r\nتلفن 0912 345 6789\n\nمی‌روم و می‌روم.\n1. سلام\n2. دنیا\n- پایان\n',optional)
})
test('گزینه‌های مستقل',()=>{
  const s='يك ،سلام ؛  خوبی ؟  \n  \nپایان\t'
  verify(s,'یک، سلام؛ خوبی؟\n\nپایان')
  verify(s,'يك، سلام؛ خوبی؟\n\nپایان',{letters:false})
  verify(s,'یک ،سلام ؛  خوبی ؟\n\nپایان',{spacing:false})
  verify(s,'یک، سلام؛ خوبی؟  \n  \nپایان\t',{trim:false})
})
test('پذیرش مجزای پیشنهادها',()=>{
  const text='می روم و نمی دانم'
  const {suggestions}=analyze(text,optional)
  assert.equal(suggestions.length,2)
  assert.equal(analyze(text,optional,new Set([suggestions[1].id])).output,'می روم و نمی‌دانم')
})
test('حذف همهٔ نیم‌فاصله‌ها فقط در حالت صریح',()=>{
  const s='می‌روم‌‌!\n`يك‌دو`\u200f\u200d  '
  verify(s,'میروم!\n`يكدو`\u200f\u200d  ',{strip:true})
  assert.equal(analyze(s,{strip:true}).edits.length,4)
  assert.equal(analyze(s,{trim:false}).output,s)
})
test('جایگزینی تک‌تک نیم‌فاصله‌ها با فاصله بدون دست‌زدن به سایر نویسه‌ها',()=>{
  const s='😀کتاب‌ها‌‌ را می‌خوانم\n`يك‌دو`\u200f\u200d  '
  const options={spaces:true,...optional}
  verify(s,'😀کتاب ها   را می خوانم\n`يك دو`\u200f\u200d  ',options)
  const result=analyze(s,options)
  assert.equal(result.edits.length,5)
  assert.ok(result.edits.every(e=>e.start===e.offset && e.after===' ' && e.before==='‌'))
  assert.equal(result.warnings.length,1)
  assert.equal(result.suggestions.length,0)
})
test('هشدار بدون تغییر ترتیب یا پرانتز',()=>{
  const s='مالس (abc)\u200e\u2067ایران\u2069'
  verify(s,s)
  assert.equal(analyze(s).warnings.length,4)
})
test('مکان و دلیل هر اصلاح',()=>{
  const s='😀يك ،دو'
  const result=analyze(s)
  let reconstructed=s
  for(const e of result.edits.toReversed()){
    assert.ok(e.reason)
    assert.equal(s.slice(e.start,e.start+e.before.length),e.before)
    reconstructed=reconstructed.slice(0,e.start)+e.after+reconstructed.slice(e.start+e.before.length)
  }
  assert.equal(reconstructed,'😀یک، دو')
  assert.equal(reconstructed,result.output)
})
