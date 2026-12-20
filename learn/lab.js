(() => {
'use strict';
const $=id=>document.getElementById(id);
const prefix='kioku.study.v1.';
function day(){
 const d=new Date();
 return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
}
function read(id){
 try{
  const r=JSON.parse(localStorage.getItem(prefix+id));
  if(r && [r.day,r.score,r.total].every(Number.isInteger) && r.total>0 && r.score>=0 && r.score<=r.total)return r;
 }catch{}
}
function node(parent,tag,text,cls=''){
 const el=document.createElement(tag);
 el.textContent=text;el.className=cls;parent.append(el);return el;
}
if($('catalog')){
 const tabs=[...$('filters').children], links=[...$('catalog').children];
 $('filters').hidden=false;
 tabs.forEach((t,i)=>t.onclick=()=>{
  tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===t)));
  links.forEach(a=>a.hidden=i!==0 && +a.dataset.group!==i-1);
 });
 for(const a of links){
  const id=a.getAttribute('href').split('/')[1].split('.')[0], r=read(id);
  if(!r)continue;
  node(a,'b','前回 '+r.score+' / '+r.total);
  if(r.day<day()){
   const link=node($('reviews'),'a',a.querySelector('strong').textContent);
   link.href=a.href+'?review=1#play';
  }
 }
 if($('reviews').childElementCount){
  const n=$('reviews').childElementCount;
  $('reviews').prepend('今日の復習　');
  node($('today'),'a','前の問題を思い出そう　復習 '+n+'件 ↓','lab-link').href='#library';
 }
 return;
}
const {id,mode,deck}=JSON.parse($('play').dataset.lesson);
const board=$('board'), digit=mode==='digits', order=mode==='order', cards=mode==='cards';
const shuffle=a=>{
 const x=[...a];
 for(let i=x.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [x[i],x[j]]=[x[j],x[i]];
 }
 return x;
};
let previous=read(id),code='',round=[],score=0,index=0,errors=[],review=false;
const text=(s,cls)=>node(board,'p',s,cls);
function reset(label){
 board.replaceChildren();
 const h=node(board,'h3',label);
 h.tabIndex=-1;h.focus({preventScroll:true});
 const rect=$('play').getBoundingClientRect();
 if(rect.top<0||rect.top>innerHeight*.45)$('play').scrollIntoView();
}
function button(s,run,secondary=false,parent=board){
 const b=node(parent,'button',s,secondary?'alt':'');
 b.onclick=run;return b;
}
function ready(){
 document.body.classList.remove('testing');
 board.replaceChildren();
 if(previous){
  text('前回 '+previous.score+' / '+previous.total+'　'+(previous.day===day()?'今日':'前の日の記録'));
  if(!digit||/^\d{9}$/.test(previous.code))button('答えを隠して復習',()=>begin(true));
 }
 text(({order:'目印を順に覚え、隠したあと同じ順に選びます。',pairs:'組み合わせを覚え、左の言葉に合う相手を選びます。',choose:'問題ごとに一つ選びます。順番は毎回変わります。',cards:'声に出すか心の中で答え、見本を見て自分で採点します。',digits:'9桁を覚えて、隠したあとに数字を入力します。'})[mode]);
 button(previous?'最初から練習':'練習を始める',()=>begin(false));
}
function begin(again){
 review=again;score=index=0;errors=[];
 window.kiokuEvent?.(again?'review_start':'practice_start');
 if(digit)code=again?previous.code:Array.from({length:9},()=>Math.floor(Math.random()*10)).join('');
 round=digit?code.match(/.../g):order?deck:shuffle(deck);
 if(again||cards||mode==='choose')return ask();
 reset('まずは覚えよう');
 if(digit){
  const digits=text(round.join('　'),'code');
  button('区切りを切り替える',()=>digits.textContent=digits.textContent===code?round.join('　'):code,true);
 }else{
  const list=node(board,'ol','',order?'chain':'');
  round.forEach(a=>node(list,'li',a.join('　→　')));
  if(id==='story'){
   text('どんな事件でつなぐ？ ひとつずつ選んで場面を想像しよう。');
   const turns=[['つかまえたのは','空から落としたのは'],['開けた扉の向こうは','くるくる回って変身したのは'],['運んできたのは','ふわっと包み込んだのは'],['走り出して着いたのは','汽笛を鳴らして呼んだのは']];
   const parts=[];
   const sentence=text('','tale');
   const box=node(board,'div','','choices');
   function tell(i){
    box.replaceChildren();
    if(i===turns.length){button('隠して挑戦',ask);return}
    for(const v of turns[i])button(v+'…',()=>{
     parts.push(round[i][0]+'が'+v+'、'+round[i+1][0]+'。');
     sentence.textContent=parts.join(' ');tell(i+1);
    },true,box);
   }
   tell(0);return;
  }
 }
 button('隠して挑戦',ask);
}
function ask(){
 document.body.classList.add('testing');
 reset(digit?'金庫の番号は？':(index+1)+' / '+round.length+(review?'　復習':'　挑戦'));
 if(digit){
  const input=node(board,'input','');
  input.inputMode='numeric';input.maxLength=9;input.autocomplete='off';
  input.placeholder='数字9桁';input.setAttribute('aria-label','覚えた数字9桁');
  const status=text('');
  const check=()=>{
   const v=input.value.normalize('NFKC');
   if(!/^\d{9}$/.test(v)){status.textContent='数字を9つ入れてね。';return}
   round.forEach((g,i)=>{if(v.slice(i*3,i*3+3)===g)score++;else errors.push((i+1)+'組目　'+g)});
   finish();
  };
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)check()};
  button('金庫を開ける',check);button('答えを見る',()=>{errors=['もう一度、3桁ずつ読んでみよう。'];finish()},true);return;
 }
 const [cue,answer]=round[index];
 const prompt=order?(index===0?'最初の目印は？':round[index-1][0]+' の次は？'):cue;
 text(prompt,'prompt');
 if(cards){
  button('答えを見る',()=>{
   reset(prompt);text(answer,'prompt');
   button('言えた',()=>grade(true));button('もう少し',()=>grade(false),true);
  });
 }else{
  const choices=order?round.map(a=>a[0]):[...new Set(deck.map(a=>a[1]))];
  const group=node(board,'div','','choices');
  for(const v of shuffle(choices)){
   button(v,()=>{
    const correct=order?cue:answer,ok=v===correct;
    reset(ok?'正解！':'ここを覚えよう');
    text(prompt+'　→　'+correct,'prompt');
    if(!ok)text('選んだ答え　'+v);
    if(order)text('ここまで　'+round.slice(0,index+1).map(a=>a[0]).join(' → '));
    button(index+1===round.length?'結果を見る':'次へ',()=>grade(ok));
   },true,group);
  }
 }
}
function grade(ok){
 if(ok)score++;
 else errors.push(order?(index+1)+'番目　'+round[index][0]:round[index].join(' → '));
 if(++index===round.length)finish();else ask();
}
function finish(){
 document.body.classList.remove('testing');
 const total=round.length;
 reset((digit?(score===3?'金庫が開いた！':'3桁ずつ確認しよう'):'練習の結果'));
 text(score+' / '+total+(digit?' 組':cards?' 枚（自己採点）':' 問'),'prompt');
 if(digit)text('正しい番号　'+round.join(' ・ '));
 if(order)text(round.map(a=>a[0]).join(' → '));
 if(errors.length)text('おさらい　'+errors.join(' ／ '));
 if(previous)text('前回 '+previous.score+' / '+previous.total);
 if(previous && review && previous.day<day()){
  const diff=score-previous.score;
  text((day()-previous.day)+'日ぶりの復習　'+(diff===0?'前回と同じ点数':(diff>0?'＋':'−')+Math.abs(diff)+'点'));
 }
 if(errors.length===0)text(digit?'3つのまとまりを全部開けました。':'全部できました！ 今度は何も見ずに説明してみよう。');
 previous={score,total,day:day(),code};
 try{
  localStorage.setItem(prefix+id,JSON.stringify(previous));
  text('このブラウザに記録しました。明日はトップの「今日の復習」から挑戦できます。');
 }catch{text('このブラウザに記録できません。今はここで再挑戦できます。')}
 window.kiokuEvent?.('practice_complete');
 button('同じ問題をもう一度',()=>begin(true));
 button(digit?'別の暗号に挑戦':'最初から練習',()=>begin(false),true);
 node(board,'a','ほかの練習を選ぶ →').href='../index.html#library';
}
$('clear').onclick=()=>{
 try{localStorage.removeItem(prefix+id);previous=null;ready();$('msg').textContent='この練習の記録を消しました。'}
 catch{$('msg').textContent='記録にアクセスできません。'}
};
ready();
if(previous && location.search==='?review=1' && (!digit||/^\d{9}$/.test(previous.code)))begin(true);
})();
