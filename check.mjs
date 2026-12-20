import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const base = new URL(process.argv[2] || 'http://127.0.0.1:8080')
async function check(path) {
  const res = await fetch(new URL(path, base), {signal: AbortSignal.timeout(10000),redirect:'error'})
  assert.equal(res.status,200,path+' returned '+res.status)
  return res
}
try {
  for (const name of ['index.html','style.css','app.js','movies.json']) {
    const res=await check(name==='index.html'?'/':'/'+name)
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),await readFile(new URL('./public/'+name,import.meta.url)),name+' differs from this release')
  }
  const movies=await (await check('/movies.json')).json()
  assert.ok(movies.length>=5)
  let count=0
  for(const [index,m] of movies.entries()){
    assert.match(m.imdb_id,/^tt\d+$/)
    for(const suffix of index<5?['poster.jpg','background.jpg','logo.png']:['poster.jpg']){
      const path='/art/'+m.imdb_id+suffix
      const r=await check(path)
      assert.match(r.headers.get('content-type')||'',/^image\//)
      assert.ok((await r.arrayBuffer()).byteLength>0,path+' empty')
      count++
    }
  }
  console.log('PASS local app files, '+movies.length+' movies, '+count+' artwork files')
  if(process.argv.includes('--online')){
    const results=await (await check('/search?q=Inception')).json()
    assert.ok(results.some(m=>m.imdb_id==='tt1375666'),'Inception absent from online results')
    console.log('PASS online search endpoint')
  }
} catch(e) {
  console.error('FAIL', e.message, e.cause?.message||'')
  process.exitCode=1
}
