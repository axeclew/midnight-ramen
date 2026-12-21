// Produce a double-clickable, offline edition with no external module requests.
import {readFileSync,writeFileSync} from 'node:fs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const three=read('three.module.js')
const boundary=three.lastIndexOf('export{')
if(boundary<0)throw Error('Unexpected Three.js export format')
const names=three.slice(boundary+7,three.lastIndexOf('}')).split(',').map(pair=>{
 const [local,alias]=pair.trim().split(' as ')
 return alias?alias+':'+local:local
})
const license=read('README.md').split('## Three.js license')[1]
const library='/* Three.js '+license+' */\nconst T=(()=>{'+three.slice(0,boundary)+'return {'+names.join(',')+'}})();'
const app=['drive.mjs','city.js','main.js'].map(file=>read(file).replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
new Function(library+"\n"+app)
const html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace('<script type="module" src="main.js"></script>',()=>'<script type="module">'+library+'\n'+app+'</script>')
const url='data:image/png;base64,'+readFileSync(new URL('sky.png',import.meta.url)).toString('base64')
writeFileSync(new URL('Midnight-Ramen.html',import.meta.url),html.replaceAll(/['"]sky\.png['"]/g,'skyURL').replace('const sky=',()=>"const skyURL='"+url+"';const sky="))
