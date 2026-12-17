(() => {
  "use strict";

  const roomName = document.querySelector("#room-name");
  const hotspots = document.querySelector("#hotspots");
  const panel = document.querySelector("#calibration");
  const closeButton = document.querySelector("#calibration-close");
  const stepLabel = document.querySelector("#calibration-step");
  const tensionStage = document.querySelector("#tension-stage");
  const frequencyStage = document.querySelector("#frequency-stage");
  const needle = document.querySelector("#tension-needle");
  const gauge = document.querySelector(".gauge");
  const tensionValue = document.querySelector("#tension-value");
  const windButton = document.querySelector("#wind-lever");
  const tensionFeedback = document.querySelector("#tension-feedback");
  const connectButton = document.querySelector("#connect-vdeck");
  const waveScreen = document.querySelector("#wave-screen");
  const referenceWave = document.querySelector("#reference-wave");
  const playerWave = document.querySelector("#player-wave");
  const frequencyDial = document.querySelector("#frequency-dial");
  const phaseDial = document.querySelector("#phase-dial");
  const frequencyValue = document.querySelector("#frequency-value");
  const phaseValue = document.querySelector("#phase-value");
  const alignmentValue = document.querySelector("#alignment-value");
  const frequencyFeedback = document.querySelector("#frequency-feedback");
  const figure = document.querySelector("#calibration-figure");
  const message = document.querySelector("#calibration-message");

  if (!roomName || !hotspots || !panel) return;

  const TARGET_FREQUENCY = 62;
  const TARGET_PHASE = 132;
  const WIND_RATE = 43;

  let tension = 0;
  let winding = false;
  let tensionComplete = false;
  let vdeckConnected = false;
  let sequenceComplete = false;
  let animationFrame = 0;
  let lastFrameTime = 0;
  let audioContext = null;
  let launcher = null;

  function setStep(step) {
    const tensionStep = step === 1;
    tensionStage.hidden = !tensionStep;
    frequencyStage.hidden = tensionStep;
    stepLabel.textContent = tensionStep
      ? "STEP 1 / 2 · MAINSPRING"
      : "STEP 2 / 2 · FREQUENCY";
  }

  function updateGauge() {
    const value = Math.round(tension * 10) / 10;
    needle.style.left = `${Math.min(100, value)}%`;
    tensionValue.value = `${value.toFixed(1)}%`;
    tensionValue.textContent = `${value.toFixed(1)}%`;
    gauge.setAttribute("aria-valuenow", String(Math.round(value)));
  }

  function openPanel() {
    panel.hidden = false;
    message.textContent = "";
    setStep(tensionComplete ? 2 : 1);
    updateGauge();
    closeButton.focus();
  }

  function closePanel() {
    stopWinding();
    panel.hidden = true;
    launcher?.focus();
  }

  function showCalibrationLauncher() {
    if (!roomName.textContent.includes("CALIBRATION BAY")) {
      launcher?.remove();
      launcher = null;
      if (!panel.hidden) closePanel();
      return;
    }

    if (launcher?.isConnected) return;

    launcher = document.createElement("button");
    launcher.type = "button";
    launcher.className = "hotspot calibration-launch";
    launcher.textContent = "CALIBRATION CONTROL";
    launcher.setAttribute("aria-label", "Open Tick-Tock calibration controls");
    launcher.addEventListener("click", openPanel);
    hotspots.append(launcher);
  }

  function ensureAudio() {
    if (audioContext) {
      if (audioContext.state === "suspended") audioContext.resume();
      return true;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      audioContext = new AudioContextClass();
      return true;
    } catch {
      return false;
    }
  }

  function playTick(frequency = 920, duration = 0.075, volume = 0.045) {
    if (!ensureAudio()) return;
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(50, frequency * 0.62),
      now + duration
    );
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  function playIntercomCrackle() {
    if (!ensureAudio()) return;
    const now = audioContext.currentTime;
    const length = Math.floor(audioContext.sampleRate * 0.65);
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.32));
    }
    const noise = audioContext.createBufferSource();
    noise.buffer = buffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1150;
    filter.Q.value = 0.8;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);
    noise.start(now);
  }

  function markTaskComplete(id) {
    const task = document.querySelector(`#${id}`);
    task?.classList.add("done", "is-complete");
  }

  function triggerForeshadowing() {
    sequenceComplete = true;
    figure.classList.add("is-awake");
    markTaskComplete("task-sync");
    message.textContent =
      "100% — Tick-Tock turns toward the glass. The intercom crackles: “Sub-Level Four…”";
    frequencyFeedback.textContent =
      "CALIBRATION COMPLETE · OBSERVATION TERMINAL SYNCHRONIZED";
    window.dispatchEvent(new CustomEvent("calibrationComplete"));
    playTick(1180, 0.07, 0.09);
    window.setTimeout(() => playTick(740, 0.11, 0.08), 145);
    window.setTimeout(playIntercomCrackle, 410);
  }

  function beginWinding(event) {
    if (tensionComplete || winding) return;
    event.preventDefault();
    ensureAudio();
    winding = true;
    lastFrameTime = performance.now();
    windButton.textContent = "RELEASE IN THE GREEN";
    try {
      windButton.setPointerCapture(event.pointerId);
    } catch {}
    animationFrame = requestAnimationFrame(updateWinding);
  }

  function updateWinding(now) {
    if (!winding) return;
    const elapsed = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;
    tension = Math.min(100, tension + elapsed * WIND_RATE);
    updateGauge();
    if (tension >= 100) {
      tension = 100;
      updateGauge();
      stopWinding();
      tensionFeedback.textContent = "OVER-WOUND. Reset the tension and try again.";
      windButton.textContent = "RESET SPRING";
      return;
    }
    animationFrame = requestAnimationFrame(updateWinding);
  }

  function stopWinding() {
    winding = false;
    cancelAnimationFrame(animationFrame);
  }

  function releaseLever() {
    if (!winding) return;
    stopWinding();
    if (tension >= 85 && tension <= 90) {
      tensionComplete = true;
      windButton.disabled = true;
      windButton.textContent = "SPRING SET";
      tensionFeedback.textContent = "TENSION HELD IN RANGE. Proceed to frequency alignment.";
      markTaskComplete("task-inspection");
      message.textContent = "Mainspring tension is stable.";
      playTick(680, 0.12, 0.06);
      setStep(2);
    } else if (tension > 90) {
      tensionFeedback.textContent = "Too much tension. Reset the spring and try again.";
      windButton.textContent = "RESET SPRING";
    } else {
      tensionFeedback.textContent = "Below the green zone. Reset and wind again.";
      windButton.textContent = "RESET SPRING";
    }
  }

  function resetSpring() {
    stopWinding();
    tension = 0;
    tensionComplete = false;
    windButton.disabled = false;
    windButton.textContent = "HOLD TO WIND";
    tensionFeedback.textContent = "Release between 85% and 90%.";
    updateGauge();
    setStep(1);
  }

  windButton.addEventListener("pointerdown", event => {
    if (tension >= 100 || (!winding && tension > 90)) {
      resetSpring();
      return;
    }
    beginWinding(event);
  });
  windButton.addEventListener("pointerup", releaseLever);
  windButton.addEventListener("pointercancel", releaseLever);
  window.addEventListener("pointerup", releaseLever);

  connectButton.addEventListener("click", () => {
    if (!tensionComplete) {
      frequencyFeedback.textContent = "Set the mainspring tension before connecting the terminal.";
      return;
    }
    vdeckConnected = true;
    waveScreen.hidden = false;
    connectButton.disabled = true;
    connectButton.textContent = "V-DECK PRONGS CONNECTED";
    frequencyFeedback.textContent = "LINK ESTABLISHED. Tune frequency and phase.";
    ensureAudio();
    updateAlignment();
  });

  function circularPhaseDistance(a, b) {
    const difference = Math.abs(a - b) % 360;
    return Math.min(difference, 360 - difference);
  }

  function createWavePath(frequency, phaseDegrees) {
    const points = [];
    const phase = phaseDegrees * Math.PI / 180;
    const cycles = 2.5 + (frequency - 40) / 40;
    for (let x = 0; x <= 400; x += 2) {
      const angle = (x / 400) * Math.PI * 2 * cycles + phase;
      const y = 60 - Math.sin(angle) * 35;
      points.push(`${x === 0 ? "M" : "L"}${x} ${y.toFixed(2)}`);
    }
    return points.join(" ");
  }

  function updateAlignment() {
    const frequency = Number(frequencyDial.value);
    const phase = Number(phaseDial.value);
    frequencyValue.value = `${frequency.toFixed(1)} Hz`;
    frequencyValue.textContent = `${frequency.toFixed(1)} Hz`;
    phaseValue.value = `${phase}°`;
    phaseValue.textContent = `${phase}°`;
    referenceWave.setAttribute("d", createWavePath(TARGET_FREQUENCY, TARGET_PHASE));
    playerWave.setAttribute("d", createWavePath(frequency, phase));

    const frequencyError = Math.abs(frequency - TARGET_FREQUENCY);
    const phaseError = circularPhaseDistance(phase, TARGET_PHASE);
    const frequencyScore = Math.max(0, 1 - frequencyError / 8);
    const phaseScore = Math.max(0, 1 - phaseError / 80);
    let alignment = Math.round(100 * Math.min(frequencyScore, phaseScore));
    const aligned = frequencyError <= 0.15 && phaseError <= 2;
    if (aligned) alignment = 100;
    alignmentValue.value = `${alignment}%`;
    alignmentValue.textContent = `${alignment}%`;

    if (!vdeckConnected) {
      frequencyFeedback.textContent = "Connect the V-Deck prongs to begin.";
    } else if (aligned && !sequenceComplete) {
      triggerForeshadowing();
    } else if (!sequenceComplete) {
      frequencyFeedback.textContent = alignment >= 85
        ? "Nearly aligned. Make the final fine adjustment."
        : "Adjust both dials until the traces overlap.";
    }
  }

  frequencyDial.addEventListener("input", updateAlignment);
  phaseDial.addEventListener("input", updateAlignment);
  closeButton.addEventListener("click", closePanel);
  panel.addEventListener("click", event => {
    if (event.target === panel) closePanel();
  });
  document.addEventListener("keydown", event => {
    if (!panel.hidden && event.key === "Escape") {
      event.stopPropagation();
      closePanel();
    }
  });
  window.addEventListener("calibrationOpen", openPanel);

  const observer = new MutationObserver(showCalibrationLauncher);
  observer.observe(roomName, { childList: true, characterData: true, subtree: true });
  observer.observe(hotspots, { childList: true });
  showCalibrationLauncher();
})();
