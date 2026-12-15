import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {extname} from 'node:path'
import {styles} from './public/styles.mjs'
import {actions} from './public/actions.mjs'
const read = file=>readFileSync(new URL(file,import.meta.url))
const avatar=read('avatar.md').toString().split('\n').slice(1).join('\n').trim()
const key=process.env.OPENAI_API_KEY
let port=Number(process.env.PORT || 3198)
let host='127.0.0.1:'+port
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.json':'application/json'}
function getPrompt(id){
  const sticker=!Object.hasOwn(styles,id)
  return sticker?
    '第一张是宠物原照。只画最中心的一只宠物，保留物种、耳形、脸部花纹、毛色或羽色与独有特征。第二张仅参考蜡笔质感和头身比例，不照搬狗的外观或动作。画一枚大头小身的手绘聊天表情，深棕毛茸茸轮廓，彩铅晕染，夸张有神的眼睛。唯一动作：'+actions[id][1]+'。道具随物种自然适配。透明背景，主体居中，周围留足边距，四肢和道具完整。只输出单个角色的单幅表情，严禁拼图、分格、重复角色、对比照、文字、水印和背景图案。':
    avatar+'\n'+styles[id].join('。')
}
let busy=0
async function generate(req,res){
  if(req.headers.origin!=='http://'+host) return res.writeHead(403).end()
  if(!key) return res.writeHead(503).end('请先配置 OPENAI_API_KEY 并重启服务')
  const id=req.url.slice('/generate/'.length)
  const sticker=!Object.hasOwn(styles,id)
  if(sticker && !Object.hasOwn(actions,id)) return res.writeHead(400).end('未知表情')
  if(busy>=4) return res.writeHead(429).end('任务较多，请稍后重试')
  const chunks=[]
  let length=0
  for await(const part of req){
    if((length+=part.length)>10*1024*1024) return res.writeHead(413).end('照片请小于 10 MB')
    chunks.push(part)
  }
  const photo=Buffer.concat(chunks)
  const mime=photo.toString('hex',0,8).startsWith('ffd8ff')?'jpeg':photo.toString('hex',0,8)==='89504e470d0a1a0a'?'png':photo.toString('ascii',8,12)==='WEBP'?'webp':null
  if(!mime) return res.writeHead(400).end('请上传 JPG、PNG 或 WebP')
  const data=new FormData()
  const prompt=getPrompt(id)
  for(const [k,v] of Object.entries({model:'gpt-image-1.5',prompt,n:'1',size:'1024x1024',output_format:'png',quality:'medium',background:sticker?'transparent':'opaque'})) data.set(k,v)
  data.append('image[]',new Blob([photo],{type:'image/'+mime}),'photo.'+mime)
  data.append('image[]',new Blob([read('public/img/'+(sticker?'dog':'style-'+id)+'.png')],{type:'image/png'}),'style.png')
  busy++
  try{
    const answer=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+key},body:data,signal:AbortSignal.timeout(240000)})
    if(!answer.ok) return res.writeHead(502).end(({401:'请核对 API 密钥',403:'请检查模型访问权限',429:'请检查额度或稍后重试',400:'服务未接受请求，请检查照片或模型配置'})[answer.status]||'生成服务暂时不可用')
    const png=(await answer.json()).data[0].b64_json
    res.writeHead(200,{'Content-Type':'image/png'}).end(Buffer.from(png,'base64'))
  }finally{busy--}
}
const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  if(req.headers.host!==host) return res.writeHead(403).end()
  if(req.method==='POST' && req.url.startsWith('/generate/')){
    try{await generate(req,res)}catch{res.writeHead(502).end('生成超时或网络异常，请重试')}
    return
  }
  if(req.url.startsWith('/prompt/')){const id=req.url.slice(8);return res.end(Object.hasOwn(styles,id)||Object.hasOwn(actions,id)?getPrompt(id):'')}
  if(req.url==='/status') return res.end(JSON.stringify(!!key))
  let path=req.url.split('?')[0]
  if(path.endsWith('/')) path+='index.html'
  if(!/^\/[a-zA-Z0-9_/-]+\.[a-z]+$/.test(path)||!types[extname(path)]) return res.writeHead(404).end()
  try{
    const data=read('public'+path)
    res.writeHead(200,{'Content-Type':types[extname(path)]}).end(data)
  }catch{res.writeHead(404).end()}
})
function openSite(){
  console.log('它趣 http://'+host)
  if(process.argv.includes('--open') && process.platform==='win32'){
    spawn('explorer.exe',['http://'+host+'/'],{windowsHide:true}).on('error',()=>console.log('请在浏览器打开上方地址'))
  }
}
const first=port
server.on('error',async error=>{
  if(error.code!=='EADDRINUSE' && error.code!=='EACCES') throw error
  try{
    const r=await fetch('http://'+host+'/',{signal:AbortSignal.timeout(1800),redirect:'error'})
    if(r.ok && (await r.text()).includes('<title>它趣 · 宠物创作室</title>')){
      console.log('它趣已在运行。')
      openSite()
      return
    }
  }catch{}
  if(port>=first+8)throw error
  host='127.0.0.1:'+(++port)
  server.listen(port,'127.0.0.1')
})
server.on('listening',openSite)
server.listen(port,'127.0.0.1')
