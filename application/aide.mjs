export function canShowHelp(r){return r.mode==='complet'&&r.results.showHelp===true&&Number.isInteger(r.answers?.[r.profile+'-12.4']?.s)&&r.answers[r.profile+'-12.4'].s>=0&&r.answers[r.profile+'-12.4'].s<=3;}
// Coordonnées vérifiées le 3 décembre 2026 ; voir sources-aide-0.43.txt.
export const resources=Object.freeze([
 ['Danger immédiat','17 / 112','Police, gendarmerie ou secours. 24h/24, 7j/7.'],
 ['Urgence si vous ne pouvez pas parler','114','Contact par SMS. 24h/24, 7j/7.'],
 ['Aide aux victimes','116 006','Écoute et orientation des victimes. En métropole, tous les jours de 9h à 20h.'],
 ['Violences faites aux femmes','3919','Écoute et orientation, hors urgence immédiate. 24h/24, 7j/7.'],
 ['Harcèlement et cyberharcèlement','3018','Aide aux jeunes et aux familles. Tous les jours de 9h à 23h.'],
 ['Enfance en danger','119','Pour les mineurs en danger ou les personnes inquiètes pour eux. 24h/24, 7j/7.'],
 ['Prévention du suicide','3114','Écoute et soutien en cas de détresse suicidaire. 24h/24, 7j/7.']
].map(Object.freeze));
