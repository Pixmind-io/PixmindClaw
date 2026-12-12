import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp, readdir, readFile, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join, resolve} from 'node:path'

const script = (skill, file) => resolve('skills/pixmind-' + skill + '/scripts/' + file)
const run = (cmd, ...args) => execFileSync(cmd, args, {encoding:'utf8', stdio:'pipe'})
test('independent skill directories', async () => {
  const names = (await readdir('skills')).filter(n => n.startsWith('pixmind-'))
  assert.equal(names.length,30)
  for (const name of names) {
    const doc = await readFile('skills/'+name+'/SKILL.md','utf8')
    assert.ok(doc.includes('name: '+name))
    if (!['pixmind-image','pixmind-wechat-creator','pixmind-image-compress'].includes(name)) {
      const summary = doc.split('\n').find(line => line.startsWith('description:'))
      assert.ok(summary && !/\p{Script=Han}/u.test(summary), name)
    }
    for (const [,file] of doc.matchAll(/\{baseDir\}\/scripts\/([\w.-]+)/g)) {
      assert.ok((await readFile('skills/'+name+'/scripts/'+file)).length)
    }
  }
})
test('edit, reference, analysis and resume use separate payloads', async t => {
  process.env.PIXMIND_API_KEY='fixture'
  const calls=[]
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    calls.push([url,opts.body && JSON.parse(opts.body)])
    return Response.json({code:1000,data:{taskId:9,status:'processing'}})
  })
  for(const [skill,mode] of [['ai-video-editor','edit'],['video-remake','reference'],['advanced-video-remake','reference'],['video-analyzer','analyze']]){
    const {main} = await import(new URL('../skills/pixmind-'+skill+'/scripts/pixmind.mjs',import.meta.url))
    const args=['--url','https://example.com/demo.mp4',...(mode==='analyze'?[]:['--prompt','rain'])]
    await assert.rejects(main(args),/--yes/)
    const count=calls.length
    await main([...args,'--yes'])
    assert.equal(calls.length,count+1)
    const [url,body]=calls.at(-1)
    if(mode==='analyze') assert.ok(url.endsWith('/video-to-prompt'))
    else {
      assert.equal(body.omni_reference_task_type,mode)
      assert.equal(body.duration,mode==='edit'?-1:5)
    }
    await main(['--task-id','9'])
    assert.equal(calls.at(-1)[1],undefined)
    assert.ok(calls.at(-1)[0].endsWith('/tasks/9'))
  }
})
test('produce real video, GIF, split clips and text without overwriting originals',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'pixmind clips '))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const src=join(dir,'source.mp4')
  run('ffmpeg','-v','error','-f','lavfi','-i','testsrc2=s=160x120:d=2:r=10','-f','lavfi','-i','sine=d=2','-c:v','libx264',src)
  for (const [skill,ext,args,width] of [
    ['video-editor','mp4',['--speed','2','--crop','120:100:0:0'],120],
    ['video-enhancer','mp4',[],160],['video-upscaler','mp4',['--scale','2'],320],
    ['video-to-gif','gif',['--width','96'],96],['remove-video-subtitle','mp4',['--region','5:5:40:20'],160],
    ['video-background-remover','mov',['--key','00ff00'],160],
    ['video-splitter','mp4',['--cuts','1'],160]
  ]){
    const out=join(dir,skill+'.'+ext)
    const command=['python',script(skill,'media.py'),src,out,...args]
    run(...command)
    const files=skill==='video-splitter'?[1,2].map(i=>out.replace('.mp4','-00'+i+'.mp4')):[out]
    for(const file of files) assert.equal(+run('ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width','-of','csv=p=0',file),width)
    assert.throws(()=>run(...command))
  }
  const dual = join(dir,'dual.mp4'), clean = join(dir,'clean.mp4')
  run('ffmpeg','-v','error','-i',src,'-map','0:v','-map','0:a','-map','0:a','-c','copy',dual)
  run('python',script('remove-video-subtitle','media.py'),dual,clean)
  assert.equal(run('ffprobe','-v','error','-select_streams','a','-show_entries','stream=index','-of','csv=p=0',clean).trim().split('\n').length,2)
  const srt=join(dir,'sample.srt'),txt=join(dir,'output.txt')
  await writeFile(srt,'1\n00:00:00,000 --> 00:00:01,000\nHello 世界\n')
  run('python',script('video-to-text','captions.py'),srt,txt)
  assert.equal((await readFile(txt,'utf8')).trim(),'Hello 世界')
})

test('validate platform caption sources before any software download',()=>{
  for (const skill of ['youtube-transcript','tiktok-summary']) {
    assert.throws(()=>run('python',script(skill,'captions.py'),'https://youtube.com.example.org/v','sample.srt','--lang','en'),/public HTTPS/)
  }
})
test('stop a failed task without submitting again', async t=>{
  process.env.PIXMIND_API_KEY='fixture'
  const {main} = await import('../skills/pixmind-advanced-video-remake/scripts/pixmind.mjs')
  const calls=[]
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    calls.push(opts)
    return Response.json({code:1000,data:{taskId:42,status:'failed',errorMessage:'fixture'}})
  })
  const result = await main(['--task-id','42','--yes','--url','https://example.com/video.mp4'])
  assert.equal(result.status,'failed')
  assert.equal(calls.length,1)
  assert.equal(calls[0].method,'GET')
  await assert.rejects(main(['--analyze','--prompt','test','--yes','--url','https://example.com/v']),/Separate/)
  assert.equal(calls.length,1)
})
