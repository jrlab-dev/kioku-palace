"use strict";
const get = (id) => document.getElementById(id);
const stops = [...document.querySelectorAll(".journey li")].map((li, i) => ({
  place: ["鳥居", "橋", "石灯籠"][i],
  item: li.querySelector("strong").textContent,
  story: li.querySelector("p").textContent,
  picture: li.querySelector("svg"),
}));
const options = get("options"),
  question = get("question");
function element(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function action(text, run, cls = "button") {
  const node = element("button", text, cls);
  node.addEventListener("click", run);
  options.append(node);
}
function display(heading, description, place, withItem = false) {
  question.replaceChildren();
  options.replaceChildren();
  if (place) {
    const scene = place.picture.cloneNode(true);
    if (!withItem) scene.lastElementChild.remove();
    question.append(scene);
  }
  question.append(element("h3", heading), element("p", description));
  question.focus({ preventScroll: true });
  get("experience").scrollIntoView({ block: "start" });
}
function quiz(i, score) {
  if (i === 0) window.kiokuEvent?.("quiz_start");
  if (i === stops.length) window.kiokuEvent?.("quiz_complete");
  if (i === stops.length) {
    display(
      "3問中" + score + "問正解",
      score === 3
        ? "今度は絵を見ずに、鳥居から石灯籠まで声に出してみましょう。"
        : "迷った場所の音や動きをもう一度思い浮かべてみましょう。",
    );
    action("もう一度試す", () => quiz(0, 0));
    const link = element("a", "神社を歩く →", "text-link");
    link.href = "trial/";
    options.append(link);
    return;
  }
  const stop = stops[i];
  display(
    "第" + (i + 1) + "問　" + stop.place + "にあったのは？",
    "頭の中で場面を思い出してから、選んでください。",
    stop,
  );
  const items = stops.map((s) => s.item);
  for (let n = items.length - 1; n > 0; n--) {
    const j = Math.floor(Math.random() * (n + 1));
    [items[n], items[j]] = [items[j], items[n]];
  }
  for (const item of items) {
    action(
      item,
      () => {
        const correct = item === stop.item;
        display(
          (correct ? "正解！　" : "答えは") + stop.item + "です。",
          stop.story,
          stop,
          true,
        );
        action(i === 2 ? "結果を見る" : "次の場所へ →", () =>
          quiz(i + 1, score + Number(correct)),
        );
      },
      "choice",
    );
  }
}
get("start").hidden = false;
get("start").onclick = () => {
  get("learn").hidden = true;
  get("quiz").hidden = false;
  quiz(0, 0);
};
get("again").onclick = () => {
  get("learn").hidden = false;
  get("quiz").hidden = true;
  get("start").focus({ preventScroll: true });
  get("experience").scrollIntoView({ block: "start" });
};

// 復習情報は各ゲームの既存の保存領域から読むだけ。コンビニの新旧版は同じ記録を利用する。
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function refresh() {
  const due = get("due"),
    now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  const valid = (date) =>
    typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date);
  due.replaceChildren();
  function notify(name, path, count, resume = false) {
    if (!count && !resume) return;
    const text = count ? "復習 " + count + "件" : "続きから";
    const a = element("a", name + "　" + text + " →");
    a.href = path;
    due.append(a);
  }
  function status(dates) {
    const n = dates.filter((date) => date <= today).length;
    const label = n
      ? "今日の復習 " + n + "件"
      : dates.length
        ? "記録 " + dates.length + "件・次の復習 " + dates.sort()[0]
        : "";
    return { label, n };
  }
  const records = read("palace_srs");
  const list = Array.isArray(records)
    ? records.filter((r) => valid(r?.next))
    : [];
  for (const [key, name] of [
    ["jinja", "神社（従来版）"],
    ["conbini", "EASY MART"],
    ["home", "写真や言葉の宮殿"],
  ]) {
    const { label, n } = status(
      list.filter((r) => (r.palace || "conbini") === key).map((r) => r.next),
    );
    document
      .querySelectorAll('[data-status="' + key + '"]')
      .forEach((el) => (el.textContent = label));
    notify(name, key + ".html", n);
  }
  const mountain = read("palace_mountain_v2");
  const { n, label } = status(
    Array.isArray(mountain?.reviews)
      ? mountain.reviews.map((r) => r?.dueDate).filter(valid)
      : [],
  );
  const resume =
    Number.isInteger(mountain?.session?.index) &&
    mountain.session.phase !== "result";
  get("mountain").textContent = label || (resume ? "続きから" : "");
  notify("山の上の神社", "trial/", n, resume);
  const flat = read("palace_residence_v1");
  const active = flat?.homes?.[flat.active];
  const count = Object.values(active?.slots || {}).filter(
    (s) => s?.word && Number.isFinite(s.due) && s.due <= now.getTime(),
  ).length;
  get("flat").textContent = count ? "今の住戸の復習 " + count + "件" : "";
  notify("マンション", "residence/", count);
  due.hidden = !due.childElementCount;
}
window.addEventListener("pageshow", refresh);
window.addEventListener("storage", refresh);
