import type { Visual, TextVisual, BoardVisual, AnswerVisual, HangmanVisual, HangmanAnswerVisual, ImageVisual } from "./proto";
import "./visuals.css";

function BoardVisualElem({ visual }: { visual: BoardVisual }) {
    return <table className="visual board-visual">
        <thead>
            <tr>
                {visual.game.columns.map((column) => (
                    <th key={column.id}>{column.name}</th>
                ))}
            </tr>
        </thead>
        <tbody>
            {visual.game.columns[0].questions.map((_, rowIndex) => (
                <tr key={rowIndex}>
                    {visual.game.columns.map((column) => {
                        const question = column.questions[rowIndex];
                        // If the question is not used, we show an empty cell
                        if (question) {
                            return <td key={column.id} className={`question ${visual.usedUpQuestions.has(question.id) ? "used" : ""}`}>
                                {question ? question.pointValue : ""}
                            </td>;
                        } else {
                            return <td key={column.id} />;
                        }
                    })}
                </tr>
            ))}
        </tbody>
    </table>;
}

function TextVisualElem({ visual }: { visual: TextVisual }) {
    return <div className="visual text-visual">
        <p className="big-text">{visual.text}</p>
    </div>;
}

function AnswerVisualElem({ visual }: { visual: AnswerVisual }) {
    return <div className="visual answer-visual">
        <p>Odpověď</p>
        <p className="big-text">{visual.answerText}</p>
    </div>;
}

function HangmanVisualElem({ visual }: { visual: HangmanVisual }) {
    return <div className="visual hangman-visual">
        {visual.slots.map((letter, index) => (
            <span key={index} className={`hangman-letter ${letter.kind}`}>
                {letter.kind === "space" ? " " : "letter" in letter ? letter.letter : "\u00A0"}
            </span>
        ))}
        
        <p className="letters">Písmena:</p>
        <p>{[...visual.availableLetters].join(" ")}</p>
    </div>;
}

function HangmanAnswerVisualElem({ visual }: { visual: HangmanAnswerVisual }) {
    return <div className="visual hangman-answer-visual">
        {visual.letters.map((letter, index) => (
            <span key={index} className={`hangman-letter ${letter === " " ? "space" : "fixed"}`}>
                {letter}
            </span>
        ))}
    </div>;
}

function ImageVisualElem({ visual }: { visual: ImageVisual }) {
    return <img className="visual image-visual" src={visual.src} alt="Visual" />;
}

type VisualElemProps = {
    visual: Visual;
};

export function VisualElem({ visual }: VisualElemProps): React.JSX.Element {
    switch (visual.kind) {
        case "text":
            return <TextVisualElem visual={visual} />;

        case "board":
            return <BoardVisualElem visual={visual} />;

        case "answer":
            return <AnswerVisualElem visual={visual} />;

        case "image":
            return <ImageVisualElem visual={visual} />;

        case "hangman":
            return <HangmanVisualElem visual={visual} />;

        case "hangman-answer":
            return <HangmanAnswerVisualElem visual={visual} />;

        default:
            visual satisfies never;
            throw new Error("unreachable");
    }
}
