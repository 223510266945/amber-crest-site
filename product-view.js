window.productFields=Object.freeze({hs:'HS code',origin:'Origin',grade:'Grade',specs:'Specifications',packaging:'Packaging',minimum:'Minimum order',availability:'Availability',extra:'Custom specifications',life:'Shelf life',certifications:'Certifications',unit:'Unit'})
async function previewSheet(p){
 const r=await fetch('/manage/studio/sheet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})
 if(!r.ok)throw Error('Unable to preview. Check your session and product fields.')
 const a=document.createElement('a');a.href=URL.createObjectURL(await r.blob());a.download='specification-preview.pdf';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
