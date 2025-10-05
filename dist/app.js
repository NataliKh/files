class AmbientSoundPlayer {
  constructor(configs, volumeControl, volumeOutput, backgroundTarget) {
    this.configs = configs;
    this.volumeControl = volumeControl;
    this.volumeOutput = volumeOutput;
    this.backgroundTarget = backgroundTarget;
    this.sounds = new Map();
    this.buttons = new Map();
    this.activeSoundId = null;
    this.volumeLevel = 0.5;
    this.initializeVolume();
    this.initializeSounds();
  }

  initializeVolume() {
    this.volumeLevel = this.parseVolume(this.volumeControl.value);
    this.volumeControl.setAttribute("aria-valuenow", String(Math.round(this.volumeLevel * 100)));
    this.applyVolumeToAll();
    this.updateVolumeDisplay();

    this.volumeControl.addEventListener("input", (event) => {
      const target = event.target;
      this.volumeLevel = this.parseVolume(target.value);
      this.volumeControl.setAttribute("aria-valuenow", String(Math.round(this.volumeLevel * 100)));
      this.applyVolumeToAll();
      this.updateVolumeDisplay();
    });
  }

  initializeSounds() {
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

  handleButtonClick(config) {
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

  playAudio(soundId, audio) {
    audio.volume = this.volumeLevel;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        /* Ignored: user interaction will allow playback */
      });
    }
    this.setButtonState(soundId, "playing");
  }

  stopActiveSound() {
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

  setBackground(imageUrl) {
    this.backgroundTarget.style.setProperty("--page-background", `url("${imageUrl}")`);
  }

  applyVolumeToAll() {
    this.sounds.forEach((sound) => {
      sound.volume = this.volumeLevel;
    });
  }

  updateVolumeDisplay() {
    if (!this.volumeOutput) {
      return;
    }
    const value = Math.round(this.volumeLevel * 100);
    this.volumeOutput.textContent = `${value}%`;
  }

  setButtonState(soundId, state) {
    const button = this.buttons.get(soundId);
    if (!button) {
      return;
    }
    const isPlaying = state === "playing";
    button.dataset.state = state;
    button.classList.toggle("sound-button--active", isPlaying);
    button.setAttribute("aria-pressed", String(isPlaying));
  }

  parseVolume(value) {
    const numeric = Number.parseInt(value, 10);
    if (Number.isNaN(numeric)) {
      return 0.5;
    }
    const clamped = Math.min(100, Math.max(0, numeric));
    return clamped / 100;
  }
}

const SOUND_CONFIG = {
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

function isSoundId(value) {
  return value === "summer" || value === "rain" || value === "winter";
}

function bootstrap() {
  const volumeControl = document.querySelector("#volume");
  const volumeOutput = document.querySelector(".volume__value");
  const soundButtons = Array.from(document.querySelectorAll("[data-sound]"));

  if (!volumeControl || soundButtons.length === 0) {
    console.warn("Не удалось инициализировать плеер: отсутствуют элементы управления.");
    return;
  }

  const configs = soundButtons.reduce((accumulator, button) => {
    const soundId = button.dataset.sound;
    if (!isSoundId(soundId)) {
      return accumulator;
    }
    const baseConfig = SOUND_CONFIG[soundId];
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

  const initialBackground = configs[0] && configs[0].backgroundSrc;
  if (initialBackground) {
    document.body.style.setProperty("--page-background", `url("${initialBackground}")`);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}
