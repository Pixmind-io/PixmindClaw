import {mkdir, readFile, writeFile} from 'node:fs/promises'

// Each ClawHub archive is installed in isolation. Keep one editable source per helper.
const targets = {
  "pixmind-video-background-remover": ["media.py","local"],
  "pixmind-ai-video-editor": ["pixmind.mjs","edit"],
  "pixmind-video-remake": ["pixmind.mjs","remake"],
  "pixmind-advanced-video-remake": ["pixmind.mjs","advanced"],
  "pixmind-video-editor": ["media.py","local"],
  "pixmind-video-splitter": ["media.py","local"],
  "pixmind-video-enhancer": ["media.py","local"],
  "pixmind-video-upscaler": ["media.py","local"],
  "pixmind-video-to-gif": ["media.py","local"],
  "pixmind-remove-video-subtitle": ["media.py","local"],
  "pixmind-drama-storyboard": ["pixmind.mjs","analyze"],
  "pixmind-video-to-script": ["pixmind.mjs","analyze"],
  "pixmind-video-analyzer": ["pixmind.mjs","analyze"],
  "pixmind-ugc-ad-analyzer": ["pixmind.mjs","analyze"],
  "pixmind-facebook-ad-analyzer": ["pixmind.mjs","analyze"],
  "pixmind-tiktok-ad-analyzer": ["pixmind.mjs","analyze"],
  "pixmind-video-to-text": ["captions.py","text"],
  "pixmind-video-to-srt": ["captions.py","text"],
  "pixmind-video-summary": ["captions.py","text"],
  "pixmind-youtube-transcript": ["captions.py","platform"],
  "pixmind-youtube-summary": ["captions.py","platform"],
  "pixmind-tiktok-transcript": ["captions.py","platform"],
  "pixmind-tiktok-summary": ["captions.py","platform"],
}
for (const [name,[file,mode]] of Object.entries(targets)) {
  const source = await readFile(new URL('./video/'+file,import.meta.url),'utf8')
  const directory = new URL('../skills/'+name+'/scripts/',import.meta.url)
  await mkdir(directory,{recursive:true})
  const output = new URL(file,directory)
  const code = source.replace('__SKILL__',name.slice('pixmind-'.length)).replace('__MODE__',mode)
  if (process.argv.includes('--check')) {
    if (await readFile(output,'utf8') !== code) throw Error('Stale skill: '+name)
  } else await writeFile(output,code)
}
