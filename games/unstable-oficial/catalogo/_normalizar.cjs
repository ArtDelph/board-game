// Gera catalogo.json final: pacote por prefixo, qtd do repo de referencia, cartas so-do-repo (arte quadrada).
const fs=require('fs');
const raw=[];for(const f of fs.readdirSync('.').filter(f=>/\.json$/.test(f)&&f!=='catalogo.json'&&f!=='catalogo-final.json'))raw.push(...JSON.parse(fs.readFileSync(f,'utf8')));
const src=fs.readFileSync('_ref_repo_cards.txt','utf8');
// blocos por carta: cada "name:" top-level
const blocos=src.split(/\n  \{\n    name: /).slice(1).map(b=>'name: '+b);
const ref={};
for(const b of blocos){const n=/^name: "([^"]+)"/.exec(b)[1],ty=/type: "([^"]+)"/.exec(b)[1],im=/image: "([^"]+)"/.exec(b)[1],c=+/count: (\d+)/.exec(b)[1];
 const ds=[...b.matchAll(/description:\s*\n?\s*"([^"]*)"/g)].map(m=>m[1]);ref[im]={n,ty,c,d:ds[ds.length-1]||''};}
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const refPorNorm={};for(const k in ref)refPorNorm[norm(k)]=k;
const ESTRELA=['babycannibal','babygarbage','babygrenade','babyshotgun','babysnake','babyupsidedown'];
function pacote(x){const a=x.arquivo;
 if(a.startsWith('UU-Adv'))return'adventures';if(a.startsWith('UU-Drag'))return'dragons';if(a.startsWith('UU-Rain'))return'rainbow';
 if(a.startsWith('UU-Apoc'))return'apocalypse';if(a.startsWith('UU-Xmas'))return'xmas';if(a.startsWith('UU-Lgnd'))return'legends';
 if(a.startsWith('UU-NSFW'))return'nsfw';if(a.startsWith('UU-Chao'))return'chaos';if(a.startsWith('UU-Cntl'))return'control';
 if(a.startsWith('UU-ChCo'))return'chaos-control';if(/^UU-(Excl|KSE)/.test(a))return'extras';
 if(a.startsWith('UU-Base')||a.startsWith('310'))return'base';
 const s=a.replace(/\.jpg$/,'');
 if(x.expansao==='Dragons')return'dragons';if(x.expansao==='Apocalypse')return'apocalypse';
 if(ESTRELA.includes(s)||x.expansao==='Exclusive')return'extras';
 return'base';}
const out=raw.map(x=>{const id=x.arquivo.replace(/\.jpg$/,'');const p=pacote(x);
 const k=refPorNorm[norm(id)]||refPorNorm[norm(x.nome)];
 return{id,...x,pacote:p,qtd:(p==='base'&&k)?ref[k].c:1,qtdRef:!!k};});
// cartas so do repo (sem imagem na pasta)
const faltam={alignment_change:'Alignment Change',caffeine_overload:'Caffeine Overload',claw_machine:'Claw Machine',dark_angel_unicorn:'Dark Angel Unicorn',kiss_of_life:'Kiss of Life',mother_goose_unicorn:'Mother Goose Unicorn',necromancer_unicorn:'Necromancer Unicorn',rainbow_lasso:'Rainbow Lasso',stable_artillery:'Stable Artillery',super_neigh:'Super Neigh',survivalist_unicorn:'Survivalist Unicorn',vagabond_unicorn:'Vagabond Unicorn',baby_red:'Baby Unicorn'};
const tipoMap={unicorn:'magical',magic:'magic',upgrade:'upgrade',super_neigh:'super-neigh',baby:'baby'};
for(const k in faltam){const r=ref[k==='baby_red'?'baby0':k];if(!r){console.log('sem ref',k);continue;}
 out.push({id:k,arquivo:k+'.webp',nome:faltam[k],tipo:tipoMap[r.ty]||r.ty,expansao:'Extras',texto:r.d,subtipo:'',pacote:'extras',qtd:r.c,qtdRef:true,arte:'quadrada'});}
fs.writeFileSync('catalogo-final.json',JSON.stringify(out,null,1));
const c={};for(const x of out)c[x.pacote]=(c[x.pacote]||0)+1;console.log(out.length,JSON.stringify(c));
console.log('base sem ref (qtd=1 assumida):',out.filter(x=>x.pacote==='base'&&!x.qtdRef).map(x=>x.id).join(' '));
console.log('copias base:',out.filter(x=>x.pacote==='base').reduce((s,x)=>s+x.qtd,0));
