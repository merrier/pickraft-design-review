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
for(const f of ['index.html','style.css','board.js','invite.js','scenes.json','README.md']){
 assert(!/[?&]invite=[0-9a-f]{32}|#[k]ey=[0-9a-f]{32}|[0-9a-f]{64}|\/Users\/|BEGIN PRIVATE KEY|access_token=/i.test(fs.readFileSync(f,'utf8')),f)
}
console.log(routes.size+' pages, '+files.size+' distinct screenshots')

const {invitation,openLink}=await import('./invite.js')
const host='https://example.org/board/'
const code='a'.repeat(32),legacy='c'.repeat(64)
assert.equal(invitation(new URL(host)),null)
assert.equal(invitation(new URL(host+'#key='+legacy+'?from=chat')),legacy)
assert.equal(invitation(new URL(host+'?invite='+code+'&from=chat#wechat_redirect')),'invite-'+code)
assert.equal(invitation(new URL(host+'?invite='+legacy)),'')
const values=new Map()
globalThis.sessionStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
globalThis.history={replaceState:(_,__,path)=>{globalThis.location=new URL(path,host)}}
globalThis.location=new URL(host+'#key='+legacy)
assert.equal(openLink(),legacy)
globalThis.location=new URL(host+'?scene=login&invite='+code)
assert.equal(openLink(),'invite-'+code)
assert.equal(location.href,host+'?scene=login')
assert.equal(openLink(),'invite-'+code)
globalThis.location=new URL(host+'?invite=bad')
assert.equal(openLink(),'')
assert.equal(openLink(),'')
Object.defineProperty(globalThis,'sessionStorage',{get(){throw new Error('unavailable')}})
globalThis.location=new URL(host+'?invite='+code)
assert.equal(openLink(),'invite-'+code)
assert.equal(openLink(),'')
console.log('Invitation, legacy link, role switching, invalid credentials and blocked storage passed')
