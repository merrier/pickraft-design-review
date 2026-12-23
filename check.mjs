import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
execFileSync(process.execPath,['--check','board.js'])
const {scenes}=JSON.parse(fs.readFileSync('scenes.json','utf8'))
const files=new Set(),hashes=new Set(),routes=new Set()
for(const s of scenes){
 assert.match(s.id,/^[A-Za-z0-9_-]+$/)
 assert.equal(s.id+'.png',s.file)
 assert.match(s.route,/^pages\/[a-z-]+\/index$/)
 const picture=fs.readFileSync('images/'+s.file)
 assert.equal(picture.readUInt32BE(16),s.w)
 assert.equal(picture.readUInt32BE(20),s.h)
 const hash=createHash('sha256').update(picture).digest('hex')
 assert(!hashes.has(hash),'Duplicate screenshot '+s.id)
 assert(!files.has(s.file),'Duplicate file '+s.file)
 hashes.add(hash);files.add(s.file);routes.add(s.route)
}
assert.deepEqual(new Set(fs.readdirSync('images')),files)
assert.equal(routes.size,33)
for(const f of ['index.html','style.css','board.js','scenes.json','README.md']){
 assert(!/#[k]ey=[0-9a-f]{32}|[0-9a-f]{64}|\/Users\/|BEGIN PRIVATE KEY|access_token=/i.test(fs.readFileSync(f,'utf8')),f)
}
console.log(routes.size+' pages, '+files.size+' distinct screenshots')
