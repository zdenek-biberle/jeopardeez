# Jeopardeez

Jeopardeez is a browser-based game engine for hosting Jeopardy-style quizzes. It
uses one window as the host's control panel and a second, presentation-friendly
window for the players.

The included game is a small example. Quiz content is defined in TypeScript, so
questions can branch into custom flows, reveal media, award partial or negative
points, or fall back to a hangman round.

## Features

- Separate controller and player screens
- Configurable categories, questions, answers, and point values
- Multiple teams with editable scores
- Text, image, audio, and video content
- Branching question actions and optional hangman rounds
- Full undo and redo history
- Automatic controller-state persistence in `localStorage`
- Live synchronization between windows with `postMessage`

## Requirements

- Node.js `^20.19.0` or `>=22.12.0` (required by Vite 7), with npm
- A modern browser with popups enabled for the development server

## Getting started

Install the dependencies and start Vite:

```sh
npm install
npm run dev
```

Open the URL printed by Vite, usually <http://localhost:5173/>. The controller
automatically opens `player.html` in a second window. Allow popups for the site
and reload the controller if the player window does not appear.

The interface is currently in Czech. Move the player window to the audience
display or projector and keep the controller window on the host's screen.

## Running a game

1. Add teams with **Přidat**, then set their names and starting scores.
2. Select **Jít na board** to show the board to the players.
3. Choose a point value in the controller to open a question.
4. Use the available question actions to reveal the answer or enter a
   follow-up round.
5. Award points to a team, award half points, or choose **Nikdo nic** when
   nobody scored.

Useful controller actions:

| Control | Purpose |
| --- | --- |
| `Update playeru` | Resend the current state if the player window missed an update |
| `Zpět` / `Vpřed` | Undo or redo controller actions |
| `Reset hry` | Reset the board while keeping the teams |
| `Reset všeho` | Reset the game and teams as an undoable action |
| `Brutální reset` | Clear the game state and its undo/redo history |

The browser stores the controller state under the `jeopardeezState`
`localStorage` key, so refreshing the page restores the current game.

## Creating a game

The active quiz is exported from [`src/game.ts`](src/game.ts). A game contains
columns, and each column contains questions:

```ts
import {
  basicRegularQuestionWithHangmanFallback,
  basicTextQuestion,
  textVisual,
} from "./game-helpers";
import type { Game } from "./proto";

export const game: Game = {
  columns: [
    {
      id: "general",
      name: "General knowledge",
      questions: [
        basicTextQuestion(
          "general-100",
          100,
          "What is the capital of France?",
          "Paris",
        ),
        basicRegularQuestionWithHangmanFallback(
          "general-200",
          200,
          "Jeopardy!",
          "JEOPARDY",
          textVisual("Name this quiz format."),
        ),
      ],
    },
  ],
};
```

Authoring guidelines:

- Give every column and question a stable, unique `id`.
- Put the largest number of questions in the first column. Its length determines
  how many board rows are rendered.
- Use the helpers in [`src/game-helpers.ts`](src/game-helpers.ts) for common
  text questions, answer reveals, media, and hangman flows.
- Use the types in [`src/proto.ts`](src/proto.ts) when building custom visuals
  or branching `QuestionLogic`.
- Imported assets are bundled by Vite. Media can also use a browser-accessible
  URL.

The supported player visuals are board, text, answer, image, hangman, and
hangman-answer views. Questions can additionally attach image, audio, or video
media.

> [!NOTE]
> `.gitignore` currently ignores new files under `src/assets` and files matching
> `src/game*.ts`. The existing tracked files can still be edited, but update the
> ignore rules before committing additional matching files.

## Project structure

| Path | Responsibility |
| --- | --- |
| `index.html` | Controller entry point |
| `player.html` | Player-screen entry point |
| `src/index.tsx` | Controller UI, game reducer, scoring, persistence, and window synchronization |
| `src/player.tsx` | Player-screen state receiver and renderer |
| `src/game.ts` | Quiz content and category definitions |
| `src/game-helpers.ts` | Helpers for common question and media flows |
| `src/proto.ts` | Shared game, visual, media, and message types |
| `src/visuals.tsx` | Player-facing visual components |
| `src/media.tsx` | Image, audio, and video rendering |

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check the project and build the configured controller entry |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the current production bundle locally |

> [!WARNING]
> The current Vite configuration only emits `index.html` during a production
> build. `player.html` is available from the development server but is not yet
> included in `dist`. Configure both HTML files as Rollup inputs before deploying
> the complete two-window application.

## Current scope

Jeopardeez is a local, single-browser host tool. The controller and player
screens communicate directly between browser windows; there is no server,
remote-player protocol, authentication, or shared online game state.