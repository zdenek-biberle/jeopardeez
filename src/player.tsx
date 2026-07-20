import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./player.css";
import type { PlayerScreenState, Teams } from "./proto";
import { VisualElem } from "./visuals";
import { MediaElem } from "./media";

export function TeamList({ teams }: { teams: Teams }) {
  console.log(teams);
  return <table className="teams">
    <thead>
      <tr>{
        teams.teams.map((team) => (
          <th key={team.id}>{team.name}</th>
        ))
      }</tr>
    </thead>
    <tbody>
      <tr>
        {teams.teams.map((team) => (
          <td key={team.id}>{team.score.im === 0 ? team.score.re : team.score.im < 0 ? `${team.score.re} - ${Math.abs(team.score.im)}i` : `${team.score.re} + ${team.score.im}i`}</td>
        ))}
      </tr>
    </tbody>
  </table>
}

export function App() {
  const emptyState: PlayerScreenState = { "kind": "intro" };
  //const initialStateRaw = localStorage.getItem("jeopardeezStatePlayer");
  //const [state, setState] = useState<PlayerScreenState>(initialStateRaw ? jsonDeserialize(initialStateRaw) : emptyState);
  const [state, setState] = useState<PlayerScreenState>(emptyState);

  useEffect(() => {
    window.addEventListener("message", (event) => {
      if (event.data.kind === "jeopardeezState") {
        const newState: PlayerScreenState = event.data.state;
        console.info("Received message from main window:", newState);
        setState(newState);
        //localStorage.setItem("jeopardeezStatePlayer", jsonSerialize(newState));
      }
    });
  }, []);

  switch (state.kind) {
    case "intro":
      return <h1>Zdar!</h1>;


    case "visual":
      return <>
        <TeamList teams={state.teams} />
        <div className="main-content">
          <VisualElem visual={state.visual}/>
          {state.media && <MediaElem media={state.media} autoPlay={true} />}
        </div>
      </>;

    default:
      state satisfies never;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
