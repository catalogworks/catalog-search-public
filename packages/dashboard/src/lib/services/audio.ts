import { browser } from "$app/environment";

// Cache for audio elements
const audioCache = new Map<string, HTMLAudioElement>();
const playingAudio: HTMLAudioElement[] = [];

// Preload audio file for later use
export const preloadAudio = (id: string, path: string) => {
  if (!browser) return;

  if (!audioCache.has(id)) {
    const audio = new Audio(path);
    audio.preload = "auto";
    audioCache.set(id, audio);
  }
};

// play audio by id
export const playAudio = (id: string, volume = 0.5) => {
  if (!browser) return;

  const sound = audioCache.get(id);
  if (!sound) {
    console.warn(`Audio with id ${id} not found in cache.`);
    return;
  }

  // clone to allow multiple plays
  const audioClone = sound.cloneNode() as HTMLAudioElement;
  audioClone.volume = volume;

  // Add event listener to remove from playing audio array when ended
  audioClone.addEventListener(
    "ended",
    () => {
      const index = playingAudio.indexOf(audioClone);
      if (index !== -1) {
        playingAudio.splice(index, 1);
      }
    },
    { once: true },
  );

  try {
    audioClone.play();
  } catch (error) {
    console.error(`Error playing audio for id: ${id}: ${error}`);

    // remove from playing audio array if play fails
    const index = playingAudio.indexOf(audioClone);
    if (index !== -1) {
      playingAudio.splice(index, 1);
    }
  }

  return audioClone;
};

export const soundOnEvent = (
  node: HTMLElement,
  params: {
    soundId: string;
    event?: string;
    volume?: number;
  },
): { destroy: () => void } => {
  const { soundId, event = "click", volume = 0.5 } = params;

  const handleEvent = () => {
    playAudio(soundId, volume);
  };

  node.addEventListener(event, handleEvent);

  return {
    destroy() {
      node.removeEventListener(event, handleEvent);
    },
  };
};

if (browser) {
  preloadAudio("login", "/sounds/login.mp3");
}
