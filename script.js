(function(){
const $=id=>document.getElementById(id);
let expr='', ans=0, mem=0, deg=true, inv=false, justEq=false, history=[];

/* ---------- Safe expression parser (no eval) ---------- */
function evaluate(src){
  const s=src.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi').replace(/√/g,'sqrt');
  const toks=[];let i=0;
  while(i<s.length){
    const c=s[i];
    if(/\s/.test(c)){i++;continue}
    if(/[0-9.]/.test(c)){let j=i;while(j<s.length&&/[0-9.]/.test(s[j]))j++;
      if(s[j]==='e'&&/[0-9+-]/.test(s[j+1]||'')&&/\d/.test(s[j+1]==='+'||s[j+1]==='-'?s[j+2]||'':s[j+1])&&!/[a-z]/i.test(s[j+2]||'x')){j++;if(/[+-]/.test(s[j]))j++;while(/\d/.test(s[j]||''))j++}
      const n=parseFloat(s.slice(i,j));if(isNaN(n))throw Error('Invalid number');toks.push({t:'n',v:n});i=j;continue}
    if(/[a-z]/i.test(c)){let j=i;while(j<s.length&&/[a-z0-9]/i.test(s[j]))j++;toks.push({t:'i',v:s.slice(i,j).toLowerCase()});i=j;continue}
    if('+-*/^()!%'.includes(c)){toks.push({t:'o',v:c});i++;continue}
    throw Error('Unexpected '+c);
  }
  let p=0;const peek=()=>toks[p],isOp=v=>peek()&&peek().t==='o'&&peek().v===v;
  const rad=x=>deg?x*Math.PI/180:x, back=x=>deg?x*180/Math.PI:x;
  const fact=n=>{if(n<0||n!==Math.floor(n)||n>170)throw Error('Factorial needs 0–170');let r=1;for(let k=2;k<=n;k++)r*=k;return r};
  const F={sin:x=>Math.sin(rad(x)),cos:x=>Math.cos(rad(x)),tan:x=>Math.tan(rad(x)),
    asin:x=>back(Math.asin(x)),acos:x=>back(Math.acos(x)),atan:x=>back(Math.atan(x)),
    sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,ln:Math.log,log:Math.log10,sqrt:Math.sqrt,cbrt:Math.cbrt,
    abs:Math.abs,exp:Math.exp,fact:fact,sq:x=>x*x};
  const K={pi:Math.PI,e:Math.E,ans:ans};
  function expr_(){let v=term();while(isOp('+')||isOp('-')){const o=toks[p++].v;const r=term();v=o==='+'?v+r:v-r}return v}
  function term(){let v=unary();
    for(;;){
      if(isOp('*')||isOp('/')){const o=toks[p++].v;const r=unary();if(o==='/'&&r===0)throw Error("Can’t divide by zero");v=o==='*'?v*r:v/r}
      else if(peek()&&(peek().t==='n'||peek().t==='i'||isOp('('))){v*=unary()}
      else break}
    return v}
  function unary(){if(isOp('-')){p++;return -unary()}if(isOp('+')){p++;return unary()}return power()}
  function power(){const b=post();if(isOp('^')){p++;return Math.pow(b,unary())}return b}
  function post(){let v=prim();while(isOp('!')||isOp('%')){v=toks[p++].v==='!'?fact(v):v/100}return v}
  function prim(){
    const t=toks[p++];if(!t)throw Error('Incomplete expression');
    if(t.t==='n')return t.v;
    if(t.t==='o'&&t.v==='('){const v=expr_();if(!isOp(')'))throw Error('Missing )');p++;return v}
    if(t.t==='i'){
      if(t.v in F){if(!isOp('('))throw Error(t.v+' needs ( )');p++;const v=expr_();if(isOp(')'))p++;return F[t.v](v)}
      if(t.v in K)return K[t.v];
      throw Error('Unknown '+t.v)}
    throw Error('Unexpected '+t.v)}
  const out=expr_();if(p<toks.length)throw Error('Unexpected '+toks[p].v);
  if(!isFinite(out))throw Error('Result is undefined');
  return out;
}
const fmt=n=>{if(Object.is(n,-0))n=0;let a=Math.abs(n);
  if(a!==0&&(a>=1e12||a<1e-9))return n.toExponential(8).replace(/\.?0+e/,'e').replace('e+','e');
  return String(parseFloat(n.toPrecision(12)))};

/* ---------- Keys ---------- */
const L=[ // [label, insert, class, invLabel, invInsert]
 ['sin','sin(','fn','sin⁻¹','asin('],['cos','cos(','fn','cos⁻¹','acos('],['tan','tan(','fn','tan⁻¹','atan('],['ln','ln(','fn','eˣ','exp('],['log','log(','fn','10ˣ','10^('],
 ['√','sqrt(','fn','x²','^2'],['xʸ','^','fn','∛','cbrt('],['x!','!','fn'],['π','π','fn'],['e','e','fn'],
 ['AC','AC','clr'],['(','(','op'],[')',')','op'],['%','%','op'],['÷','÷','op'],
 ['7','7'],['8','8'],['9','9'],['×','×','op'],['⌫','BS','op'],
 ['4','4'],['5','5'],['6','6'],['−','−','op'],['Ans','ans','fn'],
 ['1','1'],['2','2'],['3','3'],['+','+','op'],['=','EQ','eq'],
 ['0','0'],['.','.'],['EXP','e','fn'],['±','NEG','op']
];
const kb=$('keys');
L.forEach(a=>{const b=document.createElement('button');b.className='k '+(a[2]||'');b.textContent=a[0];b.dataset.i=L.indexOf(a);
  if(a[0]==='EXP')b.setAttribute('aria-label','Exponent');kb.appendChild(b)});
// the 4th row's = key spans two rows, so drop the spare cell it covers
(function(){const eq=[...kb.children].find(b=>b.textContent==='=');const nxt=eq.nextElementSibling;if(nxt&&nxt.textContent==='0'){}})();

function refreshLabels(){
  [...kb.children].forEach(b=>{const a=L[b.dataset.i];if(a[3])b.textContent=inv?a[3]:a[0]});
}
function insert(a){
  const v=(inv&&a[4])?a[4]:a[1];
  if(justEq&&/^[0-9.πe]|^[a-z]/.test(v)&&v!=='e'||justEq&&/^[0-9.]/.test(v)){expr=''}
  justEq=false;
  if(v==='e'&&/\d$/.test(expr)&&a[0]==='EXP')expr+='e';else expr+=v;
  render();
}
function press(v,a){
  if(v==='AC'){expr='';justEq=false;return render()}
  if(v==='BS'){expr=expr.replace(/(sin|cos|tan|asin|acos|atan|exp|sqrt|cbrt|ln|log)\($|ans$|.$/u,'');return render()}
  if(v==='EQ')return equals();
  if(v==='NEG'){expr=expr.startsWith('−')?expr.slice(1):'−'+expr;return render()}
  if(justEq&&/^[+×÷−^!%]/.test(v)){expr=fmt(ans)}
  insert(a);
}
kb.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=L[b.dataset.i];press(a[1],a)});

function equals(){
  if(!expr)return;
  try{
    const r=evaluate(balance(expr));ans=r;
    history.unshift({e:balance(expr),r:fmt(r)});history=history.slice(0,30);
    $('expr').textContent=balance(expr)+' =';expr=fmt(r);justEq=true;setRes(fmt(r));drawHist();
  }catch(err){setRes(err.message,'err')}
}
function balance(s){let o=(s.match(/\(/g)||[]).length-(s.match(/\)/g)||[]).length;return o>0?s+')'.repeat(o):s}
function setRes(t,cls){const r=$('res');r.textContent=t;r.className='res'+(cls?' '+cls:'')}
function render(){
  $('expr').textContent=expr;$('expr').scrollLeft=1e6;
  if(!expr){setRes('0');return}
  try{setRes(fmt(evaluate(balance(expr))),'live')}catch{setRes(expr.slice(-14)||'0','live')}
  const r=$('res');if(/^[^0-9]/.test(r.textContent)&&!/^[−-]?\d/.test(r.textContent))r.className='res live';
}

/* ---------- Chips, memory, history ---------- */
$('angle').onclick=e=>{deg=!deg;e.target.textContent=deg?'DEG':'RAD';render()};
$('inv').onclick=e=>{inv=!inv;e.target.setAttribute('aria-pressed',inv);refreshLabels()};
$('hbtn').onclick=e=>{const h=$('hist');const o=h.classList.toggle('open');e.target.setAttribute('aria-pressed',o)};
$('theme').onclick=()=>{const d=document.documentElement,dark=matchMedia('(prefers-color-scheme:dark)').matches;
  const cur=d.dataset.theme||(dark?'dark':'light');d.dataset.theme=cur==='dark'?'light':'dark'};
document.querySelector('.mem').addEventListener('click',e=>{
  const m=e.target.dataset.m;if(!m)return;let cur=0;
  try{cur=expr?evaluate(balance(expr)):ans}catch{}
  if(m==='mc')mem=0;else if(m==='mr'){if(justEq)expr='';expr+=fmt(mem);justEq=false;render()}
  else if(m==='m+')mem+=cur;else if(m==='m-')mem-=cur;
});
function drawHist(){
  const h=$('hist');h.innerHTML='';
  if(!history.length){h.innerHTML='<div class="empty">Your calculations will appear here.</div>';return}
  history.forEach(x=>{const b=document.createElement('button');b.className='h-item';
    b.innerHTML='<small></small><b></b>';b.children[0].textContent=x.e;b.children[1].textContent=x.r;
    b.onclick=()=>{expr=x.r;justEq=false;render()};h.appendChild(b)});
}
drawHist();

/* ---------- Keyboard ---------- */
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key;let a=null;
  if(/^[0-9.]$/.test(k))a=[k,k];
  else if(k==='+')a=['+','+'];else if(k==='-')a=['−','−'];else if(k==='*')a=['×','×'];else if(k==='/'){a=['÷','÷'];e.preventDefault()}
  else if(k==='^')a=['^','^'];else if(k==='(')a=['(','('];else if(k===')')a=[')',')'];else if(k==='%')a=['%','%'];else if(k==='!')a=['!','!'];
  else if(k==='Enter'||k==='='){e.preventDefault();return equals()}
  else if(k==='Backspace')return press('BS',['BS','BS']);
  else if(k==='Escape')return press('AC',['AC','AC']);
  if(a){const saved=inv;inv=false;press(a[1],[a[0],a[1]]);inv=saved}
});
render();
})();
