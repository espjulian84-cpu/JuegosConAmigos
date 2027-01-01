import domino from './domino.js';
import parchis from './parchis.js';
import oca from './oca.js';
import muros from './muros.js';
import memoria from './memoria.js';
import flota from './flota.js';
import carrera from './carrera.js';
import tres from './tres.js';
import cuatro from './cuatro.js';
import damas from './damas.js';
import ajedrez from './ajedrez.js';
import brisca from './brisca.js';
import mentiroso from './mentiroso.js';
import solitario from './solitario.js';
import poker from './poker.js';
import rumi from './rumi.js';
import stop from './stop.js';
import sabelotodo from './sabelotodo.js';
import dibuja from './dibuja.js';
import ciudad from './ciudad.js';
import escaleras from './escaleras.js';
import palabras from './palabras.js';
import misterio from './misterio.js';
import robo from './robo.js';
import desaparecidos from './secuestro.js';
import expedicion from './expedicion.js';
import bingo from './bingo.js';
import generala from './generala.js';
import mancala from './mancala.js';
import reversi from './reversi.js';
import gomoku from './gomoku.js';
import ahorcado from './ahorcado.js';
import ppt from './ppt.js';
import cinquillo from './cinquillo.js';
import sieteymedia from './sieteymedia.js';
import chinchon from './chinchon.js';
import culo from './culo.js';
import colores from './colores.js';
import tute from './tute.js';

// Para añadir un juego nuevo: crea su archivo en esta carpeta (mismo formato) y añádelo aquí.
// "cat" agrupa los juegos en el selector.
export const GAME_CATS = [['mesa', '🎲 De mesa'], ['clasicos', '♟️ Clásicos'], ['cartas', '🃏 Cartas'], ['fiesta', '🎉 Fiesta y preguntas'], ['misterio', '🕵️ Misterio e investigación']];
export const GAMES = [parchis, domino, oca, escaleras, ciudad, generala, rumi, flota, muros, memoria, carrera, tres, cuatro, gomoku, damas, ajedrez, reversi, mancala, brisca, cinquillo, sieteymedia, chinchon, culo, colores, tute, mentiroso, poker, solitario, palabras, sabelotodo, bingo, ahorcado, ppt, stop, dibuja, misterio, robo, desaparecidos, expedicion];
parchis.teams = 'pairs4';
domino.teams = 'pairs4';
carrera.cat = 'fiesta';
memoria.cat = 'fiesta';
export const getGame = (id) => GAMES.find((g) => g.id === id);

// A qué juego conocido se parece cada uno (se enseña entre paréntesis debajo del nombre)
const LIKE = {
  carrera: 'tipo Micro Machines', ciudad: 'tipo Monopoly', colores: 'tipo Uno', palabras: 'tipo Scrabble',
  sabelotodo: 'tipo Trivial', stop: 'tipo Tutti Frutti', dibuja: 'tipo Pictionary', muros: 'tipo Quoridor',
  memoria: 'tipo Memory', escaleras: 'serpientes y escaleras', flota: 'batalla naval', mentiroso: 'tipo la Duda',
  misterio: 'tipo Cluedo', expedicion: 'tipo Cluedo', robo: 'tipo Cluedo de ladrones', desaparecidos: 'tipo Cluedo de rescate',
  rumi: 'tipo Rummikub', gomoku: 'Gomoku', reversi: 'tipo Othello', mancala: 'Kalah / Awalé', generala: 'tipo Yahtzee',
  culo: 'tipo Presidente', sieteymedia: 'parecido al Blackjack', chinchon: 'tipo Rummy', solitario: 'Klondike',
  brisca: 'baraja española', tute: 'baraja española', cinquillo: 'baraja española',
  poker: 'Texas Hold\'em', cuatro: 'tipo Conecta 4', tres: 'tic-tac-toe', ppt: 'y también con lagarto y Spock',
};
GAMES.forEach((g) => { if (!g.like && LIKE[g.id]) g.like = LIKE[g.id]; });
