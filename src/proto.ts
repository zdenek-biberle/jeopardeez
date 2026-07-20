import type { Complex } from "mathjs";

export type Question = {
    readonly id: string;
    readonly pointValue: number;
    readonly hint: string;
    readonly logic: QuestionLogic;
}

export type Column = {
    readonly id: string;
    readonly name: string;
    readonly questions: readonly Question[];
}

export type Game = {
    readonly columns: readonly Column[];
}

export type Team = {
    readonly id: number;
    readonly name: string;
    readonly score: Complex;
};

export type Teams = {
    readonly teams: Team[];
    readonly sequence: number;
}

export type PlayerScreenState =
    | { readonly kind: "intro"; }
    | { readonly kind: "visual"; readonly visual: Visual; readonly media?: Media; readonly teams: Teams; }

export type BoardVisual = {
    readonly kind: "board";
    readonly game: Game;
    readonly usedUpQuestions: Set<string>;
}

export type TextVisual = {
    readonly kind: "text";
    readonly text: string;
}

export type AnswerVisual = {
    readonly kind: "answer";
    readonly answerText: string;
}

export type ImageVisual = {
    readonly kind: "image";
    readonly src: string;
}

export type HangmanLetter = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J" | "K" | "L" | "M" | "N" | "O" | "P" | "Q" | "R" | "S" | "T" | "U" | "V" | "W" | "X" | "Y" | "Z";

export type HangmanLetterSlot =
    | { readonly kind: "fixed"; readonly letter: string; }
    | { readonly kind: "hidden"; }
    | { readonly kind: "guessed"; readonly letter: string; }
    | { readonly kind: "space"; };

export type HangmanAnswerVisual = {
    readonly kind: "hangman-answer";
    readonly letters: readonly string[];
}

export type HangmanVisual = {
    readonly kind: "hangman";
    readonly slots: readonly HangmanLetterSlot[];
    readonly availableLetters: Set<HangmanLetter>;
    readonly options: Map<string, QuestionLogic>;
}

export type Visual =
    | BoardVisual
    | TextVisual
    | AnswerVisual
    | ImageVisual
    | HangmanVisual
    | HangmanAnswerVisual;

export type ImageMedia = { readonly kind: "image"; readonly src: string; };
export type AudioMedia = { readonly kind: "audio"; readonly src: string; };
export type VideoMedia = { readonly kind: "video"; readonly src: string; };

export type Media =
    | AudioMedia
    | ImageMedia
    | VideoMedia;

export type ControlToPlayerState = {
    readonly kind: "jeopardeezState";
    readonly state: PlayerScreenState;
}

export type HangmanPunishmentType =
    | "give100"
    | "lose50"
    | "lose10"
    | "loseHalf"
    | "loseSqrt";

export type QuestionAction =
    | { readonly kind: "go"; readonly hint: string; readonly next: QuestionLogic; }
    | { readonly kind: "givePointsAndReturn"; readonly mult: number; }
    | { readonly kind: "punish"; readonly punishment: HangmanPunishmentType; next: QuestionLogic; };

export type QuestionLogic = {
    readonly visual: Visual;
    readonly media?: Media;
    readonly actions: readonly QuestionAction[];
}
