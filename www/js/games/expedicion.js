// 🏺 Muerte en la expedición: asesinatos en lugares remotos (Egipto, selva, Ártico, faro)
import { makeMystery } from './misterio.js';
import { THEMES_EXPED } from './misterio-data.js';

export default makeMystery({
  id: 'expedicion', name: 'Muerte en la expedición', icon: '🏺', color: '#7a5a2a', kind: 'asesinato', themes: THEMES_EXPED,
  blurb: 'Asesinatos en el fin del mundo: tumbas egipcias, templos en la selva, una base polar y un faro perdido. Nadie puede salir… y nadie puede escapar. 14 finales.',
  rulesIntro: 'Se ha cometido un asesinato en plena expedición, lejos de toda civilización',
});
