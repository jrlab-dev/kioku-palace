/* 記憶の宮殿専用。記録・入力・写真・任意のURLパラメーターは計測しない。 */
(() => {
  'use strict';
  const id = 'G-7FR0M4NMTT';
  const origin = 'https://kioku.jr-genius.jp';
  const key = 'kioku_nocount';
  const pages = new Map([
    // lab:start
    ['/learn/story.html', 'lab_story'],
    ['/learn/link.html', 'lab_link'],
    ['/learn/chunk.html', 'lab_chunk'],
    ['/learn/peg.html', 'lab_peg'],
    ['/learn/goro.html', 'lab_goro'],
    ['/learn/recall.html', 'lab_recall'],
    ['/learn/spacing.html', 'lab_spacing'],
    ['/learn/mix.html', 'lab_mix'],
    ['/learn/explain.html', 'lab_explain'],
    ['/learn/sort.html', 'lab_sort'],
    ['/learn/english.html', 'lab_english'],
    ['/learn/kanji.html', 'lab_kanji'],
    ['/learn/history.html', 'lab_history'],
    ['/learn/science.html', 'lab_science'],
    ['/learn/speech.html', 'lab_speech'],
    ['/learn/forgetting.html', 'lab_forgetting'],
    ['/learn/memory-test.html', 'lab_memory-test'],
    // lab:end
    ['/', 'guide'], ['/tsukurikata.html', 'lesson'], ['/trial/', 'shrine'], ['/conbini-v2/', 'store'],
    ['/residence/', 'residence'], ['/home.html', 'custom'], ['/drill.html', 'drill'],
    ['/jinja.html', 'classic_shrine'], ['/conbini.html', 'classic_store'],
  ]);
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const game = pages.get(path);
  if (!game || window.kiokuEvent) return;

  const query = new URLSearchParams(location.search);
  const toggle = document.getElementById('kioku-toggle');
  const note = document.getElementById('kioku-status');
  let off = true;
  try {
    if (query.get('nocount') === '1') localStorage.setItem(key, '1');
    if (query.get('nocount') === '0') localStorage.removeItem(key);
    off = localStorage.getItem(key) === '1';
  } catch { /* 保存不可のときは計測しない */ }
  const privacy = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  const ready = /^G-[A-Z0-9]{8,14}$/.test(id) && location.origin === origin;
  if (toggle && note) {
    if (location.hash === '#analytics') toggle.closest('details').open = true;
    note.textContent = !ready ? 'このページでは計測していません。' :
      privacy ? 'ブラウザの設定により計測を停止しています。' :
      off ? 'このブラウザでは計測を停止しています。' : 'このブラウザでは計測が有効です。';
    if (ready && !privacy) {
      toggle.hidden = false;
      toggle.textContent = off ? '計測を再開する' : '計測を停止する';
      toggle.onclick = () => {
        try {
          if (off) localStorage.removeItem(key);
          else localStorage.setItem(key, '1');
          window['ga-disable-' + id] = true;
          history.replaceState(null,'',location.pathname + '#analytics');
          location.reload();
        } catch { note.textContent = 'ブラウザの設定を保存できませんでした。'; }
      };
    }
  }
  if (!ready || off || privacy || query.has('inspect') || query.has('nocount')) return;
  window.addEventListener('storage', e => {
    if (e.key === key && e.newValue === '1') window['ga-disable-' + id] = true;
  });

  // 参照元はサイト単位。キャンペーンは運営用の決められた値のみ受け取る。
  const config = {
    page_location: origin + path, page_referrer: '', cookie_domain: 'none',
    cookie_prefix: 'kioku', allow_google_signals: false,
    allow_ad_personalization_signals: false, send_page_view: true,
  };
  try {
    const ref = new URL(document.referrer);
    if (['https:', 'http:'].includes(ref.protocol)) config.page_referrer = ref.origin + '/';
  } catch {}
  const source = query.get('utm_source'), medium = query.get('utm_medium');
  if (['x','twitter','instagram','line','youtube','jr-genius','facebook'].includes(source)
      && ['social','referral','video'].includes(medium)) {
    config.campaign_source = source;
    config.campaign_medium = medium;
  }

  window.dataLayer = window.dataLayer || [];
  function tag() { window.dataLayer.push(arguments); }
  tag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  tag('js', new Date());
  tag('config', id, config);
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'origin';
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(script);

  const allowed = ['guide','lesson'].includes(game) ? ['quiz_start', 'quiz_complete'] :
    ['game_start', 'game_resume', 'review_start', 'practice_start'];
  if (game.startsWith('lab_')) allowed.push('practice_complete','review_complete');
  if (game === 'residence') allowed.push('guided_start', 'guided_complete');
  window.kiokuEvent = event => {
    if (allowed.includes(event)) tag('event', event, {send_to:id, game});
  };
  if (game === 'guide') {
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || link.origin !== origin) return;
      const target = pages.get(link.pathname);
      if (target && target !== 'guide') {
        tag('event','select_content',{send_to:id,content_type:target==='lesson'?'guide':'game',content_id:target});
      }
    }, true);
  }
})();
