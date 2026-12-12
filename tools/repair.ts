const H={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36','Accept':'application/json, */*','Referer':'https://wiki.biligame.com/xbgd/'};
const API='https://wiki.biligame.com/xbgd/api.php';
const files=['plants','creatures','foods','furniture','clothes','neighbors'];
const data:any={};
for(const f of files) data[f]=JSON.parse(await Bun.file(`data/${f}.json`).text());
const counts=Object.fromEntries(files.map(f=>[f,data[f].items.length]));
const meta={updated:new Date().toISOString(),source:'https://wiki.biligame.com/xbgd',counts};
// 友邻图标
const names=data.neighbors.items.map((x:any)=>x['名称']).filter(Boolean);
const map:Record<string,string>={};
for(let i=0;i<names.length;i+=40){
  const titles=names.slice(i,i+40).map((n:string)=>`文件:${n}.png`).join('|');
  const u=API+'?'+new URLSearchParams({action:'query',prop:'imageinfo',iiprop:'url',iiurlwidth:'160',titles,format:'json'});
  const j:any=await (await fetch(u,{headers:H})).json();
  for(const p of Object.values<any>(j.query?.pages??{})){
    const t=String(p.title||'').replace(/^文件:/,'').replace(/\.png$/i,'');
    const url=p.imageinfo?.[0]?.thumburl||p.imageinfo?.[0]?.url||'';
    if(url) map[t]=url;
  }
  await new Promise(r=>setTimeout(r,500));
}
data.neighbors.items=data.neighbors.items.map((x:any)=>({...x,icon:map[x['名称']]??null}));
for(const f of files) await Bun.write(`data/${f}.json`, JSON.stringify({meta,items:data[f].items}));
await Bun.write('data/index.json', JSON.stringify({meta}));
console.log(counts, 'neighborIcons', Object.keys(map).length);
