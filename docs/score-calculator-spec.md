# Score Calculator — Spec

A standalone page that scores a winning Riichi hand. You enter the tiles, how the hand was won, and the table state. It returns the yaku, han, itemised fu, and who pays what.

It's a **convenience helper**. It scores the hand it's given, and never checks whether the win was legal (furiten, for example). It's independent of the table app and any game in progress there.

The real goal is **learning Riichi scoring through code**. The project owner writes the implementation test-first, and AI writes the tests and the UI. This spec describes each stage in words. Types and signatures are designed by the owner at the start of each phase (decision 7).

> **Status: approved.** Every numbered decision has been confirmed by the project owner. Items under "Open items" still need work.

---

## Scope

**In scope**

- Scoring one winning hand under a single hardcoded ruleset.
- All standard yaku and yakuman (see [Yaku](#yaku)).
- Itemised fu, limit hands, dealer and non-dealer payments, honba and riichi sticks.
- A bare-minimum page using the existing tile images.

**Out of scope**

- Furiten, or any other check that the win was legal.
- Reading tiles from the table app. The roadmap's "win" button stays a separate feature that could reuse this code.
- Configurable rules.
- Nagashi mangan (it depends on discards), renhou, and liability payments (pao).
- Drag and drop.
- Showing the readings that lost, and why. This would be a good later addition.

---

## Ruleset

Tenhou 4-player rules, chosen because they're documented. Where they differ from the owner's usual table rules, Tenhou wins.

| Rule                                         | Here                                                                    |
| -------------------------------------------- | ----------------------------------------------------------------------- |
| Open tanyao                                  | Allowed. Tenhou lists it as a table option, so "on" is our choice       |
| Double yakuman                               | None. The 13-wait kokushi, suuankou tanki and similar are single        |
| Several yakuman in one hand                  | They stack                                                              |
| Counted (kazoe) yakuman                      | Yes, at 13+ han                                                         |
| 4 han 30 fu rounded up to mangan (kiriage)   | No. It's only in Tenhou's parlor rules                                  |
| Pair that is both seat and round wind        | 4 fu                                                                    |
| Pinfu tsumo                                  | 20 fu                                                                   |
| Seven pairs                                  | 25 fu, 2 han, no tsumo fu                                               |
| Rinshan tsumo                                | Gets the 2 tsumo fu                                                     |
| Rinshan and haitei together                  | Don't combine                                                           |
| Ryuuiisou (all green) without hatsu          | Allowed                                                                 |
| Renhou                                       | Not counted                                                             |
| Open, pinfu-shaped ron                       | 30 fu (see [Open items](#open-items))                                   |

Source: [Tenhou manual](https://tenhou.net/man/) (Japanese), except where noted.

**Dora are not yaku.** A hand with dora and no yaku can't win. Dora don't add to yakuman.

---

## Inputs

| Input            | Notes                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------- |
| Concealed tiles  | Excludes the winning tile and any melds                                                       |
| Melds            | Pon, chi, open kan, closed kan. A closed kan keeps the hand closed                            |
| Winning tile     | Entered separately, because it decides the wait, and so pinfu and some fu                     |
| Win type         | Tsumo or ron                                                                                  |
| Seat wind        | East is the dealer                                                                            |
| Round wind       |                                                                                               |
| Dora             | One number covering dora, ura dora and red fives, so there are no red five tiles in the input |
| Honba            | The repeat counter                                                                            |
| Riichi sticks    | Every stick on the table, including the winner's own                                          |
| Riichi           | Riichi or double riichi, never both                                                           |
| Ippatsu          |                                                                                               |
| Last tile        | Haitei on tsumo, houtei on ron                                                                |
| Dead wall draw   | Rinshan                                                                                       |
| Robbing a kan    | Chankan                                                                                       |
| First-draw win   | Tenhou for the dealer, chiihou for everyone else                                              |

---

## Results

One of four kinds:

1. **Ordinary win:** yaku with their han, dora, total han, itemised fu, the limit reached if any (mangan and up), and payments. A counted yakuman is this kind.
2. **Yakuman win:** the list of yakuman, a multiplier, and payments. It has no han or fu.
3. **No yaku:** the hand is complete but can't win.
4. **Not a winning hand:** the tiles don't form a complete hand.

### Payments

- What each opponent pays: the discarder on a ron, or each non-dealer and the dealer on a tsumo. **Honba is folded into these amounts**, since that's what each player hands over.
- **Riichi sticks on their own line.** No opponent pays them at the moment of the win.
- **One total** for the winner.

Each honba adds 300 on a ron, or 100 from each opponent on a tsumo. Each riichi stick is worth 1,000.

Source: [WRC Rules 2022](https://static1.squarespace.com/static/634a7884c297a25f06589b79/t/636136c78306ca6579c03fd0/1667315409318/WRC_Rules_2022_20220708_site.pdf), section 11.2 (pp. 37–38), for the base points formula, limits, rounding, honba and riichi sticks. The Tenhou manual doesn't cover these. WRC differs from this ruleset in two places, where the [Ruleset](#ruleset) table wins: it uses kiriage mangan, and it has no counted yakuman.

Example: a non-dealer wins with 3 han 30 fu, 2 honba and 1 riichi stick.

|                    | Ron                      | Tsumo                                               |
| ------------------ | ------------------------ | --------------------------------------------------- |
| Opponents pay      | 4,500 from the discarder | 1,200 from each non-dealer, 2,200 from the dealer   |
| Riichi sticks      | 1,000                    | 1,000                                               |
| **Winner's total** | **5,500**                | **5,600**                                           |

---

## Design decisions

1. **One hardcoded ruleset.**
   - _Alternative:_ configurable rules. That multiplies the test cases while the base rules are still being learned.
2. **Fu is itemised.** Fu is the hardest part to learn, and an itemised result shows which rule a failing test missed.
   - _Alternative:_ a total only, which is simpler to build but says little when it's wrong.
3. **Unscorable hands are returned as values, not thrown.** Incomplete hands and hands with no yaku are normal things to enter.
4. **The UI prevents contradictory input, and the scoring code assumes consistent input.**
   - _Alternative:_ check in the scoring code too. That's safer, but the extra tests teach little about scoring.
5. **Five tested stages:** points, readings, fu, yaku, and `scoreHand`. A **reading** is one way to split the hand into groups and a pair, _including which group the winning tile completed_, and so the wait. Fu and yaku each receive one complete reading. `scoreHand` picks the reading worth the most.
   - _Alternative:_ make the wait its own stage. That gives fewer readings per hand, but fu and yaku would both have to combine two results.
   - _Alternative:_ test only `scoreHand`. That leaves full design freedom, but the first test needs nearly everything working.
6. **A tile is an object with a suit and a rank**, such as `{ suit: "man", rank: 1 }`. A separate function maps a tile to its image path.
   - _Alternative:_ a name string matching the assets (`"Man1"`), which needs parsing for every "next in sequence" check.
   - _Alternative:_ a number from 0 to 33, which makes counting fastest but hides the rules.
7. **The owner designs the types and signatures, phase by phase.** AI critiques them, then writes tests against them.
   - _Alternative:_ put every signature in this spec, like earlier specs. The types are most of the design, so that would give away the most useful part.
8. **Yakuman are a separate kind of result**, not 13 or 26 han. They ignore ordinary yaku, fu and dora, and TypeScript can then prevent reading fu from a hand that has none.
9. **The page is a second Vite entry point**, `calculator.html`, with its own Vue app. See [Vite: Multi-Page App](https://vite.dev/guide/build.html#multi-page-app).
   - _Alternative:_ `vue-router`. That adds a dependency for two pages that share no state. It would make more sense with several more pages.
10. **The scoring code lives in `src/scoring/`** and imports nothing from the table app.
11. **Yaku use romanised Japanese names in code. The page shows the English name beside each one**, so the owner learns both.
12. **Build a thin pipeline first, then widen it.** Everyday hands score by the end of phase 5.
    - _Alternative:_ finish each stage before the next. That avoids rework, but nothing works end to end until late.

---

## Yaku

Han are shown as closed / open. A dash means the hand must be closed.

### Phase 4: first yaku

| Yaku         | English                       | Han   |
| ------------ | ----------------------------- | ----- |
| Riichi       | Ready hand                    | 1 / – |
| Double riichi | Riichi on the first turn     | 2 / – |
| Ippatsu      | Win within a turn of riichi   | 1 / – |
| Menzen tsumo | Fully concealed self-draw     | 1 / – |
| Pinfu        | No-points hand                | 1 / – |
| Tanyao       | All simples                   | 1 / 1 |
| Yakuhai      | Value tiles (one per triplet) | 1 / 1 |
| Haitei       | Last tile draw                | 1 / 1 |
| Houtei       | Last tile discard             | 1 / 1 |
| Rinshan      | Dead wall draw                | 1 / 1 |
| Chankan      | Robbing a kan                 | 1 / 1 |

A triplet of a wind that is both seat and round wind counts as yakuhai twice.

### Phase 6: remaining ordinary yaku

| Yaku            | English                        | Han   |
| --------------- | ------------------------------ | ----- |
| Iipeikou        | One set of identical sequences | 1 / – |
| Ryanpeikou      | Two sets of identical sequences | 3 / – |
| Sanshoku doujun | Mixed triple sequence          | 2 / 1 |
| Ittsuu          | Pure straight                  | 2 / 1 |
| Toitoi          | All triplets                   | 2 / 2 |
| Sanankou        | Three concealed triplets       | 2 / 2 |
| Sanshoku doukou | Triple triplets                | 2 / 2 |
| Sankantsu       | Three kans                     | 2 / 2 |
| Shousangen      | Little three dragons           | 2 / 2 |
| Chanta          | Half outside hand              | 2 / 1 |
| Junchan         | Fully outside hand             | 3 / 2 |
| Honroutou       | All terminals and honours      | 2 / 2 |
| Honitsu         | Half flush                     | 3 / 2 |
| Chinitsu        | Full flush                     | 6 / 5 |

### Phase 7: special shapes

| Yaku            | English          | Value   |
| --------------- | ---------------- | ------- |
| Chiitoitsu      | Seven pairs      | 2 / –   |
| Kokushi musou   | Thirteen orphans | Yakuman |

### Phase 8: yakuman

| Yaku          | English                    |
| ------------- | -------------------------- |
| Suuankou      | Four concealed triplets    |
| Daisangen     | Big three dragons          |
| Shousuushii   | Little four winds          |
| Daisuushii    | Big four winds             |
| Tsuuiisou     | All honours                |
| Chinroutou    | All terminals              |
| Ryuuiisou     | All green                  |
| Chuuren poutou | Nine gates                |
| Suukantsu     | Four kans                  |
| Tenhou        | Blessing of heaven         |
| Chiihou       | Blessing of earth          |

Han values were checked against the Python [`mahjong`](https://github.com/MahjongRepository/mahjong) library, version 2.3.0.

---

## How each phase runs

1. **Primer.** AI writes a short explanation of the rules, with sources and one worked hand.
2. **Paper hands.** The owner scores two or three hands on paper before seeing the expected values, then compares.
3. **Types.** The owner drafts the types and signatures the phase needs. AI critiques them.
4. **Tests.** AI writes them and hands them over ordered simple to tricky, with all but the first skipped.
5. **Implementation.** The owner writes it, unskipping tests one at a time.

### Phases

1. **Points:** han + fu + dealer + win type + honba + sticks → payments.
2. **Readings:** standard hands (4 groups and a pair), including melds and waits.
   - Paper hand: `22334455m` plus two other complete groups, won on `5m`. How many readings are there?
3. **Fu:** one reading → itemised fu.
4. **First yaku:** the situational yaku, plus tanyao, yakuhai and pinfu.
5. **`scoreHand`:** choose the best reading, and return the "no yaku" and "not a winning hand" results.
6. **Remaining ordinary yaku:** sequence-based, then triplet-based, then outside hands and flushes.
7. **Seven pairs and kokushi:** hands that aren't 4 groups and a pair. This phase revisits readings and fu on purpose, to test how well the design takes change.
8. **Yakuman:** the rest, plus stacking.

Until phase 8 is done, some hands will score too low, or not at all.

---

## Tests

- Tests live in `src/scoring/__tests__/`, which the existing Vitest config already picks up.
- A test helper written by AI turns shorthand into tiles: `123m456p789s11z`. `m`, `p` and `s` are the suits. `1z`–`7z` are Ton, Nan, Shaa, Pei, Haku, Hatsu, Chun.
- Each group of tests cites its rule source.
- Expected values are checked against the Python `mahjong` library, run outside this repo, with open tanyao on and double yakuman off.
- **If a test looks wrong, challenge it before coding to it.** The library and the AI could share a mistake. Citations and paper hands are the backstop.

### Known good values

Non-dealer, no honba or sticks:

| Han / fu    | Win   | Payment                                                 | Example                        |
| ----------- | ----- | ------------------------------------------------------- | ------------------------------ |
| 2 han 30 fu | Ron   | 2,000                                                   | Riichi + pinfu                 |
| 2 han 40 fu | Ron   | 2,600                                                   | Riichi + tanyao                |
| 3 han 20 fu | Tsumo | 700 per non-dealer + 1,300 from the dealer = 2,700      | Riichi + pinfu + menzen tsumo  |
| 3 han 30 fu | Tsumo | 1,000 per non-dealer + 2,000 from the dealer = 4,000    | Riichi + tanyao + menzen tsumo |

Source: riichi.wiki, on pinfu (excerpt supplied by the owner). The excerpt doesn't say these are non-dealer values. That was confirmed with the library.

---

## UI

AI builds the page whenever the owner asks. It's wired to whatever stages exist, and stubbed where nothing does yet.

- A palette of the 34 tile types. Clicking one adds it to the selected destination: hand, pon, chi, open kan, closed kan, or winning tile.
- Controls for every other input.
- Shows only the best reading.
- Prevents a fifth copy of any tile, counting the hand, melds and winning tile together.

Combinations it prevents:

| Input                | Only available when                                                              |
| -------------------- | -------------------------------------------------------------------------------- |
| Riichi, double riichi | No open melds. Closed kans are fine                                             |
| Ippatsu              | Riichi or double riichi is on, and dead wall draw is off (a kan ends ippatsu)    |
| Dead wall draw       | Tsumo, with at least one kan, and last tile is off                               |
| Robbing a kan        | Ron, and last tile is off (no kan can be declared on the last tile)              |
| Tenhou / chiihou     | Tsumo, with no melds of any kind, no riichi, and no other situational win        |

---

## Open items

- **Source for the open, pinfu-shaped ron being 30 fu.** The library scores it that way by default, and the Tenhou manual doesn't mention it. It needs a written source before the fu phase. The [riichi.wiki Fu page](https://riichi.wiki/Fu) is the first place to look, but it blocks automated fetching.
