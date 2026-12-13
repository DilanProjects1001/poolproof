'use strict'
const D=window.POOL_DATA
const el=s=>document.getElementById(s)
let es=false,cohort='trending',period='h1',sort='swaps',selection=null,rows=[],visible=[]
const tr=(en,sp)=>es?sp:en
const fmt=(x,d=0)=>Number.isFinite(x)?x.toLocaleString(es?'es-MX':'en-US',{minimumFractionDigits:d,maximumFractionDigits:d}):'—'
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pct=x=>Number.isFinite(x)?(x>0?'+':'')+fmt(x,2)+'%':'—'
const labels=()=>({swaps:tr('Swaps','Swaps'),unique:tr('Wallets','Carteras'),move:tr('Shift','Cambio')})
const delta=x=>'<span class="delta '+(x>0?'up':x<0?'down':'')+'">'+(x>0?'↑ '+x:x<0?'↓ '+(-x):'—')+'</span>'
const rank=(r)=>'#'+r.swapRank+' → #'+r.walletRank
const stamp=()=>new Date(D.asOf).toISOString().slice(0,16).replace('T',' ')+' UTC'
function segment(target,options,current,select){
 const main=el(target)
 main.innerHTML=Object.entries(options).map(([k,v])=>'<button aria-pressed="'+(k===current)+'" class="'+(k===current?'on':'')+'" data-v="'+k+'">'+v+'</button>').join('')
 main.querySelectorAll('button').forEach(b=>b.onclick=()=>select(b.dataset.v))
}
function reset(){selection=null;el('filter').value='';el('entries').scrollTop=0;render()}
function render(){
 document.documentElement.lang=es?'es':'en'
 el('title').textContent=tr('What if each wallet counted once?','¿Y si cada cartera contara una vez?')
 el('tag').textContent=tr('Solana  /  Pool activity','Solana  /  Actividad en pools')
 el('sub').textContent=tr('Compare total swaps with distinct trading addresses in each Solana pool.','Compara los swaps con las direcciones únicas que operaron en cada pool de Solana.')
 el('asof').textContent=tr('Snapshot · ','Captura · ')+stamp()
 el('sol').textContent='SOL  $'+fmt(D.solUsd,2)+'  /  '+pct(D.sol24)+'  (24h)'
 el('lang').textContent=es?'EN':'ES'
 el('methodBtn').textContent=tr('Method','Método')
 el('share').textContent=tr('↓  Export CSV','↓  Exportar CSV')
 el('look').textContent=tr('Time window','Intervalo')
 el('leftTitle').textContent=tr('Pool rankings','Clasificación')
 el('searchLabel').textContent=el('filter').placeholder=tr('Find a pool…','Buscar pool…')
 el('how').textContent=tr('How to read these numbers','Cómo interpretar los datos')
 el('legend').textContent=tr('Shift = places gained or lost when ranked by wallets instead of swaps.','Cambio de posición al ordenar por carteras en lugar de swaps.')
 el('disclaimer').textContent=tr('Historical snapshot  ·  Research only  ·  No wallet connected','Captura histórica  ·  Solo análisis  ·  Sin conectar carteras')
 segment('cats',{trending:tr('Trending','Tendencia'),fresh:tr('New pools','Nuevos')},cohort,k=>{cohort=k;reset()})
 segment('times',{m5:'5m',h1:'1h',h6:'6h',h24:'24h'},period,k=>{period=k;reset()})
 rows=PoolModel.table(D,cohort,period)
 el('coverage').textContent=rows.length+' / '+D[cohort].length+tr(' pools with usable activity',' pools con actividad válida')
 const leader=[...rows].sort((a,b)=>Math.abs(b.move)-Math.abs(a.move)||b.swaps-a.swaps)[0]
 const count=rows.filter(r=>r.move!==0).length
 if(!selection)selection=leader?.address
 el('summary').innerHTML=leader?'<span class="impact">'+count+' / '+rows.length+tr(' change rank',' cambian de lugar')+'</span><span><button id="lead">'+esc(leader.name)+'</button> '+tr('moves from','pasa de')+' <b>#'+leader.swapRank+'</b> '+tr('by swaps to','por swaps a')+' <b>#'+leader.walletRank+'</b> '+tr('by wallets.','por carteras.')+' '+tr('It averages','Promedia')+' <b>'+fmt(leader.multiple,1)+'</b> '+tr('swaps per wallet.','swaps por cartera.')+'</span>':tr('No valid observations.','Sin observaciones válidas.')
 if(leader)el('lead').onclick=()=>{el('filter').value='';choose(leader.address,true)}
 el('text').innerHTML=tr(
 '<p><b>One address, one count.</b> Each window compares the same pools twice, first by buys plus sells, then by distinct trader addresses. A positive shift means the pool ranks higher by addresses. Equal counts share a rank. Filtering the list preserves those ranks. The headline highlights the largest absolute shift, breaking ties by swap count.</p><p><b>Both sides.</b> Buyers + sellers − unique traders gives the number of addresses seen on both sides of this pool during the window. Subtracting distinct addresses from swaps counts activity beyond one swap per address. Repetition alone says nothing about manipulation, profitability or separate people.</p><p><b>Market context.</b> Volume in SOL divides reported USD volume by the CoinGecko reference price at retrieval. It is not on-chain SOL flow. Relative performance compares the base token’s 24-hour USD change with SOL using the ratio of growth factors. A zero result means equal returns. Pools less than a day old have no comparison.</p><p><b>Scope.</b> This saved, manually refreshed sample covers one page of trending or new Solana pools. Windows for younger pools may be partial. Empty or inconsistent counts are excluded. Data providers can update at different times. The timestamp shows retrieval, not the last swap. Use the refresh script in the repository to load another snapshot.</p>',
 '<p><b>Una dirección, un voto.</b> Se ordenan los mismos pools por la suma de compras y ventas y por direcciones únicas. Un cambio positivo indica que el pool subió al ordenar por carteras. Los empates comparten puesto. Una búsqueda conserva las posiciones. Se destaca el mayor cambio absoluto y se desempata por número de swaps.</p><p><b>Ambos lados.</b> Al sumar compradores y vendedores y restar las carteras únicas obtenemos las direcciones que participaron en ambos lados. Los swaps menos las carteras únicas cuentan operaciones adicionales a la primera de cada dirección. La repetición por sí sola no prueba manipulación, ganancias ni cuántas personas hay detrás.</p><p><b>Contexto.</b> El volumen en SOL se estima dividiendo el volumen en dólares por el precio de referencia de CoinGecko al consultar. No representa flujos de SOL. Se compara el cambio del token base en dólares con el de SOL a 24 horas dividiendo sus factores de crecimiento. Cero indica igualdad. Se omite la comparación en pools de menos de un día.</p><p><b>Alcance.</b> La captura manual abarca una página de pools en tendencia o recién creados. Si el pool es más joven que la ventana, los datos son parciales. Se excluyen recuentos vacíos o incoherentes. Los proveedores pueden actualizar en momentos diferentes. La hora indica cuándo se consultó. El repositorio permite actualizar la captura.</p>')
 list()
 if(!el('filter').value)reveal()
}
function reveal(){
 let box=el('entries'),active=box.querySelector('.active')
 if(!active)return
 let y=active.getBoundingClientRect().top-box.getBoundingClientRect().top
 if(y<0||y+54>box.clientHeight)box.scrollTop+=y-box.clientHeight*.45
}
function choose(address,scroll){
 selection=address;list();reveal()
 if(scroll&&window.innerWidth<=850)el('report').scrollIntoView({block:'start'})
}
function list(){
 let search=el('filter').value.trim().toLowerCase()
 visible=rows.filter(r=>(r.name+' '+r.address+' '+r.dex).toLowerCase().includes(search)).sort((a,b)=>b[sort]-a[sort]||b.swaps-a.swaps)
 if(!visible.some(r=>r.address===selection))selection=visible[0]?.address
 el('tableHead').innerHTML='<span>Pool</span>'+Object.entries(labels()).map(([k,v])=>'<button data-sort="'+k+'" class="'+(k===sort?'on':'')+'">'+v+(k===sort?' ↓':'')+'</button>').join('')
 el('tableHead').querySelectorAll('button').forEach(b=>b.onclick=()=>{sort=b.dataset.sort;el('entries').scrollTop=0;list()})
 el('entries').innerHTML=visible.map((r,i)=>'<button aria-pressed="'+(selection===r.address)+'" class="entry '+(selection===r.address?'active':'')+'" data-i="'+i+'"><span class="asset"><b>'+esc(r.name)+'</b><small>'+esc(r.dex)+' · '+esc(r.address.slice(0,5))+'…</small></span><span class="metric"><small>#'+r.swapRank+'</small>'+fmt(r.swaps)+'</span><span class="metric"><small>#'+r.walletRank+'</small>'+fmt(r.unique)+'</span>'+delta(r.move)+'</button>').join('')||'<p class="empty">'+tr('No matches. Clear the search or try a wider window.','Sin resultados. Borra la búsqueda o amplía el intervalo.')+'</p>'
 el('entries').querySelectorAll('button').forEach(b=>b.onclick=()=>choose(visible[+b.dataset.i].address,true))
 el('share').disabled=!visible.length
 detail(visible.find(r=>r.address===selection))
}
function detail(r){
 if(!r){el('report').innerHTML='<h2>'+tr('No pool selected','Sin pool seleccionado')+'</h2>';return}
 const sides=[r.buyOnly,r.both,r.sellOnly]
 const names=tr(['Buy only','Both sides','Sell only'],['Solo compra','Ambos lados','Solo venta'])
 let link=/^[a-zA-Z0-9]{28,55}$/.test(r.address)?'<a class="link" target="_blank" rel="noopener" href="https://www.geckoterminal.com/solana/pools/'+r.address+'">Pool ↗</a>':''
 const hours=Math.max(0,(Date.parse(D.asOf)-Date.parse(r.created))/3600000)
 const extra=tr('Pool age ','Antigüedad ')+(hours<1?Math.floor(hours*60)+' min':hours<48?fmt(hours,1)+' h':Math.floor(hours/24)+' d')+'. '+(r.partial?tr('Partial window. ','Ventana parcial. '):'')
 const stats=[[tr('Volume · USD','Volumen · USD'),Number.isFinite(r.usd)?'$'+fmt(r.usd,2):'—'],[tr('Volume · SOL equivalent','Volumen equiv. en SOL'),fmt(r.native,2)],[tr('Liquidity · USD','Liquidez · USD'),Number.isFinite(r.tvl)?'$'+fmt(r.tvl):'—'],[tr('Base vs SOL · 24h','Token vs. SOL · 24h'),pct(r.relative)]]
 el('report').innerHTML='<div class="micro">'+tr('Pool breakdown','Detalle del pool')+'  /  '+period.slice(1)+period[0]+'</div><div class="between"><h2 class="poolname" title="'+esc(r.name)+'">'+esc(r.name)+'</h2>'+link+'</div>'+
 '<div class="rankLabel">'+esc(r.dex)+' · '+tr('Swaps → wallets','Swaps → carteras')+' <b>'+rank(r)+'</b> '+delta(r.move)+'</div>'+
 '<div class="numberline"><div><b>'+fmt(r.swaps)+'</b><span>Swaps</span></div><div class="symbols">÷</div><div><b>'+fmt(r.unique)+'</b><span>'+tr('Wallets','Carteras')+'</span></div><div class="symbols">=</div><div><strong>'+fmt(r.multiple,2)+'×</strong><span>'+tr('Swaps / wallet','Swaps / cartera')+'</span></div></div>'+
 '<p class="microline"><b>'+fmt(r.beyond)+' '+tr('swaps','swaps')+' ('+fmt(r.beyond*100/r.swaps,1)+'%)</b> '+tr('came after the first swap by each address.','ocurrieron después del primer swap de cada dirección.')+'</p>'+
 '<h3>'+tr('Who traded on each side?','¿En qué lado operó cada cartera?')+'</h3><div class="stack">'+sides.map((v,i)=>'<div class="s'+i+'" style="width:'+100*v/r.unique+'%"></div>').join('')+'</div><div class="kinds">'+sides.map((v,i)=>'<span><i class="s'+i+'"></i>'+names[i]+'<b>'+fmt(v)+'</b></span>').join('')+'</div><hr>'+
 '<div class="breakdown">'+stats.map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')+'</div><p class="note">'+extra+tr('One person can control many addresses. A missing 24h comparison means the pool is too young or data is unavailable.','Una persona puede controlar varias direcciones. Si faltan datos de 24 h o el pool es nuevo, se omite la comparación.')+'</p>'
}
function csvCell(x){
 let v=x==null?'':String(x)
 if(typeof x==='string'&&/^[\s]*[=+@-]/.test(v))v="'"+v
 return '"'+v.replaceAll('"','""')+'"'
}
function download(){
 let a=[['as_of_utc','group','window','pool','address','dex','swaps','wallets','by_swaps','by_wallets','rank_shift','buys_only_wallets','both_wallets','sells_only_wallets','extra_swaps','volume_usd','volume_sol_equiv','sol_usd','base_vs_sol_24h_pct','partial_window','sources']]
 for(const r of visible)a.push([D.asOf,cohort,period,r.name,r.address,r.dex,r.swaps,r.unique,r.swapRank,r.walletRank,r.move,r.buyOnly,r.both,r.sellOnly,r.beyond,r.usd,r.native,D.solUsd,r.relative,r.partial,'CoinGecko API · https://www.coingecko.com/en/api | GeckoTerminal · https://www.geckoterminal.com/'])
 const blob=new Blob(['\uFEFF'+a.map(v=>v.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
 let anchor=document.createElement('a')
 anchor.href=URL.createObjectURL(blob);anchor.download='poolproof-'+cohort+'-'+period+'.csv';anchor.click()
 setTimeout(()=>URL.revokeObjectURL(anchor.href),3000)
}
el('lang').onclick=()=>{es=!es;render()}
el('filter').oninput=()=>{el('entries').scrollTop=0;list()}
el('methodBtn').onclick=()=>{el('method').open=true}
el('share').onclick=download
if(D){es=location.hash==='#es';render()}else{el('fail').hidden=false;el('fail').textContent='Snapshot unavailable. Run python snapshot.py in the project folder.'}
