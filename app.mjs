import { deck } from "./deck.mjs";
import { settings } from "./config.mjs";

const $ = id => document.getElementById(id);
const practice = deck.slides.findIndex(slide => slide.layout === "activity");
const stage = $("stage");
const board = $("board");
const input = $("response");
const mobile = matchMedia("(max-width: 900px)");
const memoryKey = "lecture-board:" + location.pathname + ":" + settings.board;
const clock = new Intl.DateTimeFormat("ko-KR", {hour: "numeric", minute: "2-digit"});
let index = 0;
let entries = [];
let total = 0;
let visible = !mobile.matches;
let returnFocus;
let refreshing;
let posting = false;
let request;

function node(tag, cls, text) {
  const element = document.createElement(tag);
  if (cls) element.className = cls;
  if (text != null) element.textContent = text;
  return element;
}

function go(position) {
  index = Math.max(0, Math.min(deck.slides.length - 1, position));
  history.replaceState(null, "", "#slide-" + index);
  const slide = deck.slides[index];
  const heading = node("h1", "slide-title");
  heading.id = "slide-title";
  for (const line of [slide.title].flat()) heading.append(node("span", "", line));
  const copy = node("div", "slide-copy");
  if (slide.layout === "cover") copy.append(node("p", "slide-kicker", deck.label));
  copy.append(heading, node("p", "slide-description", slide.description));

  stage.className = "stage layout-" + slide.layout;
  stage.replaceChildren(copy);

  if (slide.tags) {
    const tags = node("ol", "tag-stack");
    for (const [i, tag] of slide.tags.entries()) {
      const item = node("li", "tag");
      item.append(node("span", "tag-number", String(i + 1).padStart(2, "0")), node("strong", "", tag));
      tags.append(item);
    }
    stage.append(tags);
  }

  if (slide.examples || slide.steps) {
    const group = node(slide.examples ? "div" : "ol", slide.examples ? "comparison" : "steps");
    for (const example of slide.examples || slide.steps) {
      const item = node(slide.examples ? "div" : "li", slide.examples ? "example" : "step");
      item.append(node("h2", slide.examples ? "example-label" : "", example.label || example.title),
        node(slide.examples ? "blockquote" : "p", "", example.text));
      group.append(item);
    }
    stage.append(group);
  }

  if (index === practice) {
    const panel = node("div", "activity-prompt");
    const action = node("button", "reply", "답변 보내기 ↗");
    action.type = "button";
    action.addEventListener("click", () => {
      returnFocus = action;
      setBoard(true);
      input.focus();
    });
    panel.append(node("p", "", slide.question), action);
    const summary = node("div", "activity-responses");
    const caption = node("div", "response-heading");
    const count = node("strong", "", "0개");
    count.id = "slide-count";
    caption.append(node("span", "", "공유된 답변"), count);
    const examples = node("ul", "live-samples");
    examples.id = "slide-responses";
    summary.append(caption, examples);
    stage.append(panel, summary);
    showOnSlide();
  }

  $("position").textContent = String(index + 1).padStart(2, "0") + " / " + String(deck.slides.length).padStart(2, "0");
  $("previous").disabled = index === 0;
  $("next").disabled = index === deck.slides.length - 1;
  $("jump").disabled = index === practice;
}

function atHash() {
  const result = /^#slide-(\d+)$/.exec(location.hash);
  go(result ? Number(result[1]) : 0);
}

function setBoard(open) {
  visible = open;
  board.hidden = !open;
  $("layout").classList.toggle("chat-closed", !open);
  $("open-board").hidden = open;
  $("open-board").setAttribute("aria-expanded", String(open));
  $("backdrop").hidden = !open || !mobile.matches;
  document.querySelector(".lesson-board").inert = open && mobile.matches;
  document.querySelector(".topbar").inert = open && mobile.matches;
}

function dismissBoard() {
  setBoard(false);
  (returnFocus?.isConnected ? returnFocus : $("open-board")).focus();
  returnFocus = null;
}

function showOnSlide() {
  const count = $("slide-count");
  if (!count) return;
  count.textContent = total + "개";
  const examples = entries.slice(0, 2).map(entry => node("li", "", entry.text));
  $("slide-responses").replaceChildren(...examples);
}

function showResponses(data) {
  const changed = total !== data.total || entries.length !== data.entries.length ||
    entries.some((entry, i) => entry.id !== data.entries[i]?.id || entry.text !== data.entries[i]?.text || entry.alias !== data.entries[i]?.alias);
  if (!changed) return;
  total = data.total;
  entries = data.entries;
  $("response-count").textContent = total + "개";
  $("empty").hidden = entries.length > 0;

  const list = $("responses");
  const scrollTop = list.scrollTop;
  const rows = entries.map(entry => {
    const item = node("li", "message");
    const meta = node("div", "message-meta");
    const time = new Date(entry.time);
    meta.append(node("strong", "", entry.alias || "참가자"));
    if (!Number.isNaN(time.valueOf())) meta.append(node("time", "", clock.format(time)));
    item.append(meta, node("p", "", entry.text));
    return item;
  });
  list.replaceChildren(...rows);
  list.scrollTop = scrollTop;
  showOnSlide();
}

function status(text, live = false) {
  $("status").textContent = text;
  $("status").dataset.tone = live ? "live" : "pending";
}

function readDraftBoard() {
  return JSON.parse(localStorage.getItem(memoryKey) || "[]");
}

async function api(payload) {
  const url = new URL(settings.endpoint);
  const options = { signal: AbortSignal.timeout(12000), redirect: "follow" };
  if (payload) {
    options.method = "POST";
    options.headers = {"Content-Type": "text/plain;charset=UTF-8"};
    options.body = JSON.stringify({ board: settings.board, ...payload });
  } else {
    url.searchParams.set("action", "list");
    url.searchParams.set("board", settings.board);
    url.searchParams.set("_", String(Date.now()));
    options.cache = "no-store";
  }
  const response = await fetch(url, options);
  if (!response.ok) throw new Error("서버에 연결할 수 없습니다.");
  const data = await response.json();
  if (!data.ok) throw new Error(data.error || "응답을 처리할 수 없습니다.");
  return data;
}

function refresh() {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      if (settings.endpoint) {
        showResponses(await api());
        status("실시간 응답 · 5초마다 갱신", true);
      } else {
        const local = readDraftBoard();
        showResponses({total: local.length, entries: local.slice(0, 25)});
        status("체험 모드 · 이 브라우저에 저장");
      }
    } catch {
      status("연결 확인 중 · 다시 시도합니다");
    }
  })().finally(() => { refreshing = null; });
  return refreshing;
}

function feedback(text, isError = false) {
  $("feedback").textContent = text;
  $("feedback").toggleAttribute("data-error", isError);
}

$("form").addEventListener("submit", async event => {
  event.preventDefault();
  if (posting) return;
  const original = input.value;
  const text = original.trim();
  const alias = $("alias").value.trim();
  if (!text) return;
  if (!request || request.text !== text || request.alias !== alias) request = {id: crypto.randomUUID(), text, alias};

  posting = true;
  $("send").disabled = true;
  feedback("저장 중…");
  try {
    if (settings.endpoint) {
      await api(request);
    } else {
      const local = readDraftBoard();
      if (!local.some(entry => entry.id === request.id)) {
        local.unshift({...request, time: new Date().toISOString()});
        localStorage.setItem(memoryKey, JSON.stringify(local.slice(0, 100)));
      }
    }
    request = null;
    if (input.value === original) input.value = "";
    feedback(settings.endpoint ? "응답이 저장됐어요." : "이 브라우저에 저장했어요.");
    if (refreshing) await refreshing;
    await refresh();
  } catch (error) {
    feedback(error.message || "보내지 못했습니다. 다시 시도해 주세요.", true);
  } finally {
    posting = false;
    $("send").disabled = false;
  }
});

$("previous").onclick = () => go(index - 1);
$("next").onclick = () => go(index + 1);
$("jump").onclick = () => go(practice);
$("open-board").onclick = () => { setBoard(true); $("close-board").focus(); };
$("close-board").onclick = dismissBoard;
$("backdrop").onclick = dismissBoard;
mobile.addEventListener("change", () => setBoard(!mobile.matches));
window.addEventListener("hashchange", atHash);
window.addEventListener("storage", event => { if (!settings.endpoint && event.key === memoryKey) void refresh(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) void refresh(); });
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && mobile.matches && visible) dismissBoard();
  if (event.isComposing || event.target.closest?.("input,textarea,button") || (visible && mobile.matches)) return;
  if (event.key === "ArrowLeft") go(index - 1);
  if (event.key === "ArrowRight") go(index + 1);
});

$("board-question").textContent = deck.slides[practice].question;
atHash();
setBoard(visible);
void refresh();
if (settings.endpoint) setInterval(() => { if (!document.hidden) void refresh(); }, settings.interval);
