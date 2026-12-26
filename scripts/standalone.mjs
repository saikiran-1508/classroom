// Bundle the local build for double-click play, including its font and licenses.
import {readFile, writeFile} from 'node:fs/promises'
const read = name => readFile(name, 'utf8')
let html=await read('dist/index.html')
const js = html.match(/<script[^>]*src="\.\/([^"]+)"[^>]*><\/script>/)
const css=html.match(/<link[^>]*href="\.\/([^"]+\.css)"[^>]*>/)
if (!js || !css) throw new Error('Expected one Vite entry and one stylesheet')
const code=await read('dist/'+js[1])
const style=await read('dist/'+css[1])
html=html.replace(js[0],'').replace(css[0],()=>'<style>'+style+'</style>')
const licenses=await Promise.all(['three','@fontsource-variable/dm-sans'].map(n=>read('node_modules/'+n+'/LICENSE')))
html=html.replace('</body>',()=>'<script type="module">'+code.replaceAll('</script','<\\/script')+'</script></body>')
await writeFile('Play Classroom.html',html+'\n<!--\n'+licenses.join('\n')+'\n-->')
