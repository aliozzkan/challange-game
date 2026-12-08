/** Türkçe büyük harf: i → İ, ı → I. */
export const up = (value: string) => value.toLocaleUpperCase('tr');

/** 4235 ms → "4,2 SN" */
export const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} SN`;
