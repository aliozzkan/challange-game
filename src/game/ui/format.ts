/** Türkçe büyük harf: i → İ, ı → I. */
export const up = (value: string) => value.toLocaleUpperCase('tr');

const SECOND_MS = 1000;

/** 4235 ms → "4,2 SN" */
export const seconds = (ms: number) => `${(ms / SECOND_MS).toFixed(1).replace('.', ',')} SN`;
