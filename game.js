import {
  createRoom,
  joinRoom,
  hostSetBox,
  submitGuess,
  nextRound,
  listenRoom,
} from "./firebase.js";

// ── State ──────────────────────────────────────────────────
let myRole   = "";   // "host" | "guest"
let roomCode = "";
let hostPick = "";   // host's current selection before Done
let lastRoom = null;

// ── DOM refs ───────────────────────────────────────────────
const screens = {
  lobby:   document.getElementById("screen-lobby"),
  waiting: document.getElementById("screen-waiting"),
  game:    document.getElementById("screen-game"),
};

const $ = (id) => document.getElementById(id);

// ── Screen helper ──────────────────────────────────────────
function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}

// ── Lobby ──────────────────────────────────────────────────
$("btn-create").addEventListener("click", async () => {
  const name = $("input-name").value.trim();
  if (!name) { alert("Enter your name first!"); return; }

  myRole = "host";
  $("btn-create").disabled = true;

  try {
    roomCode = await createRoom(name);
    $("display-room-code").textContent = roomCode;
    showScreen("waiting");
    listenRoom(roomCode, handleRoomUpdate);
  } catch (e) {
    alert("Error creating room: " + e.message);
  } finally {
    $("btn-create").disabled = false;
  }
});

$("btn-join").addEventListener("click", async () => {
  const name = $("input-name").value.trim();
  const code = $("input-room-code").value.trim().toUpperCase();
  if (!name) { alert("Enter your name first!"); return; }
  if (!code)  { alert("Enter a room code!"); return; }

  myRole = "guest";
  roomCode = code;
  $("btn-join").disabled = true;

  try {
    await joinRoom(code, name);
    showScreen("game");
    listenRoom(roomCode, handleRoomUpdate);
  } catch (e) {
    alert(e.message);
  } finally {
    $("btn-join").disabled = false;
  }
});

$("btn-copy-code").addEventListener("click", () => {
  navigator.clipboard.writeText(roomCode).then(() => {
    $("btn-copy-code").textContent = "Copied!";
    setTimeout(() => ($("btn-copy-code").textContent = "Copy"), 1800);
  });
});

// ── Host: pick cards ───────────────────────────────────────
document.querySelectorAll(".host-card").forEach((card) => {
  card.addEventListener("click", () => {
    document.querySelectorAll(".host-card").forEach((c) => c.classList.remove("selected"));
    card.classList.add("selected");
    hostPick = card.dataset.pick;
    $("btn-done").disabled = false;
  });
});

$("btn-done").addEventListener("click", async () => {
  if (!hostPick) return;
  $("btn-done").disabled = true;
  document.querySelectorAll(".host-card").forEach((c) => (c.disabled = true));
  await hostSetBox(roomCode, hostPick);
});

// ── Guest: guess cards ─────────────────────────────────────
document.querySelectorAll(".card:not(.host-card)").forEach((card) => {
  card.addEventListener("click", async () => {
    if (card.disabled) return;
    document.querySelectorAll(".card:not(.host-card)").forEach((c) => (c.disabled = true));
    card.classList.add("selected");
    await submitGuess(
      roomCode,
      card.dataset.choice,
      lastRoom.boxResult,
      lastRoom.host?.score ?? 0,
      lastRoom.guest?.score ?? 0,
    );
  });
});

// ── Next round (host only) ─────────────────────────────────
$("btn-next-round").addEventListener("click", async () => {
  if (myRole !== "host") return;
  $("btn-next-round").disabled = true;
  await nextRound(roomCode, lastRoom.host.score, lastRoom.guest.score, lastRoom.round ?? 1);
});

// ── Room update handler ────────────────────────────────────
function handleRoomUpdate(room) {
  lastRoom = room;

  if (room.state === "ready" && myRole === "host" && screens.waiting.classList.contains("active")) {
    showScreen("game");
  }

  renderScoreboard(room);
  renderGameState(room);
}

function renderScoreboard(room) {
  $("name-p1").textContent = room.host?.name  ?? "Host";
  $("name-p2").textContent = room.guest?.name ?? "Guest";
  $("pts-p1").textContent  = room.host?.score  ?? 0;
  $("pts-p2").textContent  = room.guest?.score ?? 0;
}

function renderGameState(room) {
  hide("host-pick-area");
  hide("label-host-waiting");
  hide("guess-area");
  hide("label-guest-waiting");
  hide("result-overlay");
  resetBox();
  resetCards();
  resetHostCards();

  const { state, boxResult, guess } = room;

  if (state === "waiting") return;

  // ── ready: host picks what goes in the box ──────────────
  if (state === "ready") {
    hostPick = "";
    if (myRole === "host") {
      show("host-pick-area");
      $("btn-done").disabled = true;
    } else {
      show("label-host-waiting");
    }
    return;
  }

  // ── guessing: guest picks their answer ──────────────────
  if (state === "guessing") {
    if (myRole === "guest") {
      show("guess-area");
      enableGuestCards();
    } else {
      show("label-guest-waiting");
    }
    return;
  }

  // ── revealing: show result to both ──────────────────────
  if (state === "revealing") {
    openBoxAnimation();
    showRevealEmoji(boxResult);

    document.querySelectorAll(".card:not(.host-card)").forEach((c) => {
      c.disabled = true;
      if (c.dataset.choice === boxResult) c.classList.add("correct");
      if (c.dataset.choice === guess && guess !== boxResult) c.classList.add("wrong");
    });
    if (myRole === "guest") show("guess-area");

    setTimeout(() => showResult(room), 900);
  }
}

// ── Box helpers ────────────────────────────────────────────
function openBoxAnimation() {
  document.getElementById("box").classList.add("open");
}

function resetBox() {
  document.getElementById("box").classList.remove("open");
  $("box-reveal").classList.add("hidden");
  $("reveal-emoji").textContent = "";
}

function showRevealEmoji(result) {
  $("reveal-emoji").textContent = result === "icecream" ? "🍧" : "🐟🦐";
  $("box-reveal").classList.remove("hidden");
}

// ── Card helpers ───────────────────────────────────────────
function resetCards() {
  document.querySelectorAll(".card:not(.host-card)").forEach((c) => {
    c.disabled = false;
    c.classList.remove("selected", "correct", "wrong");
  });
}

function resetHostCards() {
  document.querySelectorAll(".host-card").forEach((c) => {
    c.disabled = false;
    c.classList.remove("selected");
  });
}

function enableGuestCards() {
  document.querySelectorAll(".card:not(.host-card)").forEach((c) => (c.disabled = false));
}

// ── Result overlay ─────────────────────────────────────────
function showResult(room) {
  const { boxResult, guess } = room;
  const guestCorrect = guess === boxResult;

  const overlay = $("result-overlay");
  const card    = overlay.querySelector(".result-card");
  card.classList.remove("win", "lose", "draw");

  let emoji, message, detail;

  if (myRole === "guest") {
    if (guestCorrect) {
      emoji   = "🎉";
      message = "You guessed right!";
      detail  = `It was ${boxResult === "icecream" ? "Ice Cream 🍧" : "Fish & Prawn 🐟🦐"}!`;
      card.classList.add("win");
    } else {
      emoji   = "😱";
      message = "Wrong guess!";
      detail  = `It was ${boxResult === "icecream" ? "Ice Cream 🍧" : "Fish & Prawn 🐟🦐"}!`;
      card.classList.add("lose");
    }
  } else {
    if (guestCorrect) {
      emoji   = "😅";
      message = "Friend guessed right!";
      detail  = "Better luck next round!";
      card.classList.add("lose");
    } else {
      emoji   = "🎉";
      message = "Friend guessed wrong!";
      detail  = "You win this round!";
      card.classList.add("win");
    }
  }

  $("result-emoji").textContent   = emoji;
  $("result-message").textContent = message;
  $("result-detail").textContent  = detail;

  if (myRole === "host") {
    show("btn-next-round");
    $("btn-next-round").disabled = false;
  } else {
    hide("btn-next-round");
  }

  show("result-overlay");
}

// ── Utility ────────────────────────────────────────────────
function show(id) { $(id).classList.remove("hidden"); }
function hide(id) { $(id).classList.add("hidden"); }
