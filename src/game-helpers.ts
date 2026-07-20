import type { AnswerVisual, HangmanLetter, HangmanVisual, ImageMedia, Media, Question, QuestionAction, QuestionLogic, TextVisual, VideoMedia, Visual } from "./proto";

export function textVisual(text: string): TextVisual {
    return {
        kind: "text",
        text,
    };
}

export function answerVisual(answerText: string): AnswerVisual {
    return {
        kind: "answer",
        answerText,
    };
}

export function imageMedia(src: string): ImageMedia {
    return {
        kind: "image",
        src,
    };
}

export function videoMedia(src: string): VideoMedia {
    return {
        kind: "video",
        src,
    };
}

export function basicAnswerAction(
    visual: Visual,
    media?: Media,
): QuestionAction {
    return showAnswerAction({
        visual,
        media,
        actions: [
            { kind: "givePointsAndReturn", mult: 1 },
        ],
    });
}

export function goAction(
    hint: string,
    next: QuestionLogic,
): QuestionAction {
    return {
        kind: "go",
        hint,
        next,
    };
}

export function showAnswerAction(next: QuestionLogic): QuestionAction {
    return goAction("Zobraz odpověď", next);
}

export function showHangmanAction(next: QuestionLogic): QuestionAction {
    return goAction("Na hangmana", next);
}

export function basicRegularQuestion(
    id: string,
    pointValue: number,
    hint: string,
    visual: Visual,
    media?: Media,
): Question {
    return {
        id,
        pointValue,
        hint,
        logic: {
            visual,
            media,
            actions: [
                basicAnswerAction(answerVisual(hint), media),
            ],
        },
    };
}

export function basicRegularQuestionWithHangmanFallback(
    id: string,
    pointValue: number,
    hint: string,
    hangmanWord: string,
    visual: Visual,
    earlyMedia?: Media | undefined,
    answerMedia?: Media,
): Question {
    return {
        id,
        pointValue,
        hint,
        logic: {
            visual,
            media: earlyMedia,
            actions: [
                basicAnswerAction(answerVisual(hint), answerMedia),
                showHangmanAction({
                    visual: singleAnswerHangman(hangmanWord, {
                        visual: answerVisual(hint),
                        media: answerMedia,
                        actions: [
                            { kind: "givePointsAndReturn", mult: 0.5 },
                        ],
                    }),
                    media: earlyMedia,
                    actions: [],
                }),
            ],
        },
    };
}

export function basicTextQuestion(
    id: string,
    pointValue: number,
    questionText: string,
    answerText: string,
    media?: Media,
): Question {
    return {
        id,
        pointValue,
        hint: answerText,
        logic: {
            visual: textVisual(questionText),
            actions: [
                basicAnswerAction(answerVisual(answerText), media),
            ],
        },
    };
}

export const allTheLetters: Set<HangmanLetter> = new Set(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"]);

export function singleAnswerHangman(
    word: string,
    next: QuestionLogic,
): HangmanVisual {
    return {
        kind: "hangman",
        slots: [...word].map(letter => letter === " " ? { kind: "space"} : { kind: "hidden" }),
        availableLetters: allTheLetters,
        options: new Map([[word, next]]),
    };
}
