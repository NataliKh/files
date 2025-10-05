type SoundId = "summer" | "rain" | "winter";

type PlaybackState = "idle" | "playing" | "paused";

interface SoundConfig {
  id: SoundId;
  button: HTMLButtonElement;
  audioSrc: string;
  backgroundSrc: string;
}

class AmbientSoundPlayer {
  private readonly sounds = new Map<SoundId, HTMLAudioElement>();
  private readonly buttons = new Map<SoundId, HTMLButtonElement>();
  private activeSoundId: SoundId | null = null;
  private volumeLevel = 0.5;

  constructor(
    private readonly configs: SoundConfig[],
    private readonly volumeControl: HTMLInputElement,
    private readonly volumeOutput: HTMLOutputElement | null,
    private readonly backgroundTarget: HTMLElement
  ) {
    this.initializeVolume();
    this.initializeSounds();
  }

  private initializeVolume(): void {
    this.volumeLevel = this.parseVolume(this.volumeControl.value);
    this.volumeControl.setAttribute("aria-valuenow", String(Math.round(this.volumeLevel * 100)));
    this.applyVolumeToAll();
    this.updateVolumeDisplay();

    this.volumeControl.addEventListener("input", (event: Event) => {
      const target = event.target as HTMLInputElement;
      this.volumeLevel = this.parseVolume(target.value);
      this.volumeControl.setAttribute("aria-valuenow", String(Math.round(this.volumeLevel * 100)));
      this.applyVolumeToAll();
      this.updateVolumeDisplay();
    });
  }

  private initializeSounds(): void {
    this.configs.forEach((config) => {
      const audio = new Audio(config.audioSrc);
      audio.loop = true;
      audio.volume = this.volumeLevel;

      this.sounds.set(config.id, audio);
      this.buttons.set(config.id, config.button);
      config.button.dataset.state = "idle";

      config.button.addEventListener("click", () => this.handleButtonClick(config));
    });
  }

  private handleButtonClick(config: SoundConfig): void {
    const audio = this.sounds.get(config.id);
    if (!audio) {
      return;
    }

    if (this.activeSoundId === config.id) {
      if (audio.paused) {
        this.playAudio(config.id, audio);
        this.setBackground(config.backgroundSrc);
      } else {
        audio.pause();
        this.setButtonState(config.id, "paused");
      }
      return;
    }

    this.stopActiveSound();
    this.activeSoundId = config.id;
    audio.currentTime = 0;
    this.playAudio(config.id, audio);
    this.setBackground(config.backgroundSrc);
  }

  private playAudio(soundId: SoundId, audio: HTMLAudioElement): void {
    audio.volume = this.volumeLevel;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      void playPromise.catch(() => {
      });
    }

    this.setButtonState(soundId, "playing");
  }

  private stopActiveSound(): void {
    if (!this.activeSoundId) {
      return;
    }

    const audio = this.sounds.get(this.activeSoundId);
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }

    this.setButtonState(this.activeSoundId, "idle");
    this.activeSoundId = null;
  }

  private setBackground(imageUrl: string): void {
    this.backgroundTarget.style.setProperty("--page-background", `url("${imageUrl}")`);
  }

  private applyVolumeToAll(): void {
    this.sounds.forEach((sound) => {
      sound.volume = this.volumeLevel;
    });
  }

  private updateVolumeDisplay(): void {
    if (this.volumeOutput) {
      const value = Math.round(this.volumeLevel * 100);
      this.volumeOutput.textContent = `${value}%`;
    }
  }

  private setButtonState(soundId: SoundId, state: PlaybackState): void {
    const button = this.buttons.get(soundId);
    if (!button) {
      return;
    }

    button.dataset.state = state;
    const isPlaying = state === "playing";
    button.classList.toggle("sound-button--active", isPlaying);
    button.setAttribute("aria-pressed", String(isPlaying));
  }

  private parseVolume(value: string): number {
    const numeric = Number.parseInt(value, 10);
    if (Number.isNaN(numeric)) {
      return 0.5;
    }

    const clamped = Math.min(100, Math.max(0, numeric));
    return clamped / 100;
  }
}

const SOUND_CONFIG_MAP: Record<SoundId, { audioSrc: string; backgroundSrc: string }> = {
  summer: {
    audioSrc: "./assets/sounds/summer.mp3",
    backgroundSrc: "./assets/summer-bg.jpg",
  },
  rain: {
    audioSrc: "./assets/sounds/rain.mp3",
    backgroundSrc: "./assets/rainy-bg.jpg",
  },
  winter: {
    audioSrc: "./assets/sounds/winter.mp3",
    backgroundSrc: "./assets/winter-bg.jpg",
  },
};

function isSoundId(value: string | undefined): value is SoundId {
  return value === "summer" || value === "rain" || value === "winter";
}

function bootstrap(): void {
  const volumeControl = document.querySelector<HTMLInputElement>("#volume");
  const volumeOutput = document.querySelector<HTMLOutputElement>(".volume__value");
  const soundButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-sound]")
  );

  if (!volumeControl || soundButtons.length === 0) {
    console.warn("Не удалось инициализировать плеер: отсутствуют элементы управления.");
    return;
  }

  const configs = soundButtons.reduce<SoundConfig[]>((accumulator, button) => {
    const soundId = button.dataset.sound;
    if (!isSoundId(soundId)) {
      return accumulator;
    }

    const baseConfig = SOUND_CONFIG_MAP[soundId];
    accumulator.push({
      id: soundId,
      button,
      audioSrc: baseConfig.audioSrc,
      backgroundSrc: baseConfig.backgroundSrc,
    });

    return accumulator;
  }, []);

  if (configs.length === 0) {
    console.warn("Не удалось инициализировать плеер: нет корректных звуков.");
    return;
  }

  new AmbientSoundPlayer(configs, volumeControl, volumeOutput, document.body);

  const initialBackground = configs[0]?.backgroundSrc;
  if (initialBackground) {
    document.body.style.setProperty("--page-background", `url("${initialBackground}")`);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}
