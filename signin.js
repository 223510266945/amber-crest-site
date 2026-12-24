const $=s=>document.querySelector(s)
$('#method').onchange=()=>{$('#prompt').textContent=$('#method').selectedOptions[0].text;$('#secret').value='';$('#secret').autocomplete=$('#method').value==='code'?'one-time-code':'current-password'}
$('#login').onsubmit=async e=>{
 e.preventDefault()
 $('button').disabled=true
 try{
 const r=await fetch('/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({[$('#method').value]:$('#secret').value})})
 if(r.ok)location.replace('/admin')
 else $('[role=status]').textContent=r.status===429?'Try again in ten minutes.':'Sign-in failed. Check your password or generate a new code.'
 }catch{$('[role=status]').textContent='Unable to reach the server.'}
 finally{$('#secret').value='';$('button').disabled=false}
}
