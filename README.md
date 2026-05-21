# 🍧 Ice Cream Box Guessing Game

A real-time 2-player guessing game. One player secretly fills a box — the other tries to guess what's inside.

---

Link to the game: https://ice-cream-box-guessing-game.netlify.app/

---

## How to Play

1. **Host** enters their name and clicks **Create Room** → shares the 6-letter code with a friend.
2. **Guest** enters their name and the room code → clicks **Join**.
3. Each round:
   - Host secretly picks **Ice Cream 🍧** or **Fish & Prawn 🐟🦐** and clicks **Done**.
   - Guest guesses what's inside the box.
   - The box opens — scores update instantly.
4. Host clicks **Next Round** to continue. Most points wins!

---

## Run It Locally

No build step needed — it's pure HTML, CSS, and JavaScript.

```bash
# Clone the repo
git clone https://github.com/choongth/ice-cream-box-guessing-game.git
cd ice-cream-box-guessing-game

# Serve it (any static server works)
npx serve .
# or
python -m http.server 8080
```

> **Note:** The game uses Firebase Realtime Database for live sync.  
> The included config connects to the demo project. To use your own Firebase project, replace the `firebaseConfig` object in `firebase.js` with your own credentials from the [Firebase Console](https://console.firebase.google.com).

---

## Tech Stack

| Layer | Tool |
|-|-|
| Frontend  | Vanilla HTML · CSS · JavaScript   |
| Realtime  | Firebase Realtime Database (v10)  |
| Hosting   | Any static file server            |

---

## Project Structure

```
├── index.html    # All screens (lobby, waiting room, game)
├── style.css     # Pastel-themed responsive UI
├── game.js       # Game logic & UI state machine
└── firebase.js   # Firebase setup & room helpers
```
