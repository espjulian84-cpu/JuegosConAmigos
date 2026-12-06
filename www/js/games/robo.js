// 💎 El gran golpe: misterio de robos (museo, banco, casino, palacete)
import { makeMystery } from './misterio.js';
import { THEMES_ROBO } from './misterio-data.js';

export default makeMystery({
  id: 'robo', name: 'El gran golpe', icon: '💎', color: '#1f4e5c', kind: 'robo', themes: THEMES_ROBO,
  blurb: 'Investigación de robos: una joya, un cuadro o un botín desaparece delante de todos. Registra, interroga, descubre la herramienta y atrapa al ladrón antes de que huya. 12 finales.',
  rulesIntro: 'Han robado una pieza de valor incalculable delante de las narices de todos',
});
