(()=>{
'use strict';
const key='kioku.week.home.v1', offsets=[0,1,3,7];
const words=[['玄関','鍵','key','ドアより大きな鍵を回す。'],['台所','牛乳','milk','蛇口から牛乳が勢いよく出る。'],['寝室','月','moon','窓から入った月がベッドで跳ねる。']];
function today(){
 const d=new Date();
 return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
}
const date=n=>new Date(n*86400000).toISOString().slice(0,10).replaceAll('-','/');
let state={history:[]},canSave=true;
try{
 const old=JSON.parse(localStorage.getItem(key));
 if(old && Array.isArray(old.history)&&old.history.every(r=>Number.isInteger(r.day)&&Number.isInteger(r.slot)&&Number.isInteger(r.score)&&r.score>=0&&r.score<=3))state=old;
}catch{canSave=false}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));canSave=true}catch{canSave=false}
}
function due(){
 const h=state.history;
 if(!h.length)return 0;
 const last=h[h.length-1],elapsed=today()-h[0].day;
 const slot=offsets.filter(n=>n<=elapsed).length-1;
 return slot>last.slot?slot:-1;
}
function next(){
 const h=state.history;
 if(!h.length)return '';
 const slot=h[h.length-1].slot;
 if(slot===3)return '1週間分の記録ができました。';
 return due()>0?'今日の復習があります。':'次の復習は'+date(h[0].day+offsets[slot+1])+'です。';
}
function add(parent,tag,text,cls=''){
 const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e;
}
const top=document.getElementById('today');
if(top){
 if(state.pending||state.history.length){
  const start=state.pending||due()>0;
  add(top,'strong','英単語の3語　'+(state.pending?'練習の続きがあります。':next()));
  add(top,'a',start?'見本を隠して始める →':'復習の記録を見る →').href='learn/forgetting.html'+(start?'?resume=1#week':'#week');
 }
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 return;
}
const box=document.getElementById('week');
if(!box)return;
const id=box.dataset.id;
const emit=e=>window.kiokuEvent?.(e);
const line=(s,c)=>add(box,'p',s,c);
function button(s,f,alt=false,parent=box){
 const b=add(parent,'button',s,alt?'alt':'');b.onclick=f;return b;
}
function link(s,url){add(box,'a',s).href=url}
function panel(label,hide=false,focus=true){
 document.body.classList.toggle('recalling',hide);
 box.replaceChildren();
 const h=add(box,'h2',label);
 if(focus){h.tabIndex=-1;h.focus({preventScroll:true});box.scrollIntoView({block:'start'})}
}
function chart(h){
 const total=Math.max(7,h[h.length-1].day-h[0].day);
 const x=r=>30+239*(r.day-h[0].day)/total,y=r=>110-28*r.score;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 300 155');svg.setAttribute('aria-hidden','true');
 function paint(tag,attrs,label=''){
  const el=document.createElementNS(svg.namespaceURI,tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  el.textContent=label;svg.append(el);
 }
 for(let i=0;i<4;i++)paint('line',{x1:26,x2:278,y1:110-i*28,y2:110-i*28,stroke:'#bfcebd'});
 h.forEach((r,i)=>{
  const prev=h[i-1];
  if(prev&&r.slot===prev.slot+1)paint('line',{x1:x(prev),x2:x(r),y1:y(prev),y2:y(r),stroke:'#17614f','stroke-width':3});
  paint('circle',{cx:x(r),cy:y(r),r:5,fill:'#ab401d'});
  if(total===7||i===0||i===h.length-1){
   for(const [at,s] of [[y(r)-10,r.score+'語'],[138,i?r.day-h[0].day+'日':'直後']])
    paint('text',{x:x(r),y:at,'text-anchor':'middle',fill:'#173f38','font-size':13},s);
  }
 });
 box.append(svg);
 for(const r of h)line(date(r.day)+'　'+(r.slot?r.day-h[0].day+'日後':'直後')+'　'+r.score+' / 3 語');
}
function overview(focus=false){
 const h=state.history;
 panel(h.length?'わたしの復習記録':'家の中で覚える3語',false,focus);
 if(state.pending)button('続きから答える',()=>begin());
 else if(due()>0)button('見本を隠して復習する',()=>begin());
 if(h.length){
  line(next());chart(h);
  line('3語中、英語で言えた数（自己採点）。復習を含む記録です。休んだ回は点数に入れません。');
  button('もう一度練習（記録なし）',()=>begin(true),true);
  button('3語の記録を消す',()=>{
   if(confirm('家の中の英単語3語の履歴と途中の回答だけを消しますか？')){
    try{localStorage.removeItem(key);state={history:[]};overview(true)}catch{line('このブラウザでは削除できません。')}
   }
  },true);
 }else if(!state.pending){
  if(id==='forgetting'){
   line('記録の例（架空）　直後3語 → 翌日1語 → 3日後2語 → 7日後3語。');
   line('まずは今日の3語を覚えて、自分の最初の点をつけましょう。');
   link('英単語を3つ覚える →','english.html#week');
  }else{
   line('いつも通る順番に、次の場面を思い浮かべてください。');
   for(const [place,j,e,s] of words){
    const l=add(box,'div','','track');add(l,'strong',place+'　'+e+'（'+j+'）');add(l,'div',s);
   }
   button('隠して思い出す',()=>begin());
  }
 }
 line('この端末の同じブラウザで、初回の翌日・3日後・7日後に復習できます。');
 if(!canSave)line('記録を保存できません。この画面を開いている間だけ練習できます。');
}
function begin(practice=false){
 const slot=due(),review=state.history.length>0;
 if(!practice&&slot<0&&!state.pending)return overview(true);
 const answers=practice?[]:state.pending?.answers||[];
 function persist(){if(!practice){state.pending={answers};save()}}
 persist();emit(review?'review_start':'practice_start');
 function ask(){
  const [place,j,e,s]=words[answers.length];
  panel(place+'　'+(answers.length+1)+' / 3',true);
  line(j+'を英語で言える？','recite');
  button('答えを見る',()=>{
   panel(place+'で思い出そう',true);line(e,'recite');line(s);
   button('言えた',()=>grade(true));button('まだだった',()=>grade(false),true);
  });
 }
 function grade(ok){
  answers.push(ok);
  if(answers.length<3){persist();ask();return}
  const score=answers.filter(Boolean).length;
  if(!practice){
   const target=due();
   if(target>=0)state.history.push({day:today(),slot:target,score});
   delete state.pending;save();
  }
  emit(review?'review_complete':'practice_complete');
  panel(score+' / 3 語を思い出せた');
  const missed=words.filter((w,i)=>!answers[i]).map(w=>w[2]);
  line(missed.length?'もう一度言ってみよう　'+missed.join('・'):'3語とも言えました！');
  if(!canSave)line('記録を保存できませんでした。');
  else if(!practice)line(next()+' このページをブックマークしておこう。');
  button('復習記録を見る',()=>overview(true));
  button('3語をマンションで試す',()=>{
   try{sessionStorage.setItem('kioku.lesson',JSON.stringify(words.map(w=>w[2])));location.assign('../residence/#lesson')}
   catch{line('言葉を渡せませんでした。');link('手入力で試す','../residence/')}
  },true);
  line('入室後は「3語で練習」を選んでね。空き枠だけに候補が出ます。');
 }
 ask();
}
function test(focus=false){
 panel('いくつ覚えられるかな？',false,focus);
 line('言葉を見た順にタップして並べます。まずは3つから。');
 for(const size of [3,5,7])button(size+'つに挑戦',()=>run(size));
}
function run(n){
 const mix=a=>{
  const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b;
 };
 const seq=mix('灯台 鍵 船 朝日 傘 月 望遠鏡 くじら 花火 雪 山 電車'.split(' ')).slice(0,n);
 const order=mix(seq),chosen=[];
 if(order.every((s,i)=>s===seq[i]))order.reverse();
 emit('practice_start');
 panel('順番に覚えよう');line(seq.join(' → '),'recite');button('隠して並べる',draw);
 function draw(){
  if(chosen.length===n){
   const score=chosen.filter((w,i)=>w===seq[i]).length;
   panel(n+'個中'+score+'個が同じ位置');
   line('あなた　'+chosen.join(' → '));line('お題　'+seq.join(' → '));
   emit('practice_complete');button('別のお題で挑戦',()=>run(n));button('数を選び直す',()=>test(true),true);
   add(box,'br','');link('物語にして覚えるコツ →','story.html');return;
  }
  panel('最初から順に選ぼう',true);
  line(chosen.join(' → ')||'？','recite');
  const group=add(box,'div','','tiles');
  order.filter(w=>!chosen.includes(w)).forEach(w=>button(w,()=>{chosen.push(w);draw()},true,group));
  if(chosen.length)button('ひとつ戻す',()=>{chosen.pop();draw()},true);
 }
}
function goro(focus=false){
 panel('自分の語呂合わせを作ろう',false,focus);
 line('8（や）・3（さ）・1（い）で野菜。数字を変えて、読みを選んでみよう。暗証番号は使わないでね。');
 const num=add(box,'input','');num.value='831';num.maxLength=4;num.inputMode='numeric';num.setAttribute('aria-label','数字2〜4桁');
 const out=add(box,'div','');
 const readings=['れい まる お','い いち ひ','に ふ つ','さ さん み','し よ よん','ご こ いつ','ろ む ろく','な しち なな','や は ば','く きゅう こ'];
 function prepare(){
  out.replaceChildren();
  const digits=num.value.normalize('NFKC');
  if(!/^\d{2,4}$/.test(digits)){add(out,'p','2〜4桁の数字を入れてね。');return}
  const picks=Array.from(digits,x=>{
   const select=add(out,'select','');select.setAttribute('aria-label',x+'の読み');
   readings[x].split(' ').forEach(r=>add(select,'option',r));return select;
  });
  const clue=add(out,'p','','recite');
  const update=()=>clue.textContent=picks.map(p=>p.value).join('・');
  picks.forEach(p=>p.onchange=update);update();
  const label=add(out,'label','思い浮かべた場面（任意）');
  const story=add(label,'input','');story.placeholder='例　大きな野菜が空を飛ぶ';story.maxLength=60;
  button('数字を隠す',()=>{
   emit('practice_start');panel('元の数字は？',true);
   line(clue.textContent,'recite');line(story.value);
   const answer=add(box,'input','');answer.inputMode='numeric';answer.maxLength=4;answer.setAttribute('aria-label','元の数字');
   button('答え合わせ',()=>{
    panel(answer.value.normalize('NFKC')===digits?'正解！':'もう一度つなげてみよう');
    line(clue.textContent+' → '+digits,'recite');emit('practice_complete');
    button('別の語呂を作る',()=>goro(true));
   });
  },false,out);
 }
 num.oninput=prepare;prepare();
}
function kanji(){
 panel('上の線が長いのは？',false,false);
 line('未　末','recite');line('「末」は木の先、つまり上が長い。「未」は上が短い。形を見比べてね。');
 button('見本を隠す',()=>{
  emit('practice_start');panel('「週まつ」の「まつ」は？',true);
  for(const word of ['末','未'])button(word,()=>{
   panel(word==='末'?'正解！':'上の線に注目',true);
   line('週末の「末」は上が長い字です。');
   button('隠して紙に書く',()=>{
    panel('「しゅうまつ」と書いてみよう',true);
    button('見本と比べる',()=>{panel('上の線を見比べよう');line('週末','recite');emit('practice_complete');link('似ている漢字をもっと試す ↓','#play')});
   });
  },true);
 });
}
if(id==='memory-test')test();
else if(id==='goro')goro();
else if(id==='kanji')kanji();
else if(location.search==='?resume=1'&&(state.pending||due()>0))begin();
else overview();
})();
