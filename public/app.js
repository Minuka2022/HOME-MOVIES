const $=s=>document.querySelector(s),main=$('main'),input=$('input'),modal=$('dialog')
const films=await (await fetch('/movies.json')).json()
films[0].genre=['Sci-Fi','Adventure','Drama']
films[0].description='Paul Atreides joins Chani and the Fremen to avenge his family, torn between the woman he loves and the future of the universe.'
const local=new Set(films.map(m=>m.imdb_id)),library=new Map(films.map(m=>[m.imdb_id,m]))
let saved=JSON.parse(localStorage.saved||'[]'),recent=JSON.parse(localStorage.recent||'[]'),slide=0,timer,version=0
for(const m of [...saved,...recent])if(!library.has(m.imdb_id))library.set(m.imdb_id,m)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const svg=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const poster=id=>local.has(id)?'art/'+id+'poster.jpg':'https://images.metahub.space/poster/small/'+id+'/img'
const art=m=>!m.imdb_id.startsWith("tt")?'<span class="placeholder">▶</span>':'<img loading="lazy" src="'+poster(m.imdb_id)+'" alt="'+esc(m.name)+'">'
const has=id=>saved.some(m=>m.imdb_id===id)
const listLabel=id=>(has(id)?svg('m4 12 5 5L20 6'):svg('M12 4v16M4 12h16'))+' My List'
function info(m){
 let minutes=parseInt(m.runtime)
 return '<div class="meta">'+[m.imdbRating&&'<strong>★ '+esc(m.imdbRating)+'</strong>',esc(m.year),minutes?Math.floor(minutes/60)+'h '+minutes%60+'m':'',esc(m.genre?.slice(0,2).join(' • '))].filter(Boolean).join('<i></i>')+'</div><p>'+esc((m.description||'').replace(/\s+\S*\.{3}$/,'…'))+'</p><div class="actions"><button class="play" data-play="'+m.imdb_id+'">'+svg('M6 4v16l13-8Z')+' Play Now</button><button data-save="'+m.imdb_id+'" aria-pressed="'+has(m.imdb_id)+'">'+listLabel(m.imdb_id)+'</button></div>'
}
function hero(){
 const m=films[slide],src='art/'+m.imdb_id
 return '<section style="--bg:url('+src+'background.jpg)"><div class="copy"><div class="tag">'+svg('M12 2l2.8 6.5 7.2.8-5.4 4.8 1.6 7-6.2-3.6-6.2 3.6 1.6-7L2 9.3l7.2-.8Z')+' FEATURED MOVIE</div><img class="logo" src="'+src+'logo.png" alt="'+esc(m.name)+'">'+info(m)+'</div><div class="dots">'+films.slice(0,5).map((_,i)=>'<button aria-label="Feature '+(i+1)+'" aria-pressed="'+(slide===i)+'" data-slide="'+i+'"></button>').join('')+'</div></section>'
}
function cards(items,row=false){
 return '<div class="'+(row?'row':'grid')+'">'+items.map(m=>'<button class="card" data-id="'+m.imdb_id+'">'+art(m)+'<b>'+esc(m.name)+'</b><small>'+esc(m.year)+' '+(m.imdbRating?' · ★ '+esc(m.imdbRating):'')+'</small></button>').join('')+'</div>'
}
const shelf=(name,items)=>'<article><h2>'+name+'<button aria-label="Previous movies" data-dir="-1">'+svg('m15 5-7 7 7 7')+'</button><button aria-label="Next movies" data-dir="1">'+svg('m9 5 7 7-7 7')+'</button></h2>'+cards(items,true)+'</article>'
function page(title,items,msg=''){
 main.innerHTML='<article class="page"><h1>'+esc(title)+'</h1><p role="status">'+esc(msg)+'</p>'+cards(items)+'</article>'
}
function render(){
 clearTimeout(timer)
 const v=++version,q=input.value.trim(),route=location.hash||'#home'
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',!q&&route===a.hash))
 if(q){
  if(/^(tt\d{7,10}|\d{1,10})$/.test(q)){
   const m=library.get(q)||{imdb_id:q,name:(q.startsWith('tt')?'IMDb ':'TMDB ')+q}
   library.set(q,m);page('Open by ID',[m]);return
  }
  const matches=films.filter(m=>m.name.toLowerCase().includes(q.toLowerCase()))
  page('Search results',matches,q.length<2?'Enter at least two characters for online search.':'Searching online…')
  if(q.length>=2)timer=setTimeout(async()=>{
   try{
    const data=await (await fetch('/search?q='+encodeURIComponent(q))).json()
    if(v!==version)return
    const results=new Map(matches.map(m=>[m.imdb_id,m]))
    for(const m of data)if(/^tt\d+$/.test(m.imdb_id)&&m.name){
     if(!local.has(m.imdb_id))library.set(m.imdb_id,m)
     results.set(m.imdb_id,library.get(m.imdb_id))
    }
    page('Search results',[...results.values()],results.size?'':'No movies found. Try an IMDb or TMDB ID.')
   }catch{if(v===version)page('Search results',matches,'Online search unavailable. Showing local matches. You can also enter a movie ID.')}
  },450)
 }else if(route==='#list')page('My List',saved,saved.length?'':'Open a movie and select + My List to save it here.')
 else if(route==='#recent')page('Recently opened',recent,recent.length?'':'Movies you open in the player will appear here.')
 else if(route==='#movies')page('Movies',films)
 else main.innerHTML=hero()+shelf('Editor’s Picks',[2,1,4,9,12,14,5,6,15,16,8,11,13,18].map(i=>films[i]))+shelf('Top Rated',[...films].sort((a,b)=>b.imdbRating-a.imdbRating).slice(0,15))+shelf('Family Movie Night',films.filter(m=>m.genre.includes('Animation')))
}
function show(m,play){
 if(play){
  if(!window.moviesDesktop && !sessionStorage.externalPlayback){
   modal.className=''
   modal.innerHTML='<button data-close aria-label="Close">×</button><h2>Play with VidSrc?</h2><p>VidSrc requires an external player without iframe sandboxing. Your browser controls pop-ups. Ads or redirects are possible. For stricter blocking, use the Movies desktop viewer.</p><div class="actions"><button class="play" data-accept="'+m.imdb_id+'">Continue</button><button data-close>Cancel</button></div>'
   modal.showModal()
   return
  }
  recent=[m,...recent.filter(r=>r.imdb_id!==m.imdb_id)].slice(0,30)
  localStorage.recent=JSON.stringify(recent)
 }
 modal.className=play?'player':''
 modal.innerHTML='<button aria-label="Close" data-close>×</button>'+(play?'<h3>'+esc(m.name)+'</h3><iframe allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="VidSrc player" src="https://vidsrc.mov/embed/movie/'+m.imdb_id+'"></iframe><small>VidSrc · '+(window.moviesDesktop?'New windows blocked':'Browser pop-up settings apply')+'. In-player ads may appear.</small>':'<div class="detail">'+art(m)+'<div><h2>'+esc(m.name)+'</h2>'+info(m)+'</div></div>')
 modal.showModal()
}
document.addEventListener('click',e=>{
 if(e.target.closest('a')||e.target.closest('#history')){
  input.value=''
  if(e.target.closest('#history'))location.hash='recent'
  render();scrollTo(0,0);return
 }
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.dir){const row=b.parentNode.nextElementSibling;row.scrollBy({left:d.dir*row.clientWidth*.85,behavior:'smooth'})}
 if(d.slide){slide=+d.slide;$('section').outerHTML=hero();$('[data-slide="'+slide+'"]').focus({preventScroll:true})}
 if(d.accept){sessionStorage.externalPlayback='yes';show(library.get(d.accept),true);return}
 if(d.id||d.play)show(library.get(d.id||d.play),!!d.play)
 if(d.close!==undefined)modal.close()
 if(d.save){
  saved=has(d.save)?saved.filter(m=>m.imdb_id!==d.save):[library.get(d.save),...saved]
  localStorage.saved=JSON.stringify(saved)
  document.querySelectorAll('[data-save="'+d.save+'"]').forEach(el=>{el.innerHTML=listLabel(d.save);el.setAttribute('aria-pressed',has(d.save))})
  if(location.hash==='#list'&&!input.value)render()
 }
})
modal.onclose=()=>{modal.innerHTML='';if(location.hash==='#recent')render()}
input.oninput=()=>{render();scrollTo(0,0)}
window.onhashchange=()=>{input.value='';render();scrollTo(0,0)}
render()
