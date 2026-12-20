import {places,rooms} from './layout.js';
import {KEY,initial,validate,makeHome,nextNumber,put,assess,samples} from './memory.js';
import {createScene} from './scene.js?v=play3';
const $=id=>document.getElementById(id),escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state=initial(),blocked=false;try{const saved=localStorage.getItem(KEY);if(saved)state=validate(JSON.parse(saved));}catch(e){blocked=true;$('error').hidden=false;$('error').textContent='保存データを読み取れませんでした。元のデータを守るため自動保存を止めています。';}
let inside=false,opened=false,index=0,busy=false,ready=false,scene,practice=null,mapOpen=false;
const home=()=>state.homes[state.active];const current=()=>places[index];
function error(message){$('error').textContent=message;$('error').hidden=false;}
function save(){if(blocked){$('status').textContent='自動保存を停止中';return false;}try{localStorage.setItem(KEY,JSON.stringify(state));$('status').textContent='このブラウザに保存しました';return true;}catch(e){$('status').textContent='この変更は未保存です';error('保存できませんでした。保存と設定から記録をファイルに書き出してください。');return false;}}
function sync(){scene.sync(home().slots,!!practice);}
function persistForm(){if(!inside||practice||!$('word'))return;put(home(),current().id,$('word').value,$('story').value);save();sync();}
function bind(id,handler){const el=$(id);if(el)el.addEventListener('click',handler);}
function miniMap(){return `<details ${mapOpen?'open':''} id="mapDetails"><summary class="mapsummary">間取りと現在地を見る</summary><div class="map"><svg viewBox="80 140 640 1080" role="img" aria-label="3LDKの間取り。現在地は${escape(current().zone)}">${rooms.map(([,name,x,z,w,d])=>`<rect class="room ${inside&&current().zone===name?'active':''}" x="${x}" y="${z}" width="${w}" height="${d}" rx="6"/><text x="${x+w/2}" y="${z+d/2+8}" style="font-size:${w<130?19:26}px">${name==='リビング・ダイニング'?'LD':name==='洗面脱衣室'?'洗面室':name}</text>`).join('')}${inside?`<circle class="dot" cx="${current().stand.x*88+100}" cy="${current().stand.z*88+180}" r="13"/>`:''}<text x="400" y="164" style="font-size:24px">玄関ドア</text></svg></div></details>`;}
// On phones the document scrolls under a sticky scene. On desktop only the side panel scrolls.
function showPlace(){
 const panel=document.querySelector('aside');
 panel.scrollTop=0;
 if(getComputedStyle($('view')).position==='sticky'){
  window.scrollTo(0,document.querySelector('main').offsetTop);
 }
}
function duePlaces(h,now=Date.now()){
 return places.filter(p=>h.slots[p.id].word&&h.slots[p.id].due<=now);
}
function reviewTime(time){
 return new Date(time).toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
}
function corridorReview(){
 const now=Date.now();
 const counts=state.homes.map(h=>duePlaces(h,now).length);
 const target=counts[state.active]?state.active:counts.findIndex(Boolean);
 if(target<0){
  const dates=state.homes.flatMap(h=>Object.values(h.slots).filter(s=>s.word).map(s=>s.due));
  return dates.length?`<p class="note">次の復習は ${reviewTime(Math.min(...dates))} から</p>`:'';
 }
 return `<button class="full" id="fromDoor" data-home="${target}">${state.homes[target].number}号室の復習を始める（${counts[target]}件）</button>`;
}
function switchHome(i){
 state.active=i;opened=false;index=0;save();scene.reset(home().number);sync();render();showPlace();
}
// The first three locations share the regular home and review schedule.
const firstThree = [0, 1, 2];
const prompts = [
 ['りんご', word => '下駄箱を開けたら、「' + word + '」が勢いよく飛び出す。'],
 ['牛乳', word => '玄関の段差を踏むと、足元から「' + word + '」が噴き出す。'],
 ['パン', word => 'ベッドの上で、大きな「' + word + '」がぽんぽん跳ねる。'],
];
let guided = false;
const lessonWords = (() => {
 if (location.hash !== '#lesson') return [];
 try {
  const raw = sessionStorage.getItem('kioku.lesson');
  sessionStorage.removeItem('kioku.lesson');
  const values = JSON.parse(raw);
  if (Array.isArray(values) && values.length===3 && values.every(v=>typeof v==='string' && v.trim() && v.length<=40)) return values;
 } catch {}
 return [];
})();
function threeIntro() {
 const count = firstThree.filter(i => home().slots[places[i].id].word).length;
 return `<small>記憶のマンション · ${home().number}号室</small>
  <h2>3つの場所に、3つの言葉</h2>
  <p class="intro">下駄箱、玄関の段差、ベッドを巡ります。言葉を置いたら、札を隠してもう一度歩きましょう。</p>
  ${corridorReview()}
  <button class="full" id="three">3語で練習${count ? '（'+count+'語配置済み）' : 'を始める →'}</button>
  <p class="note">${count ? '置いた言葉はそのまま使います。別の言葉で試すには、新しい住戸を作ってください。' : '自分の言葉か見本を選べます。置いた言葉はこのブラウザに残ります。'}</p>
  <div class="separator"></div><h3>自由に歩く · 27か所</h3>`;
}
function renderGuide() {
 const slot = home().slots[current().id];
 const [sample, story] = prompts[index];
 const name = index === 1 ? '上がり框（玄関の段差）' : current().name;
 const next = index === 2 ? '札を隠して思い出す' : '次の場所へ →';
 $('content').innerHTML = `<div class="guided">
  <small>3語で練習　${index+1} / 3</small>
  <h2 tabindex="-1">${escape(name)}</h2>
  ${slot.word ? `
   <div class="answer"><strong>${escape(slot.word)}</strong><p>${escape(slot.story || story(slot.word))}</p></div>
   <p class="intro">場面を思い浮かべてから進みましょう。</p>
   <button class="full" id="guideNext">${next}</button>` : `
   <label for="guideWord">ここで覚えたい言葉</label>
   <input id="guideWord" type="text" maxlength="40" autocomplete="off" placeholder="例：${sample}">
   <p class="example" id="imageHint"></p>
   <button class="full" id="placeWord">見本の「${sample}」を置く</button>`}
  <button class="back full" id="freeMode">自由に歩く・言葉を編集する</button></div>`;
 const input = $('guideWord');
 if (input) {
  function preview() {
   const word = input.value.trim();
   $('imageHint').textContent = slot.story || story(word || sample);
   $('placeWord').textContent = word ? 'この言葉を置く' : '見本の「' + sample + '」を置く';
  }
  if (lessonWords[index] && !slot.story) input.value=lessonWords[index];
  input.addEventListener('input',preview);
  preview();
  bind('placeWord',()=>{
   const word = input.value.trim() || sample;
   // Preserve even a note saved without a word.
   put(home(),current().id,word,slot.story || story(word));
   save();sync();render();showPlace();
  });
 }
 bind('guideNext',()=>{
  if (index < 2) {go(index+1);return;}
  guided=false;
  window.kiokuEvent?.('practice_start');
  runPractice(firstThree,false,true);
 });
 bind('freeMode',()=>{guided=false;render();showPlace();});
 if(!busy) $('content').querySelector('h2').focus({preventScroll:true});
}
function enter(review=false,three=false){
 if(!opened)opened=scene.openFront();
 if(review)scene.sync(home().slots,true);
 scene.enter(()=>{
  inside=true;index=0;guided=three;
  window.kiokuEvent?.('game_start');
  if(three) window.kiokuEvent?.('guided_start');
  if(review && duePlaces(home()).length){startPractice('due');return;}
  render();sync();showPlace();
 },three);
}
function render(){if(!ready)return;$('homeLabel').textContent=`${home().number}号室 · 3LDK`;$('location').textContent=inside?current().zone:'共用廊下';$('walk').hidden=!busy;$('overview').disabled=busy;$('overview').hidden=!!practice;$('overview').textContent=scene.isOverview()?'元の場所に戻る':'住戸全体を見る';const n=Object.values(home().slots).filter(s=>s.word).length;
 if(!inside){$('content').innerHTML=`${threeIntro()}<button id="door" class="full ${opened?'secondary':''}">${opened?'玄関を閉める':'玄関を開ける'}</button>${opened?'<button id="enter" class="full">住戸に入る →</button>':'<p class="note">扉を開けるところから始めましょう。</p>'}<label for="homes">記憶の住戸</label><select id="homes">${state.homes.map((h,i)=>`<option value="${i}" ${i===state.active?'selected':''}>${h.number}号室${h.name===h.number+'号室'?'':' — '+escape(h.name)}${duePlaces(h).length?'（復習 '+duePlaces(h).length+'件）':''}</option>`).join('')}</select><div class="row"><button id="add" class="secondary">次の住戸をつくる</button></div><p class="note">この住戸には ${n} / ${places.length} 件の記憶があります。<br>別の住戸を増やしても、ここに置いた記憶は残ります。</p>${miniMap()}`;
 bind('three',()=>enter(false,true));
 bind('door',()=>{opened=scene.openFront();render();});bind('enter',()=>enter());
 bind('fromDoor',()=>{
  const i=Number($('fromDoor').dataset.home);
  if(i!==state.active)switchHome(i);
  enter(true);
 });
 $('homes').onchange=e=>switchHome(+e.target.value);
 bind('add',()=>{if(state.homes.length>=40){error('住戸は40戸まで作れます。');return;}state.homes.push(makeHome(nextNumber(state.homes)));switchHome(state.homes.length-1);});
 }else if(guided){
  renderGuide();
 }else if(practice?.finished){
  const {missed,queue,retry}=practice;
  const next=Math.min(...queue.map(i=>home().slots[places[i].id].due));
  $('content').innerHTML=`<small>${home().number}号室 · ${retry?'再挑戦':'練習'}の結果</small>
   <h2 class="score">${queue.length}か所中${queue.length-missed.length}か所 思い出せました</h2>
   ${missed.length?`<p class="note">もう一度　${missed.map(i=>escape(places[i].name)).join('、')}</p>
    <button class="full" id="retry">この${missed.length}か所だけもう一度</button>`:''}
   <p class="note">この練習の次回は ${reviewTime(next)} から</p>
   <button id="stopPractice" class="secondary full">言葉を置く画面へ</button>
   <button id="exit" class="back full">玄関から共用廊下へ戻る</button>`;
  bind('retry',()=>runPractice(missed,true));
  bind('stopPractice',stopPractice);
  bind('exit',exitHome);
 }else{
 const p=current(),slot=home().slots[p.id];$('content').innerHTML=`<small>${escape(p.zone)} · ${String(index+1).padStart(2,'0')} / ${places.length}</small><h2>${escape(p.name)}</h2>${practice?practiceHTML(slot):`<p class="count">住戸の記憶 ${n} / ${places.length}</p><label for="word">ここに置く、覚えたい言葉</label><input id="word" type="text" maxlength="40" placeholder="例：空を飛ぶりんご" value="${escape(slot.word)}"><label for="story">この場所と結びつけるイメージ</label><textarea id="story" maxlength="500" placeholder="家具と記憶が一緒に動く、変わった場面を想像します。">${escape(slot.story)}</textarea><button id="save" class="full">この場所に置く</button><p class="note">言葉は景色の中に札で表示されます。</p><div class="row"><button id="prev" class="secondary" ${index===0||practice?'disabled':''}>← 前の場所</button><button id="next" class="secondary" ${index===places.length-1||practice?'disabled':''}>次の場所 →</button></div><label for="places">場所へ移動</label><select id="places">${places.map((p,i)=>`<option value="${i}" ${i===index?'selected':''}>${String(i+1).padStart(2,'0')} ${escape(p.zone)} / ${escape(p.name)}${home().slots[p.id].word?' ●':''}</option>`).join('')}</select>${miniMap()}<div class="separator"></div><h3>頭の中で、もう一度歩く</h3><div class="row"><button id="practiceAll" class="secondary" ${n?'':'disabled'}>住戸全体で練習</button><button id="practiceZone" class="secondary" ${places.some(p=>p.zone===current().zone&&home().slots[p.id].word)?'':'disabled'}>この部屋で練習</button></div><button id="review" class="full secondary" ${Object.values(home().slots).some(s=>s.word&&s.due<=Date.now())?'':'disabled'}>復習する記憶を巡る</button><button id="sample" class="back">最初の6地点の空きに見本を置く</button><label for="homeName">この住戸の名前</label><input id="homeName" class="homeName" type="text" maxlength="40" value="${escape(home().name)}"><button id="exit" class="back full">玄関から共用廊下へ戻る</button>`}`;
 bind('save',()=>{persistForm();render();});if($('word')){for(const id of ['word','story'])$(id).addEventListener('change',persistForm);}
 bind('prev',()=>go(index-1));bind('next',()=>go(index+1));if($('places'))$('places').onchange=e=>go(+e.target.value);
 bind('exit',exitHome);
 bind('sample',()=>{persistForm();samples.forEach((a,i)=>{if(!home().slots[places[i].id].word&&!home().slots[places[i].id].story)put(home(),places[i].id,...a);});save();sync();render();});
 if($('homeName'))$('homeName').onchange=e=>{home().name=e.target.value.trim()||`${home().number}号室`;save();};
 bind('practiceAll',()=>startPractice('all'));bind('practiceZone',()=>startPractice('zone'));bind('review',()=>startPractice('due'));
 bind('reveal',()=>{$('blind').hidden=true;practice.revealed=true;render();});bind('correct',()=>grade(true));bind('again',()=>grade(false));bind('practiceNext',()=>{
  $('blind').hidden=true;
  if(practice.cursor+1===practice.queue.length){
   practice.finished=true;
   if(practice.three && !practice.retry) window.kiokuEvent?.('guided_complete');
   render();showPlace();
  }else{
   practice.cursor++;practice.revealed=false;practice.graded=false;
   go(practice.queue[practice.cursor]);
  }
 });
 bind('stopPractice',stopPractice);bind('hideRoom',()=>{$('blind').hidden=false;});
 }
 if($('mapDetails'))$('mapDetails').ontoggle=e=>mapOpen=e.target.open;
 if(busy){$('content').querySelectorAll('button,input,select,textarea').forEach(el=>el.disabled=true);}
}
function practiceHTML(slot){return `<div class="practice"><small>${practice.retry?'再挑戦':'思い出す練習'} ${practice.cursor+1} / ${practice.queue.length}</small><p>この場所に、何を置きましたか？<br>言葉と場面を思い出してみましょう。</p><button id="hideRoom" class="secondary full">景色も隠して思い浮かべる</button></div>${practice.revealed?`<div class="answer"><strong>${escape(slot.word)}</strong><p>${escape(slot.story)}</p></div>${practice.graded?`<button id="practiceNext" class="full">${practice.cursor+1===practice.queue.length?'結果を見る':'次へ進む →'}</button>`:'<div class="row"><button id="correct">思い出せた</button><button id="again" class="secondary">あとで再挑戦</button></div>'}`:'<button id="reveal" class="full">答えを見る</button>'}<button id="stopPractice" class="back full">練習を終える</button>`;}
function stopPractice(){
 practice=null;$('blind').hidden=true;sync();render();showPlace();
}
function exitHome(){
 persistForm();$('blind').hidden=true;
 scene.exit(()=>{inside=false;opened=false;practice=null;index=0;sync();render();showPlace();});
}
function go(i){
 if(busy||i<0||i>=places.length)return;
 persistForm();
 scene.visit(i,()=>{index=i;render();sync();showPlace();});
}
function startPractice(mode){
 persistForm();
 const queue=places.map((p,i)=>({p,i,s:home().slots[p.id]}))
  .filter(({p,s})=>s.word&&(mode!=='zone'||p.zone===current().zone)&&(mode!=='due'||s.due<=Date.now()))
  .map(a=>a.i);
 if(!queue.length)return;
 window.kiokuEvent?.(mode==='due'?'review_start':'practice_start');
 runPractice(queue,false);
}
function runPractice(queue,retry,three=false){
 practice={queue,retry,three,missed:[],cursor:0,revealed:false,graded:false,finished:false};
 $('blind').hidden=true;sync();go(queue[0]);
}
function grade(success){
 if(!practice||practice.graded||!practice.revealed)return;
 if(!success)practice.missed.push(index);
 // A same-session retry must not push tomorrow's review further away.
 const slot=home().slots[current().id];
 if(!practice.retry && !(practice.three && slot.due>Date.now())){assess(slot,success);save();}
 practice.graded=true;render();
}
function download(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`記憶の住戸_${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
try{scene=createScene($('view'),{onBusy:v=>{busy=v;$('pause').textContent='一時停止';render();},onError:error});await scene.lighting;ready=true;scene.setReduced(state.reduced);scene.reset(home().number);sync();$('loading').hidden=true;render();}catch(e){error('3Dを開始できませんでした。ページを再読み込みしてください。');$('loading').textContent='3Dの読み込みに失敗しました';console.error(e);}
bind('settingsButton',()=>{persistForm();$('reduced').checked=state.reduced;$('settings').showModal();});$('reduced').onchange=e=>{state.reduced=e.target.checked;scene?.setReduced(state.reduced);save();};bind('export',()=>{persistForm();download();});$('import').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>1500000)throw Error('ファイルが大きすぎます。');const next=validate(JSON.parse(await file.text()));download();localStorage.setItem(KEY,JSON.stringify(next));state=next;blocked=false;guided=false;inside=false;opened=false;index=0;practice=null;scene.reset(home().number);scene.setReduced(state.reduced);sync();render();$('importStatus').textContent='読み込みました。玄関から始められます。';}catch(err){$('importStatus').textContent=`読み込めませんでした：${err.message}`;}e.target.value='';};
bind('overview',()=>{$('overview').textContent=scene.overview()?'元の場所に戻る':'住戸全体を見る';});bind('pause',()=>{$('pause').textContent=scene.pause()?'歩くのを再開':'一時停止';});bind('face',()=>scene.face());bind('left',()=>scene.turn(Math.PI/6));bind('right',()=>scene.turn(-Math.PI/6));bind('unblind',()=>{$('blind').hidden=true;});window.addEventListener('pagehide',persistForm);
