import { MS_PER_SECOND } from '../time.ts';
/** Türkçe büyük harf: i → İ, ı → I. */
export const up = (value: string) => value.toLocaleUpperCase('tr');

/** 4235 ms → "4,2 SN" */
export const seconds = (ms: number) => `${(ms / MS_PER_SECOND).toFixed(1).replace('.', ',')} SN`;
