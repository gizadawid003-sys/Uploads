/* What is on the fridge board at any moment. Rows are fixed; `k` = how much of the row has been written (0..1), `fade` = how faint the ink is,
 * `wipe` = 0..1 rubbed out from the left, `bold` = 0..1 inked over again. Everyone (kitchen, scenes, sound) uses this one list. */
export type Row = { id: "someone" | "shoes" | "defrost" | "cat" | "grow" | "snail"; text: string; k: number; fade?: number; wipe?: number; bold?: number; strike?: number; tail?: { text: string; k: number }; pip?: boolean };
export const ROW_Y = { someone: 0.365, shoes: 0.215, defrost: 0.095, cat: -0.03, grow: -0.155, snail: -0.31 } as const; // metres from the board's centre, middle of each row
