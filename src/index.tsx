import React, { StrictMode, useEffect, useReducer } from "react";
import { createRoot } from "react-dom/client";
import { game } from "./game";
import "./index.css";
import { jsonDeserialize, jsonSerialize } from "./json";
import { MediaElem } from "./media";
import type { ControlToPlayerState, HangmanLetter, HangmanLetterSlot, HangmanPunishmentType, HangmanVisual, Media, PlayerScreenState, Question, QuestionAction, QuestionLogic, Visual } from "./proto";
import { VisualElem } from "./visuals";
import type { Complex } from "mathjs";
import { add, subtract, sqrt, multiply, complex } from "mathjs";
import { textVisual } from "./game-helpers";

type Team = {
  id: number;
  name: string;
  score: Complex;
};

type Teams = {
  teams: Team[];
  sequence: number;
}

type IntroScreen = { kind: "intro" };
type BoardScreen = { kind: "board" };
type AskingQuestionScreen = {
  kind: "askingQuestion";
  question: Question;
};

type UndoableState = {
  readonly history: readonly State[];
  readonly current: State;
  readonly future: readonly State[];
}

type State = {
  teams: Teams;
  screen: IntroScreen | BoardScreen | AskingQuestionScreen;
  usedUpQuestions: Set<string>;
  hangmanExclusions: Set<string>;
};

function TeamSelection(
  { state, dispatch }: {
    state: Teams;
    dispatch: React.Dispatch<StateAction>;
  }
) {
  return <>
    <ul>
      {state.teams.map((team, index) => {
        function scoreAdjuster(adjustment: number) {
          return () => dispatch({ kind: "adjustTeamScore", teamId: team.id, adjustment });
        }

        return <li key={team.id}>
          <input
            type="text"
            value={team.name}
            placeholder={`Tým ${index + 1}`}
            onChange={(e) => {
              dispatch({ kind: "updateTeamName", teamId: team.id, name: e.target.value });
            }}
          />
          
          <input
            type="number"
            value={isNaN(team.score.re) ? "" : team.score.re}
            onChange={(e) => {
              dispatch({ kind: "updateTeamScore", teamId: team.id, score: complex(parseInt(e.target.value), team.score.im) });
            }}
          />
          +
          <input
            type="number"
            value={isNaN(team.score.im) ? "" : team.score.im}
            onChange={(e) => {
              dispatch({ kind: "updateTeamScore", teamId: team.id, score: complex(team.score.re, parseInt(e.target.value)) });
            }}
          />i

          <button onClick={scoreAdjuster(100)}>+100</button>
          <button onClick={scoreAdjuster(10)}>+10</button>
          <button onClick={scoreAdjuster(1)}>+1</button>
          <button onClick={scoreAdjuster(-1)}>-1</button>
          <button onClick={scoreAdjuster(-10)}>-10</button>
          <button onClick={scoreAdjuster(-100)}>-100</button>

          <button onClick={() => {
            dispatch({ kind: "removeTeam", teamId: team.id });
          }}>Smazat</button>

        </li>
      })}
    </ul>
    <button onClick={() => dispatch({ kind: "addTeam" })}>
      Přidat
    </button>
  </>;
}

function QuestionTable(
  { state, dispatch }: { state: State, dispatch: React.Dispatch<StateAction>; }
) {
  return (
    <table className="question-table">
      <thead>
        <tr>
          {game.columns.map((column) => (
            <th key={column.id}>{column.name}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {game.columns[0].questions.map((_, rowIndex) => (
          <tr key={rowIndex}>
            {game.columns.map((column) => {
              const question = column.questions[rowIndex];
              if (question)
                return <td key={column.id} className={state.usedUpQuestions.has(question.id) ? "used" : ""}>
                  <button onClick={() => dispatch({ kind: "goToQuestion", question })}>{question.pointValue}</button>
                </td>;
              else
                return <td key={column.id} className="empty"></td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function GivePointsAndReturnRow({
  points,
  teams,
  question,
  dispatch
}: {
  points: number,
  teams: Teams,
  question: Question,
  dispatch: React.Dispatch<StateAction>;
}) {
  return <>
    {teams.teams.map((team) => <button key={team.id} onClick={() => {
      dispatch({ kind: "adjustTeamScore", teamId: team.id, adjustment: points });
      dispatch({ kind: "finishQuestion", question });
    }}>
      {team.name} {points > 0 ? `+${points}` : points}
    </button>)}
  </>;
}

function QuestionActionDisplay({
  state,
  question,
  action,
  dispatch
}: {
  state: State;
  question: Question;
  action: QuestionAction;
  dispatch: React.Dispatch<StateAction>;
}) {
  switch (action.kind) {
    case "go":
      return <button onClick={() => {
        dispatch({ kind: "goToQuestion", question: { ...question, logic: action.next } });
      }}>{action.hint}</button>;

    case "givePointsAndReturn":
      return <>
        <p>
          1x:&nbsp;
          <GivePointsAndReturnRow points={question.pointValue * action.mult} teams={state.teams} question={question} dispatch={dispatch} />
        </p>
        <p>
          .5x:&nbsp;
          <GivePointsAndReturnRow points={question.pointValue * action.mult * .5} teams={state.teams} question={question} dispatch={dispatch} />
        </p>
        <p>
          <button onClick={() => dispatch({ kind: "finishQuestion", question: question })}>Nikdo nic</button>
        </p>
      </>;

    case "punish":
      return <>
        {state.teams.teams.map((team) => <button key={team.id} onClick={() => {
          dispatch({ kind: "punish", teamId: team.id, punishment: action.punishment });
          dispatch({ kind: "goToQuestion", question: { ...question, logic: action.next } });
        }}>{team.name}</button>)}
      </>;

    default:
      action satisfies never;
      throw new Error("unreachable");
  }
}

function AskingQuestionScreen({ state, screen, dispatch }: { state: State, screen: AskingQuestionScreen, dispatch: React.Dispatch<StateAction> }) {
  return <>
    <p>ID: {screen.question.id}, body: {screen.question.pointValue}</p>
    <p>Hint: {screen.question.hint}</p>
    <p>Exclusions: {[...state.hangmanExclusions].join(" ")}</p>
    <p>
      {screen.question.logic.actions.map((action, index) => (
        <QuestionActionDisplay
          state={state}
          key={`${index}-${screen.question.id}`}
          question={screen.question}
          action={action}
          dispatch={dispatch}
        />
      ))}
    </p>
  </>;
}

function transformQuestionToVisual(question: Question): { visual: Visual, media?: Media } {
  console.info("Transforming question to visual:", question);
  return {
    visual: question.logic.visual,
    media: question.logic.media,
  };
}

function transformStateForPlayerWindow(state: State): PlayerScreenState {
  switch (state.screen.kind) {
    case "intro":
      return {
        kind: "visual",
        visual: { kind: "text", text: "Zdenálův kvíz" },
        teams: state.teams,
      };

    case "board":
      return {
        kind: "visual",
        visual: {
          kind: "board",
          game: game,
          usedUpQuestions: state.usedUpQuestions,
        },
        teams: state.teams,
      };

    case "askingQuestion":
      return {
        ...transformQuestionToVisual(state.screen.question),
        kind: "visual",
        teams: state.teams,
      };

    default:
      state.screen satisfies never;
      throw new Error("unreachable");
  }
}

function sendStateToPlayerWindow(state: PlayerScreenState, playerWindow: Window) {
  const playerMessage: ControlToPlayerState = {
    kind: "jeopardeezState",
    state,
  };
  console.info("Sending message to player window:", playerMessage);
  playerWindow.postMessage(playerMessage);
}

type UndoableStateAction =
  | { kind: "undo" }
  | { kind: "redo" }
  | { kind: "brutalReset" }
  | StateAction;

type StateAction =
  | { kind: "resetAll" }
  | { kind: "resetGame" }
  | { kind: "addTeam" }
  | { kind: "removeTeam"; teamId: number }
  | { kind: "updateTeamName"; teamId: number, name: string }
  | { kind: "updateTeamScore"; teamId: number; score: Complex }
  | { kind: "adjustTeamScore"; teamId: number; adjustment: number }
  | { kind: "goToQuestion"; question: Question }
  | { kind: "finishQuestion"; question: Question }
  | { kind: "addHangmanExclusion"; exclusion: string; }
  | { kind: "goToBoard" }
  | { kind: "goToIntro" }
  | { kind: "punish"; teamId: number; punishment: HangmanPunishmentType; };

const emptyState: State = {
  teams: {
    teams: [],
    sequence: 1,
  },
  screen: { kind: "intro" },
  usedUpQuestions: new Set(),
  hangmanExclusions: new Set(),
};

const emptyUndoableState: UndoableState = {
  history: [],
  current: emptyState,
  future: [],
};

function applyPunishment(
  kind: HangmanPunishmentType,
  points: Complex,
): Complex {
  console.log("kind", kind, "points", points);
  switch (kind) {
    case "give100":
      return subtract(points, complex(100));
    case "lose50":
      return subtract(points, complex(50));
    case "lose10":
      return subtract(points, complex(10));
    case "loseHalf":
      return multiply<Complex>(points, complex(0.5));
    case "loseSqrt":
      return subtract(points, sqrt(points));
    default:
      kind satisfies never;
      throw new Error("unreachable");
  }
}

function stateReducer(state: State, action: StateAction): State {
  function setTeams(teams: Teams): State {
    return {
      ...state,
      teams,
    };
  }

  function updateTeam(id: number, update: (team: Team) => Team): State {
    return setTeams({
      ...state.teams,
      teams: state.teams.teams.map((team) => (team.id === id ? update(team) : team)),
    });
  }

  function fixupQuestion(question: Question): Question {
    if (question.logic.visual.kind === "hangman") {
      // remove excluded options
      const options = new Map(question.logic.visual.options);
      state.hangmanExclusions.forEach(exclusion => {
        options.delete(exclusion);
      });
      return {
        ...question,
        logic: {
          ...question.logic,
          visual: {
            ...question.logic.visual,
            options,
          },
        }
      }
    } else {
      return question;
    }
  }

  switch (action.kind) {
    case "resetAll":
      return emptyState;

    case "resetGame":
      return {
        ...emptyState,
        teams: state.teams,
      };

    case "addTeam":
      return setTeams({
        ...state.teams,
        teams: [...state.teams.teams, { id: state.teams.sequence, name: "", score: complex(0) }],
        sequence: state.teams.sequence + 1,
      });

    case "removeTeam":
      return setTeams({
        ...state.teams,
        teams: state.teams.teams.filter((team) => team.id !== action.teamId),
      });

    case "updateTeamName":
      return updateTeam(action.teamId, (team) => ({ ...team, name: action.name }));

    case "updateTeamScore":
      return updateTeam(action.teamId, (team) => ({ ...team, score: action.score }));

    case "adjustTeamScore":
      return updateTeam(action.teamId, (team) => ({ ...team, score: add(team.score, complex(action.adjustment)) }));

    case "goToQuestion":
      return {
        ...state,
        screen: { kind: "askingQuestion", question: fixupQuestion(action.question) },
      };

    case "finishQuestion":
      return {
        ...state,
        screen: { kind: "board" },
        usedUpQuestions: state.usedUpQuestions.union(new Set([action.question.id])),
      };

    case "addHangmanExclusion":
      return {
        ...state,
        hangmanExclusions: state.hangmanExclusions.union(new Set([action.exclusion])),
      };

    case "goToBoard":
      return {
        ...state,
        screen: { kind: "board" },
      };

    case "goToIntro":
      return {
        ...state,
        screen: { kind: "intro" },
      };

    case "punish":
      return updateTeam(action.teamId, (team) => ({ ...team, score: applyPunishment(action.punishment, team.score) }));

    default:
      action satisfies never;
      throw new Error("unreachable");
  }
}

function undoableStateReducer(
  state: UndoableState,
  action: UndoableStateAction,
): UndoableState {
  switch (action.kind) {
    case "brutalReset":
      return emptyUndoableState;

    case "undo": {
      if (state.history.length === 0) {
        console.warn("No history to undo");
        return state;
      }
      const previousState = state.history[state.history.length - 1];
      return {
        history: state.history.slice(0, -1),
        current: previousState,
        future: [state.current, ...state.future],
      };
    }
    case "redo": {
      if (state.future.length === 0) {
        console.warn("No history to redo");
        return state;
      }
      const nextState = state.future[0];
      return {
        history: [...state.history, state.current],
        current: nextState,
        future: state.future.slice(1),
      };
    }
    default: {
      const reducedState = stateReducer(state.current, action);
      return { 
        history: [...state.history, state.current],
        current: reducedState,
        future: []
      };
    }
  }
}

export function HangmanKeyboardRow({
  letters,
  availableLetters,
  onClick,
}: {
  letters: HangmanLetter[];
  availableLetters: Set<HangmanLetter>;
  onClick: (letter: HangmanLetter) => void;
}) {
  return <div className="hangman-keyboard-row">
    {letters.map((letter) => (
      <button key={letter} onClick={() => onClick(letter)} disabled={!availableLetters.has(letter)}>{letter}</button>
    ))}
  </div>;
}

type HangmanPunishment = {
  readonly visual: Visual;
  readonly actions: readonly QuestionAction[];
};

function pickPunishment(
  next: QuestionLogic,
) {
  const punishments: readonly HangmanPunishment[] = [
    {
      visual: textVisual("Odevzdej 100 bodů"),
      actions: [
        { kind: "punish", punishment: "give100", next },
      ]
    },
    {
      visual: textVisual("Ztrácíš 50 bodů"),
      actions: [
        { kind: "punish", punishment: "lose50", next },
      ]
    },
    {
      visual: textVisual("Ztrácíš polovinu bodů"),
      actions: [
        { kind: "punish", punishment: "loseHalf", next },
      ]
    },
    {
      visual: textVisual("Nic se neděje"),
      actions: [
        { kind: "go", hint: "Nic", next: next },
      ],
    },
    {
      visual: textVisual("Ztrácíš odmocninu svých bodů"),
      actions: [
        { kind: "punish", punishment: "loseSqrt", next },
      ],
    },
  ];

  const randomIndex = Math.floor(Math.random() * punishments.length);
  return punishments[randomIndex];
}

function compareGuess(
  wordLetter: string,
  guess: HangmanLetter,
): boolean {
  switch (wordLetter) {
    case "Á":
      return guess === "A";
    
    default:
      return wordLetter.toUpperCase() === guess;
  }
}

function evaluateHangmanGuess(
  question: Question,
  guess: HangmanLetter,
  visual: HangmanVisual,
  dispatch: React.Dispatch<StateAction>,
): QuestionLogic {
  let options = [...visual.options];
  let hadMatch = false;
  const slots: HangmanLetterSlot[] = visual.slots.map((slot, index) => {
    const matchingOptions = options.filter(option => compareGuess(option[0][index], guess));
    if (matchingOptions.length > 0 && slot.kind === "hidden") {
      options = matchingOptions;
      hadMatch = true;
      return { kind: "guessed", letter: matchingOptions[0][0][index]  };
    } else {
      return slot;
    }
  });

  console.log("hangman", options, slots, hadMatch);
  if (options.length === 1 && slots.every(slot => slot.kind === "fixed" || slot.kind === "space" || slot.kind === "guessed")) {
    // Found it. Add to exclusions and move to answer visual.
    dispatch({ kind: "addHangmanExclusion", exclusion: options[0][0] });
    return options[0][1];
  } else {
    // construct new logic to move to
    const followUp: QuestionLogic = {
      ...question.logic,
      visual: {
        ...visual,
        slots,
        availableLetters: new Set([...visual.availableLetters].filter(letter => letter !== guess)),
        options: new Map(options),
      },
    };

    if (!hadMatch) {
      const punishment = pickPunishment(followUp);
      return {
        media: question.logic.media,
        visual: punishment.visual,
        actions: punishment.actions,
      };
    } else {
      // Still guessing, update visual and keep rest of logic.
      return followUp;
    }
  }
}

function HangmanKeyboard({
  question,
  visual,
  dispatch,
}: {
  question: Question;
  visual: HangmanVisual;
  dispatch: React.Dispatch<StateAction>;
}) {
  const onClick = (letter: HangmanLetter) => {
    dispatch({
      kind: "goToQuestion",
      question: {
        ...question,
        logic: evaluateHangmanGuess(question, letter, visual, dispatch),
      },
    });
  };

  return <div className="hangman-keyboard">
    <HangmanKeyboardRow
      letters={["Q", "W", "E", "R", "T", "Z", "U", "I", "O", "P"]}
      availableLetters={visual.availableLetters}
      onClick={onClick}
    />
    <HangmanKeyboardRow
      letters={["A", "S", "D", "F", "G", "H", "J", "K", "L"]}
      availableLetters={visual.availableLetters}
      onClick={onClick}
    />
    <HangmanKeyboardRow
      letters={["Y", "X", "C", "V", "B", "N", "M"]}
      availableLetters={visual.availableLetters}
      onClick={onClick}
    />
    <p>{[...visual.options].map(([name, logic]) =>
      <button
        key={name}
        onClick={() => {
          dispatch({ kind: "addHangmanExclusion", exclusion: name });
          dispatch({ kind: "goToQuestion", question: { ...question, logic } });
        }}>
        {name}
      </button>)
    }</p>
  </div>;
}

function App({ playerWindow, initialState }: { playerWindow: Window, initialState: UndoableState }) {
  const [undoableState, dispatch] = useReducer(undoableStateReducer, initialState);

  useEffect(() => {
    localStorage.setItem("jeopardeezState", jsonSerialize(undoableState));
  }, [undoableState]);

  const state = undoableState.current;
  const playerState = transformStateForPlayerWindow(state);

  useEffect(() => {
    sendStateToPlayerWindow(playerState, playerWindow);
  }, [playerState, playerWindow]);

  return <>
    <h1>Hello, Zdenále!</h1>
    <h2>Stav</h2>
    <button onClick={() => { if (confirm("Brutální reset?")) dispatch({ kind: "brutalReset" }); }}>Brutální reset</button>
    <button onClick={() => dispatch({ kind: "resetAll" })}>Reset všeho</button>
    <button onClick={() => dispatch({ kind: "resetGame" })}>Reset hry</button>
    <button onClick={() => sendStateToPlayerWindow(playerState, playerWindow)}>Update playeru</button>
    {state.screen.kind === "intro"
      ? <button onClick={() => dispatch({ kind: "goToBoard" })}>Jít na board</button>
      : <button onClick={() => dispatch({ kind: "goToIntro" })}>Zobrazit intro</button>
    }
    <br/>
    <button onClick={() => dispatch({ kind: "undo" })} disabled={undoableState.history.length === 0}>Zpět</button>
    <button onClick={() => dispatch({ kind: "redo" })} disabled={undoableState.future.length === 0}>Vpřed</button>
    <h2>Týmy</h2>
    <TeamSelection state={state.teams} dispatch={dispatch} />
    <h2>Otázky</h2>
    <QuestionTable state={state} dispatch={dispatch} />
    {state.screen.kind === "askingQuestion" && <>
      <h2>Otázka</h2>
      <AskingQuestionScreen state={state} dispatch={dispatch} screen={state.screen} />
    </>}
    {state.screen.kind === "askingQuestion" && state.screen.question.logic.visual.kind === "hangman" &&
      <HangmanKeyboard
        question={state.screen.question}
        visual={state.screen.question.logic.visual}
        dispatch={dispatch}
      />}
    {playerState.kind === "visual" && <>
      <h2>Aktuální vizuál</h2>
      <VisualElem visual={playerState.visual} />
      {playerState.media && <MediaElem media={playerState.media} autoPlay={false} />}
    </>}
  </>;
}

const playerWindow = window.open("player.html", "jeopardeez-player");
const rawInitialState = localStorage.getItem("jeopardeezState");
const initialState: UndoableState = rawInitialState ? jsonDeserialize(rawInitialState) : emptyUndoableState;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {playerWindow === null ? <p>Není player okno 😒</p> : <App playerWindow={playerWindow} initialState={initialState} />}
  </StrictMode>,
);
