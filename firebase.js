// Firebase v9 modular SDK (loaded via CDN in game.js)
// This file exports helpers that game.js uses.

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  get,
  update,
  onValue,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

// ── REPLACE with your own Firebase project config ─────────────────────────
// Go to: https://console.firebase.google.com → your project → Project Settings
// → "Your apps" → add a Web app → copy the firebaseConfig object here.
const firebaseConfig = {
  apiKey:            "AIzaSyBU6sU7-UjdJJFgUdoOqRAQrtdScv4yuS4",
  authDomain:        "ice-cream-box-guessing-game.firebaseapp.com",
  databaseURL:       "https://ice-cream-box-guessing-game-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId:         "ice-cream-box-guessing-game",
  storageBucket:     "ice-cream-box-guessing-game.firebasestorage.app",
  messagingSenderId: "81928052685",
  appId:             "1:81928052685:web:1d47ed4d14027a9633ae84",
};
// ──────────────────────────────────────────────────────────────────────────

const app = initializeApp(firebaseConfig);
const db  = getDatabase(app);

// Generate a random 6-char uppercase room code
function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Create a new room; returns the room code
async function createRoom(hostName) {
  const code = generateCode();
  await set(ref(db, `rooms/${code}`), {
    host:      { name: hostName, score: 0 },
    guest:     null,
    state:     "waiting",   // waiting | guessing | revealing | roundEnd
    round:     1,
    boxResult: null,        // "icecream" | "fish"
    guess:     null,        // "icecream" | "fish"
    createdAt: serverTimestamp(),
  });
  return code;
}

// Join an existing room as guest; throws if room not found or full
async function joinRoom(code, guestName) {
  const roomRef = ref(db, `rooms/${code}`);
  const snap = await get(roomRef);
  if (!snap.exists()) throw new Error("Room not found.");
  const room = snap.val();
  if (room.guest) throw new Error("Room is already full.");
  await update(roomRef, {
    guest: { name: guestName, score: 0 },
    state: "ready",
  });
  return snap.val();
}

// Host secretly picks what goes inside the box, transitions to guessing
async function hostSetBox(code, choice) {
  await update(ref(db, `rooms/${code}`), {
    boxResult: choice,
    guess:     null,
    state:     "guessing",
  });
}

// Guest submits a guess and scores are settled atomically
async function submitGuess(code, choice, boxResult, hostScore, guestScore) {
  const guestCorrect = choice === boxResult;
  await update(ref(db, `rooms/${code}`), {
    guess:         choice,
    state:         "revealing",
    "host/score":  hostScore  + (guestCorrect ? 0 : 1),
    "guest/score": guestScore + (guestCorrect ? 1 : 0),
  });
}

// Advance to next round (host triggers)
async function nextRound(code, hostScore, guestScore, currentRound) {
  await update(ref(db, `rooms/${code}`), {
    state:     "ready",
    boxResult: null,
    guess:     null,
    round:     currentRound + 1,
    "host/score":  hostScore,
    "guest/score": guestScore,
  });
}

// Listen to room changes; calls callback(roomData) on every change
function listenRoom(code, callback) {
  const roomRef = ref(db, `rooms/${code}`);
  return onValue(roomRef, (snap) => {
    if (snap.exists()) callback(snap.val());
  });
}

export {
  createRoom,
  joinRoom,
  hostSetBox,
  submitGuess,
  nextRound,
  listenRoom,
};
