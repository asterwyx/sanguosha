type SoundName =
  | 'click'
  | 'card'
  | 'draw'
  | 'slash'
  | 'dodge'
  | 'damage'
  | 'heal'
  | 'skill'
  | 'turn'
  | 'death'
  | 'sha'
  | 'shan'
  | 'tao'
  | 'duel'
  | 'dismantle'
  | 'steal'
  | 'arrows'
  | 'barbarians'
  | 'oath'
  | 'harvest'
  | 'creation'
  | 'nullify'
  | 'lightning'
  | 'indulgence'
  | 'weapon'
  | 'armor'
  | 'horse'
  | 'judge';

const SOUND_NAMES: SoundName[] = [
  'click',
  'card',
  'draw',
  'slash',
  'dodge',
  'damage',
  'heal',
  'skill',
  'turn',
  'death',
  'sha',
  'shan',
  'tao',
  'duel',
  'dismantle',
  'steal',
  'arrows',
  'barbarians',
  'oath',
  'harvest',
  'creation',
  'nullify',
  'lightning',
  'indulgence',
  'weapon',
  'armor',
  'horse',
  'judge',
];
const clips = new Map<SoundName, HTMLAudioElement>();
let enabled = localStorage.getItem('sgs.sound') !== 'off';
const savedVolume = localStorage.getItem('sgs.volume');
const parsedVolume = savedVolume === null ? 0.75 : Number(savedVolume);
let volume = Number.isFinite(parsedVolume) ? Math.min(1, Math.max(0, parsedVolume)) : 0.75;

export function isSoundEnabled(): boolean {
  return enabled;
}

export function soundVolume(): number {
  return volume;
}

export function setSoundEnabled(value: boolean): void {
  enabled = value;
  localStorage.setItem('sgs.sound', value ? 'on' : 'off');
  if (!value) {
    for (const clip of clips.values()) clip.pause();
  }
}

export function setSoundVolume(value: number): void {
  volume = Math.min(1, Math.max(0, value));
  localStorage.setItem('sgs.volume', String(volume));
}

function createClip(name: SoundName): HTMLAudioElement {
  const clip = new Audio(`./assets/audio/${name}.mp3`);
  clip.preload = 'auto';
  clip.addEventListener('error', () => {
    if (clip.dataset.fallback === '1') return;
    clip.dataset.fallback = '1';
    clip.src = `./assets/audio/${name}.wav`;
    clip.load();
    if (enabled && volume > 0) {
      clip.volume = volume;
      void clip.play().catch(() => {});
    }
  });
  return clip;
}

function clipFor(name: SoundName): HTMLAudioElement {
  let clip = clips.get(name);
  if (!clip) {
    clip = createClip(name);
    clips.set(name, clip);
  }
  return clip;
}

/** 首次交互时预载全部短音效，避免第一次出牌时才开始下载 */
export function primeAudio(): void {
  if (!enabled || volume === 0) return;
  for (const name of SOUND_NAMES) clipFor(name);
}

export function playSound(name: SoundName): void {
  if (!enabled || volume === 0) return;
  const clip = clipFor(name);
  clip.volume = volume;
  try {
    clip.currentTime = 0;
  } catch {
    // Safari 在元数据加载前可能拒绝定位，但 play() 仍会从头播放。
  }
  void clip.play().catch(() => {});
}
