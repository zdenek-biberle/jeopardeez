import { basicRegularQuestionWithHangmanFallback, basicTextQuestion, imageMedia, showAnswerAction, textVisual } from "./game-helpers";
import type { Column, Game } from "./proto";
import doom from "./assets/doom.webp";

const gamesColumn: Column = {
    id: "games",
    name: "Hry",
    questions: [
        {
            id: "games-coin-toss",
            pointValue: 100,
            hint: "Panna, nebo orel?",
            logic: {
                visual: textVisual("Panna, nebo orel?"),
                actions: [
                    showAnswerAction({
                        visual: textVisual("Panna"),
                        actions: [
                            { kind: "givePointsAndReturn", mult: 1 },
                            { kind: "givePointsAndReturn", mult: -1 },
                        ],
                    }),
                ],
            },
        },
        basicTextQuestion(
            "games-doom",
            200,
            "What's a good video game?",
            "DOOM",
            imageMedia(doom),
        ),
    ],
};

const randomColumn: Column = {
    id: "random",
    name: "Random",
    questions: [
        basicTextQuestion(
            "random-1",
            100,
            "What is 2 + 2?",
            "4",
        ),
        basicRegularQuestionWithHangmanFallback(
            "random-2",
            200,
            "Paris",
            "PARIS",
            textVisual("What is the capital of France?"),
        ),
    ],
};

// This is an example game. It probably doesn't use all the features.
export const game: Game = {
    columns: [
        gamesColumn,
        randomColumn,
    ],
};