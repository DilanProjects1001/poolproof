/* Counts are local to a pool and a window. Never sum wallets across pools. */
(function (root) {
  function valid(t) {
    if (!t) return false
    let {buys, sells, buyers, sellers, unique}=t
    return [buys,sells,buyers,sellers,unique].every(x=>Number.isSafeInteger(x)&&x>=0)
      && buys>=buyers && sells>=sellers && unique>=Math.max(buyers,sellers)
      && unique<=buyers+sellers && unique>0
  }
  function table(data, cohort, period) {
    const rows=[]
    const seen=new Set()
    const hours={m5:1/12,h1:1,h6:6,h24:24}
    for(const pool of data[cohort]||[]) {
      const t=pool.windows[period]
      if(!valid(t)||seen.has(pool.address)) continue
      seen.add(pool.address)
      const swaps=t.buys+t.sells
      const both=t.buyers+t.sellers-t.unique
      const age=(Date.parse(data.asOf)-Date.parse(pool.created))/3600000
      const d=pool.windows.h24?.change
      const rel=age>=24 && Number.isFinite(d) && Number.isFinite(data.sol24) && data.sol24>-100 ? ( (100+d)/(100+data.sol24)-1 )*100 : null
      rows.push({...pool,...t,both,swaps,buyOnly:t.buyers-both,sellOnly:t.sellers-both,
        beyond:swaps-t.unique, multiple:swaps/t.unique,partial:age<hours[period],relative:rel,
        native:Number.isFinite(t.usd)&&data.solUsd>0?t.usd/data.solUsd:null})
    }
    for(const r of rows) {
      r.swapRank=1+rows.filter(d=>d.swaps>r.swaps).length
      r.walletRank=1+rows.filter(d=>d.unique>r.unique).length
      r.move=r.swapRank-r.walletRank
    }
    return rows
  }
  const api={valid,table}
  if(typeof module!=='undefined') module.exports=api
  root.PoolModel=api
})(globalThis)
