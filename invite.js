const session='pickraft-review-link'

// New designer links use a separate revocable invite. Keep existing fragment links working.
export function invitation(url){
 const hash=new URLSearchParams(url.hash.slice(1).replace(/\?/g,'&'))
 if(url.searchParams.has('invite')){
  const value=url.searchParams.get('invite')
  return /^[a-f0-9]{32}$/.test(value)?'invite-'+value:''
 }
 if(hash.has('key')){
  const value=hash.get('key')
  return /^[a-f0-9]{64}$/.test(value)?value:''
 }
 return null
}

export function remember(key){
 try{
  if(key)sessionStorage.setItem(session,key)
  else sessionStorage.removeItem(session)
 }catch{/* Some embedded browsers disable storage. Keep this session in memory. */}
}

export function openLink(){
 const url=new URL(location.href)
 const incoming=invitation(url)
 if(incoming===null){
  try{return sessionStorage.getItem(session)||''}catch{return ''}
 }
 remember(incoming)
 url.searchParams.delete('invite')
 url.hash=''
 history.replaceState(null,'',url.pathname+url.search)
 return incoming
}
