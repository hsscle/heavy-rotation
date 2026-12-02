import { L } from '../i18n';
import { overview } from './overview';
import { topView } from './top';
import { timeView } from './time';
import { discoverView } from './discover';
import { habitsView } from './habits';
import { forecastView } from './forecast';
import { askView } from './ask';
import { machineView } from './machine';
import { relicsView } from './relics';
import { gameView } from './game';
import { wrappedView } from './wrapped';
import { artistView } from './artist';
import { homeView } from './home';
import { libraryView } from './library';
import { chronoView } from './chrono';
import { funView } from './fun';
import { kinView } from '../friends';
import { liveHTML, liveMount } from '../live';
import { head } from '../ui';

export interface View { html(): string; mount?(root: HTMLElement): void }
const liveView: View = {
  html: () => `${head('XII', L('Наживо', 'Live'), L('просто зі Spotify, без архіву', 'straight from Spotify, no archive'))}<div id="liveroot">${liveHTML()}</div>`,
  mount: (root) => liveMount(root.querySelector('#liveroot') as HTMLElement),
};
export const VIEWS: Record<string, View> = {
  home: homeView, library: libraryView, chrono: chronoView, fun: funView, overview, top: topView, artist: artistView, time: timeView, discover: discoverView, habits: habitsView, forecast: forecastView, ask: askView,
  machine: machineView, relics: relicsView, game: gameView, wrapped: wrappedView, live: liveView, kin: kinView,
};
