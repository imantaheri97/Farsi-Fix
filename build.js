// Build a portable document using only Node's standard library.
const fs=require('node:fs')
const crypto=require('node:crypto')
const read=path=>fs.readFileSync(path,'utf8').replaceAll('\r\n','\n')
const css=read('style.css').replace(/url\((fonts\/[^)]+)\)/g,(_,path)=>
  'url(data:font/woff2;base64,'+fs.readFileSync(path).toString('base64')+')')
const js=['engine.js','app.js'].map(read).join('\n;\n')
const hash=code=>"'sha256-"+crypto.createHash('sha256').update(code).digest('base64')+"'"
const page=read('index.html')
  .replace("script-src 'self'; style-src 'self'; font-src 'self'",`script-src ${hash(js)}; style-src ${hash(css)}; font-src data:`)
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<script src="engine.js"></script><script src="app.js"></script>',()=>'<script>'+js+'</script>')
fs.writeFileSync('Farsi-Fix.html',page+'\n<!--\n'+read('LICENSE')+'\n'+read('fonts/LICENSE')+'\n-->\n')
