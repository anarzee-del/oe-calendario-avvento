// Regola unica per la risposta giusta di una sfida. giusta = -1: sfida scherzosa, tutte le risposte sono giuste (23/12/2026, Altea).
export const TUTTE = -1;
export const rispostaGiusta = (day, risposta) => day.tipo === "sfida" && day.giusta != null && (day.giusta === TUTTE ? risposta != null : risposta === day.giusta);
