import {defineConfig,loadEnv} from 'vite'
import {classroom} from './server/classroom.mjs'
import {workspace} from './server/workspace.mjs'
import {resolve} from 'node:path'
export default defineConfig(({mode})=>{
  function attach(server){
    const env=loadEnv(mode,process.cwd(),'GROQ_API_KEY')
    const studio=workspace()
    server.httpServer?.once('close',()=>studio.close())
    server.middlewares.use(classroom(env.GROQ_API_KEY,fetch,studio))
  }
  return {
  base: './',
  plugins:[{name:'classroom-local',configureServer:attach,configurePreviewServer:attach}],
  server:{watch:{ignored:['**/.workspace/**']},fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/.workspace/**','**/*.sqlite*']}},
  build: {assetsInlineLimit: 200000, modulePreload:false, chunkSizeWarningLimit: 900,
    rollupOptions:{input:{classroom:resolve('index.html'),studio:resolve('studio/index.html')}}}
}})
