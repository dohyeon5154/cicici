// ===== DOM =====
const chat = document.getElementById("chat");
const form = document.getElementById("form");
const input = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const suggestions = document.getElementById("suggestions");

// 서버에 함께 보낼 이전 대화 (role: "user" | "assistant")
const history = [];
let busy = false;

// ===== 말풍선 추가 =====
// textContent만 사용하므로 AI 답변에 HTML이 섞여 있어도 실행되지 않습니다.
function addMessage(role, text, extraClass = "") {
  const msg = document.createElement("div");
  msg.className = `msg ${role === "user" ? "user" : "bot"} ${extraClass}`.trim();

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;

  msg.appendChild(bubble);
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
  return msg;
}

function addTyping() {
  const msg = document.createElement("div");
  msg.className = "msg bot";
  msg.innerHTML =
    '<div class="bubble typing" aria-label="답변 작성 중"><span></span><span></span><span></span></div>';
  chat.appendChild(msg);
  chat.scrollTop = chat.scrollHeight;
  return msg;
}

function setBusy(value) {
  busy = value;
  sendBtn.disabled = value;
  input.disabled = value;
  if (!value) input.focus();
}

// ===== 질문 보내기 =====
async function send(question) {
  question = question.trim();
  if (!question || busy) return;

  suggestions?.remove();
  addMessage("user", question);
  input.value = "";
  autoResize();
  setBusy(true);
  const typing = addTyping();

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, history }),
    });
    const data = await res.json().catch(() => ({}));
    typing.remove();

    if (!res.ok) {
      addMessage("bot", data.error || "오류가 발생했어요. 잠시 후 다시 시도해 주세요.", "error");
      return;
    }

    addMessage("bot", data.answer);
    history.push({ role: "user", text: question }, { role: "assistant", text: data.answer });
  } catch {
    typing.remove();
    addMessage("bot", "서버에 연결할 수 없어요. 인터넷 연결을 확인해 주세요.", "error");
  } finally {
    setBusy(false);
  }
}

// ===== 입력창 =====
function autoResize() {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 140) + "px";
}

input.addEventListener("input", autoResize);

input.addEventListener("keydown", (e) => {
  // 한글 조합 중 Enter는 무시 (마지막 글자가 두 번 전송되는 문제 방지)
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    send(input.value);
  }
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  send(input.value);
});

suggestions?.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (chip) send(chip.textContent);
});

input.focus();
