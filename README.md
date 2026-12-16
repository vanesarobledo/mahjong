# 🀄 Mahjong

<!-- One-line tagline -->

A sandbox Riichi Mahjong app where cheating is allowed.

![Vue](https://img.shields.io/badge/Vue-3-4FC08D?logo=vuedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)

---

## Table of contents

- [📖 About](#-about)
- [✨ Features](#-features)
- [🧰 Tech stack](#-tech-stack)
- [🚀 Getting started](#-getting-started)
- [🧪 Running tests](#-running-tests)
- [📄 Project docs](#-project-docs)
- [🙏 Credits](#-credits)

---

## 📖 About

This is a Riichi Mahjong sandbox app that doesn't enforce any rules. Every tile is freely moveable, and cheating is allowed - if you can get away with it!

Right now, the app is a little more than a sandbox to simulate playing Mahjong and build the walls, but eventually there will be a multiplayer mode.

🔗 Live app: https://cheatatmahjong.netlify.app/

## ✨ Features

**Current Status**: Tiles can be dragged around the screen, flipped, and rotated. Multiple tiles can be selected and then dragged by holding shift and clicking on the tile or by drawing a box around them. A "build wall" button builds the wall, simulates a random 2d6 throw, and slides the dead wall. A "deal hands" button can deal hands after the wall is built, and a "sort hands" button sorts the first 14 tiles in the hand zone from the owner's left. Tile positions are saved in local storage.

### 🚧 Near-term

- [x] Multi-select and group drag
- [x] Build the wall and dead wall automatically
- [x] Hand zones, with optional auto-deal
- [x] Save tile positions in local storage
- [x] Auto-sorting hands
- [ ] Sound effects
- [ ] Settings for motion, sound, and tile-size
- [ ] Group rotate and group flip
- [ ] Reference panel of lookup tables for play
- [ ] Swap mode
- [ ] Seat and round indicators
- [ ] Riichi tracking: per-seat flag and riichi stick count
- [ ] Configurable tile sizes
- [ ] Tablet support

### ⏱️ Stretch / future

- [ ] Scoring via a "win" button
- [ ] Toggleable rule enforcement
- [ ] Dice roll
- [ ] Tutorial
- [ ] Phone support

## 🧰 Tech stack

| Layer    | Tools                                                                                   |
| -------- | --------------------------------------------------------------------------------------- |
| Frontend | [Vue 3](https://vuejs.org) + TypeScript, [VueUse](https://vueuse.org)                   |
| Build    | [Vite](https://vite.dev), vue-tsc                                                       |
| Quality  | Prettier, [Vitest](https://vitest.dev)                                                  |
| Tile art | [FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles) |

## 🚀 Getting started

### 📦 Prerequisites

- Node.js 22.18+ or 24.12+
- npm

### 🔧 Setup

```bash
git clone git@github.com:vanesarobledo/mahjong-test.git
cd mahjong-test

npm install
npm run dev
```

## 🧪 Running tests

Run the unit tests with `npm test` (watch mode) or `npm test -- --run` (single run).

## 📄 Project docs

Specs and design decisions live in [`docs/`](docs):

- [Project summary](docs/mahjong-project-summary.md)
- [Build the wall spec](docs/build-the-wall-spec.md)
- [Multi-select drag plan](docs/multi-select-drag-plan.md)
- [Deal hands spec](docs/deal-hands-spec.md)
- [Save tile positions spec](docs/save-tile-positions-spec.md)

## 🙏 Credits

Riichi Mahjong tile vectors from [riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles).

---

_Built by [Vanesa Robledo](https://github.com/vanesarobledo)._
