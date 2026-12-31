---
name: 'Hold the Line'
description: 'The road drawn a second time, straight, and as thick as your towers hold it.'
colors:
  clay: '#de9b6b'
  ink: '#1d2140'
  white: '#ffffff'
typography:
  title:
    fontFamily: 'Nunito, sans-serif'
    fontSize: 'up to 11rem'
    fontWeight: '200 to 1000, by how well the road below is held'
    lineHeight: 0.72
  result:
    fontFamily: 'Nunito, sans-serif'
    fontSize: 'up to 2.6rem'
    fontWeight: 1000
    lineHeight: 1
    letterSpacing: '-0.02em'
  number:
    fontFamily: 'Nunito, sans-serif'
    fontSize: '1rem to 1.0625rem'
    fontWeight: 1000
  button:
    fontFamily: 'Nunito, sans-serif'
    fontSize: '1.1rem to 1.3rem'
    fontWeight: 1000
  body:
    fontFamily: 'Nunito, sans-serif'
    fontSize: '1rem to 1.0625rem'
    fontWeight: 600
    lineHeight: 1.35
rounded:
  control: '0.9rem'
components:
  button:
    backgroundColor: '{colors.ink}'
    textColor: '{colors.white}'
    rounded: '{rounded.control}'
    height: '2.75rem to 3.8rem'
  button-hover:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink}'
  button-build:
    backgroundColor: '{colors.white}'
    textColor: '{colors.ink}'
  button-unavailable:
    backgroundColor: 'transparent'
    textColor: '{colors.ink}'
---

# Design system

## The idea

You win by holding the road. A tower is worth the road it can reach, and that is the one thing the island alone doesn't show.

So the road is drawn twice. On the island it bends past the towers. Under the island it runs straight from the gate to the castle, thin where nothing guards it and thicker for each tower that does. Everything about the run happens on that line:

- Creatures walk it at their true place on the road, with a dot for each hit they can still take.
- A creature that falls lies down where it fell, as one ink bar. A creature in color is always one still walking.
- Before the first wave, the title stands on it. Each letter is as heavy as the road under its middle is held, and is heaviest where two towers hold it.

Before you add an element, ask whether the line can say it.

## Color

The tokens are in `src/styles/global.css`, and `src/scene/palette.ts` has the same colors for the scene. Each color has one job.

- **Clay** is the ground of the page. It is the road's own color as the scene lights it, so the island lies on what its road is made of.
- **Ink** is what is there: words, buttons, and the road your towers hold.
- **White** is what you are considering: the tower that isn't built, its reach, the road it would add, the **Build** button, and the button under your pointer. White always has an ink edge, because white on clay is too faint alone (2.3:1).

Ink on clay is 6.7:1. The creatures, the towers and the island keep the colors they have in the scene, and the interface uses none of them.

## Type

Nunito is the only typeface. It is one variable font from 200 to 1000, and the title needs all of that range. Its round ends match the chunky models. What you read at a glance is 1000: numbers, results and buttons. Sentences are 600. Nothing is set smaller than 1rem.

The font file holds only English letters, digits and punctuation. `docs/assets.md` has the command that cuts it, for the day a word needs an accent.

## Pictures

A picture in the band is a photograph of the scene's own piece, so a goblin in the queue is the goblin on the road. Words beside a picture always say the same thing, and the pictures are hidden from assistive technology.

- Gold is drawn as the towers it buys, with one more filling up from the ground.
- The wave is drawn as its creatures, in the order they leave the gate.
- Lives are ten pips, in one row or in two rows of five. A lost one goes hollow.

## Aiming

There is no build mode. Pointing at grass is the question, and the answer shows in three places at once: on the island as a white tower, its reach and the stretch it would hold, on the line as the same stretch in white, and in one sentence with the number of steps.

The held road is drawn on the island only while you aim, because it matters only when you choose.

A press builds only where you were already aiming. A mouse aims before it can click, so one click builds. A finger can't aim first, so its first tap aims and never spends gold. The **Build** button or a second tap on the same hex builds.

Pointing at a standing tower says what it holds and what it does. A tower hides some of the grass behind it, and the pointer gets what it shows: a press on a roof is a press on that tower, and spends nothing.

## Layout

The window has two parts, the island and the band, and neither ever covers the other. No panel floats over the island.

The band lays itself out by its own width, in one row, in two rows, or in a column for a hand's width. When the window is wide and shorter than 34rem, the band stands beside the island, which then keeps the whole height. A window too small for both scrolls.

The island never moves under the player's finger:

- Each layout of the band has one height, whatever it says. A `Sentence` keeps room for the longest thing it can say, at any width and any size of type, so give a new one its longest form.
- The main button keeps its place from **Start wave 1** to **Play again**. A press does what the button said when the press began, so a wave that ends under the player's finger can't turn **Pause** into **Start wave 2**.
- The build button stays when there is nothing to build, so a second tap can't land on another button.

`fitBoard` picks the side of the island that draws it larger. In a tall window the road runs from top to bottom.

## Motion

Motion shows a rule at work.

- When the first wave starts, the title's letters lie down one after another and become the road.
- The line thickens when a tower goes up. Each tower adds a little less where several overlap, so there is always room for one more, and no tower thins the road another holds. The title's letters thicken with it, up to two towers.
- A creature that falls lies down and is a bar.
- Gold fills the next tower, and the tower a press would spend steps up.

Nothing else in the band moves. With reduced motion every change is immediate, the scene's bursts only fade, and what they show stays drawn.

## Words

- Count road in steps, one hex to the next: "A rune tower here would hold 5 steps."
- Give the number a choice depends on. A creature has "3 hits each", not 60 health, because the player counts hits.
- Say why something can't be done, and what would change it: "You need 12 more gold."
- Say how to act in the way the player is playing: "Click to build." or "Arrow keys move, Enter builds."
- Count what is hard to count on the line: "3 on the road, 5 still to come."
- The end says what happened, out of how much: "The line broke in wave 3." and "your towers held 18 of 25 steps."
- No labels above headings, and no slogans.

## Every way to play

- Every open hex is a real button over the island, named by the sentence a pointer would get there and by where on the road it holds. The pointer passes through to the scene.
- Every creature on the line has words for a screen reader: its kind, its place on the road and its hits left. They change as it walks but are never announced.
- The whole island is one tab stop. Arrow keys move by where hexes show on the screen, Enter builds, and Escape drops the aim. When the keyboard reaches a hex in a closer view, the camera shows the whole island again, so the focus is always in the window.
- One hidden status line speaks builds, leaks, waves and the end. It stays quiet while the player aims, because the hex's own name says it.
- Nothing is told by color alone. Held road is thicker, a considered stretch has an edge, a lost life is hollow, and each has words.
- If the island can't load, the band stays, the main button is off, and **Reload** is where the island would be.

- With the browser's type at twice its size, no words cross and nothing is cut off. The page scrolls down when it has to.

`tests/waysToPlay.spec.ts`, `tests/layout.spec.ts`, `tests/zoom.spec.ts` and `tests/largeText.spec.ts` hold these in a real browser. Run `vp run test:e2e` before a merge, because CI runs it only after one.
