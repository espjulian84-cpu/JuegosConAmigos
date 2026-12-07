// 🎪 Desaparecidos: misterio de secuestros (circo, pueblo pesquero, internado, feria)
import { makeMystery } from './misterio.js';
import { THEMES_SECUESTRO } from './misterio-data.js';

export default makeMystery({
  id: 'desaparecidos', name: 'Desaparecidos', icon: '🎪', color: '#6b2a4a', kind: 'secuestro', themes: THEMES_SECUESTRO,
  blurb: 'Alguien ha desaparecido y el tiempo corre. Descubre quién se lo llevó, por qué y cómo, y rescátalo antes del amanecer. 14 finales.',
  rulesIntro: 'Alguien ha desaparecido en plena noche y cada minuto cuenta',
});
