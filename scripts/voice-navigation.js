(() => {
  "use strict";

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const voiceButton = document.querySelector('[data-mode="voice"]');
  const modeStatus = document.querySelector("#modeStatus");
  const dialogBackdrop = document.querySelector("#voiceDialog");
  const dialogClose = document.querySelector("#voiceDialogClose");
  const cancelButton = document.querySelector("#voiceCancelButton");
  const enableButton = document.querySelector("#voiceEnableButton");
  const setupStatus = document.querySelector("#voiceSetupStatus");
  const deviceType = document.querySelector("#voiceDeviceType");
  const preview = document.querySelector("#voicePreview");
  const canvas = document.querySelector("#voiceVisualizer");
  const commandFeedback = document.querySelector("#voiceCommandFeedback");
  const transcriptFeedback = document.querySelector("#voiceTranscript");
  const stopButton = document.querySelector("#voiceStopButton");
  const narrationButton = document.querySelector("#narrationButton");

  if (!voiceButton || !dialogBackdrop || !canvas || !window.PORTFOLIO_NAV) return;

  const isMobile = matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  deviceType.textContent = isMobile ? "a mobile device" : "a desktop or laptop browser";

  const context = canvas.getContext("2d");
  let stream = null;
  let audioContext = null;
  let analyser = null;
  let sourceNode = null;
  let frequencyData = null;
  let waveformData = null;
  let recognition = null;
  let recognitionRunning = false;
  let visualizerFrame = 0;
  let recognitionRestartTimer = 0;
  let feedbackResetTimer = 0;
  let active = false;
  let starting = false;
  let sessionToken = 0;
  let previousFocus = null;
  let commandCooldownUntil = 0;
  let narrationPreviouslyDisabled = false;
  let recognitionMode = "online";
  let useDirectAudioTrack = true;

  function setSelectedMode(mode) {
    document.querySelectorAll(".mode-option").forEach((button) => {
      const selected = button.dataset.mode === mode;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function setVoiceModeText(text) {
    const state = voiceButton.querySelector(".mode-state");
    if (state) state.textContent = text;
  }

  function openDialog() {
    if (active) {
      preview.hidden = false;
      commandFeedback.textContent = "Listening · say Next, Back, or Home";
      modeStatus.textContent = "Voice commands are active. Manual scrolling remains available.";
      return;
    }

    previousFocus = document.activeElement;
    setupStatus.textContent = "";
    setupStatus.classList.remove("is-error");
    dialogBackdrop.hidden = false;
    setSelectedMode("voice");
    setVoiceModeText("Ready to enable");

    if (!SpeechRecognition) {
      enableButton.disabled = true;
      setupStatus.textContent = "Voice recognition is unavailable in this browser. Try a current Chrome, Edge, or Safari browser, or continue by scrolling.";
      setupStatus.classList.add("is-error");
    } else {
      enableButton.disabled = false;
      enableButton.textContent = "Enable microphone";
    }
    requestAnimationFrame(() => dialogClose.focus());
  }

  function closeDialog({ restoreScrollMode = false } = {}) {
    dialogBackdrop.hidden = true;
    if (restoreScrollMode && !active) {
      setSelectedMode("scroll");
      setVoiceModeText("Available · Try");
      modeStatus.textContent = "Scroll, swipe, or select Scroll to enter.";
    }
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }

  function permissionErrorMessage(error) {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      return "Microphone access needs a supported browser and a secure HTTPS or localhost page.";
    }
    if (error?.name === "NotAllowedError") return "Microphone permission was not granted. You can continue with normal scrolling.";
    if (error?.name === "NotFoundError") return "No microphone was found on this device.";
    if (error?.name === "NotReadableError") return "The microphone is busy in another application. Close it there and try again.";
    return "The microphone could not start. You can continue with normal scrolling.";
  }

  function drawVisualizer() {
    if (!active || !analyser) return;
    visualizerFrame = requestAnimationFrame(drawVisualizer);
    analyser.getByteFrequencyData(frequencyData);
    analyser.getByteTimeDomainData(waveformData);

    const width = canvas.width;
    const height = canvas.height;
    const background = context.createRadialGradient(width * .5, height * .5, 10, width * .5, height * .5, width * .7);
    background.addColorStop(0, "#171130");
    background.addColorStop(1, "#05050f");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    const bars = 54;
    const gap = 4;
    const barWidth = (width - gap * (bars - 1)) / bars;
    for (let index = 0; index < bars; index += 1) {
      const dataIndex = Math.floor(index / bars * frequencyData.length * .68);
      const strength = frequencyData[dataIndex] / 255;
      const barHeight = Math.max(3, strength * height * .62);
      const x = index * (barWidth + gap);
      const y = (height - barHeight) / 2;
      const gradient = context.createLinearGradient(0, y, 0, y + barHeight);
      gradient.addColorStop(0, `rgba(110,231,255,${.35 + strength * .65})`);
      gradient.addColorStop(.52, `rgba(255,142,199,${.42 + strength * .58})`);
      gradient.addColorStop(1, `rgba(255,207,112,${.3 + strength * .64})`);
      context.fillStyle = gradient;
      context.fillRect(x, y, Math.max(1, barWidth), barHeight);
    }

    context.beginPath();
    context.lineWidth = 2.5;
    context.strokeStyle = "rgba(255,255,255,.78)";
    const slice = width / waveformData.length;
    waveformData.forEach((value, index) => {
      const x = index * slice;
      const y = value / 255 * height;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.stroke();
  }

  function normalizeTranscript(text) {
    return text.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  }

  function commandFromTranscript(text) {
    const words = normalizeTranscript(text).split(" ");
    return ["next", "back", "home"].find((command) => words.includes(command)) || null;
  }

  function triggerCommand(command) {
    const now = performance.now();
    if (now < commandCooldownUntil) return;
    commandCooldownUntil = now + 1450;
    const actionLabels = { next: "Next project", back: "Previous project", home: "Home" };
    commandFeedback.textContent = `${command[0].toUpperCase()}${command.slice(1)} detected · ${actionLabels[command]}`;
    preview.classList.add("is-triggered");
    clearTimeout(feedbackResetTimer);
    feedbackResetTimer = setTimeout(() => {
      preview.classList.remove("is-triggered");
      if (active) commandFeedback.textContent = "Listening · say Next, Back, or Home";
    }, 1100);

    if (command === "next") window.PORTFOLIO_NAV.next();
    else if (command === "back") window.PORTFOLIO_NAV.previous();
    else if (command === "home") window.PORTFOLIO_NAV.home();
  }

  async function chooseRecognitionMode(token) {
    recognitionMode = "online";
    if (typeof SpeechRecognition?.available !== "function") {
      commandFeedback.textContent = "Connecting to browser speech service…";
      return;
    }

    try {
      commandFeedback.textContent = "Checking on-device English recognition…";
      const availability = await SpeechRecognition.available({
        langs: ["en-US"],
        processLocally: true
      });
      if (token !== sessionToken || !active) return;

      if (availability === "available") {
        recognitionMode = "on-device";
        commandFeedback.textContent = "On-device recognizer ready";
        return;
      }

      if (availability === "downloadable" || availability === "downloading") {
        commandFeedback.textContent = "Downloading the browser's English speech model…";
        const installed = await SpeechRecognition.install({
          langs: ["en-US"],
          processLocally: true
        });
        if (token !== sessionToken || !active) return;
        if (installed) {
          recognitionMode = "on-device";
          commandFeedback.textContent = "On-device recognizer installed";
          return;
        }
      }
    } catch (error) {
      console.info("On-device speech recognition is unavailable; using the browser service.", error);
    }

    commandFeedback.textContent = "Connecting to browser speech service…";
  }

  function startRecognition() {
    if (!active || recognitionRunning || !SpeechRecognition) return;
    clearTimeout(recognitionRestartTimer);

    recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;
    if ("processLocally" in recognition) recognition.processLocally = recognitionMode === "on-device";

    if ("phrases" in recognition && window.SpeechRecognitionPhrase) {
      try {
        recognition.phrases = ["next", "back", "home"].map(
          (phrase) => new SpeechRecognitionPhrase(phrase, 6)
        );
      } catch (error) {
        console.info("Contextual command hints are unavailable in this browser.", error);
      }
    }

    recognition.onstart = () => {
      recognitionRunning = true;
      preview.classList.add("is-listening");
      const engine = recognitionMode === "on-device" ? "On-device" : "Browser service";
      commandFeedback.textContent = `${engine} listening · say Next, Back, or Home`;
      transcriptFeedback.textContent = useDirectAudioTrack ? "Recognizer connected to the visualized microphone" : "Recognizer using the browser microphone";
    };

    recognition.onaudiostart = () => {
      if (active) transcriptFeedback.textContent = "Microphone connected · waiting for a command";
    };

    recognition.onsoundstart = () => {
      if (active) transcriptFeedback.textContent = "Sound detected";
    };

    recognition.onspeechstart = () => {
      if (active) commandFeedback.textContent = "Hearing speech…";
    };

    recognition.onresult = (event) => {
      let visibleTranscript = "";
      let detectedCommand = null;

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const bestText = result[0]?.transcript?.trim() || "";
        if (bestText) visibleTranscript = bestText;
        for (let alternativeIndex = 0; alternativeIndex < result.length; alternativeIndex += 1) {
          detectedCommand ||= commandFromTranscript(result[alternativeIndex].transcript || "");
        }
      }

      if (visibleTranscript) transcriptFeedback.textContent = `Heard: “${visibleTranscript}”`;
      if (detectedCommand) triggerCommand(detectedCommand);
      else if (visibleTranscript) commandFeedback.textContent = "Speech heard · say only Next, Back, or Home";
    };

    recognition.onnomatch = () => {
      commandFeedback.textContent = "Speech heard, but no command matched";
      transcriptFeedback.textContent = "Try saying one word clearly";
    };

    recognition.onerror = (event) => {
      if (!active || event.error === "aborted") return;
      console.warn(`Speech recognition error: ${event.error}`, event);
      if (event.error === "audio-capture" && useDirectAudioTrack) {
        useDirectAudioTrack = false;
        commandFeedback.textContent = "Switching to the browser microphone input…";
        transcriptFeedback.textContent = "Direct audio-track recognition was unavailable";
        return;
      }
      if (event.error === "not-allowed" || event.error === "service-not-allowed" || event.error === "audio-capture") {
        failVoiceMode("Speech recognition could not access the microphone. Check your browser permission and try again.");
        return;
      }
      if (event.error === "language-not-supported") {
        if (recognitionMode === "on-device") {
          recognitionMode = "online";
          commandFeedback.textContent = "Local English model unavailable · switching online";
        } else {
          commandFeedback.textContent = "English recognition is unavailable in this browser";
        }
      } else if (event.error === "network") {
        commandFeedback.textContent = "Speech service network error · restarting";
        transcriptFeedback.textContent = "Check that the browser can access its speech service";
      } else if (event.error === "no-speech") {
        commandFeedback.textContent = "No command heard · try speaking closer to the microphone";
      } else {
        commandFeedback.textContent = "Recognition paused · restarting";
        transcriptFeedback.textContent = `Recognizer status: ${event.error}`;
      }
    };

    recognition.onend = () => {
      recognitionRunning = false;
      preview.classList.remove("is-listening");
      if (active) {
        recognitionRestartTimer = setTimeout(startRecognition, 420);
      }
    };

    try {
      const audioTrack = stream?.getAudioTracks?.()[0];
      if (useDirectAudioTrack && audioTrack?.readyState === "live") recognition.start(audioTrack);
      else recognition.start();
    } catch (error) {
      if (useDirectAudioTrack) {
        console.info("This browser does not accept a direct microphone track; using its default input.", error);
        useDirectAudioTrack = false;
        try {
          recognition.start();
          return;
        } catch (fallbackError) {
          console.warn("Speech recognition is not ready yet; retrying.", fallbackError);
        }
      } else {
        console.warn("Speech recognition is not ready yet; retrying.", error);
      }
      recognitionRunning = false;
      if (active) recognitionRestartTimer = setTimeout(startRecognition, 700);
    }
  }

  async function prepareAudioVisualizer() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error("Web Audio is not supported by this browser.");
    audioContext = new AudioContext();
    await audioContext.resume();
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = .78;
    analyser.minDecibels = -90;
    analyser.maxDecibels = -18;
    sourceNode = audioContext.createMediaStreamSource(stream);
    sourceNode.connect(analyser);
    frequencyData = new Uint8Array(analyser.frequencyBinCount);
    waveformData = new Uint8Array(analyser.fftSize);
  }

  async function startVoiceMode() {
    if (starting || active || !SpeechRecognition) return;
    starting = true;
    const token = ++sessionToken;
    setupStatus.classList.remove("is-error");
    setupStatus.textContent = "Waiting for microphone permission…";
    enableButton.disabled = true;
    enableButton.textContent = "Starting…";

    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone API unavailable");
      window.PORTFOLIO_NARRATION?.disable?.();
      narrationPreviouslyDisabled = narrationButton?.disabled || false;
      if (narrationButton) {
        narrationButton.disabled = true;
        narrationButton.title = "Narration is paused while voice navigation is listening";
      }

      stream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1
        }
      });
      if (token !== sessionToken) return;

      await prepareAudioVisualizer();
      active = true;
      preview.hidden = false;
      closeDialog();
      setVoiceModeText("Active · 3 commands");
      modeStatus.textContent = "Voice commands are active. Manual scrolling remains available.";
      commandFeedback.textContent = "Listening · say Next, Back, or Home";
      transcriptFeedback.textContent = "Waiting for speech";
      drawVisualizer();
      useDirectAudioTrack = true;
      await chooseRecognitionMode(token);
      if (token !== sessionToken || !active) return;
      startRecognition();
    } catch (error) {
      console.error("Voice navigation could not start.", error);
      stopVoiceMode({ restoreScrollMode: false, quiet: true });
      dialogBackdrop.hidden = false;
      setupStatus.textContent = permissionErrorMessage(error);
      setupStatus.classList.add("is-error");
      enableButton.disabled = false;
      enableButton.textContent = "Try again";
    } finally {
      starting = false;
    }
  }

  function failVoiceMode(message) {
    stopVoiceMode({ restoreScrollMode: false, quiet: true });
    dialogBackdrop.hidden = false;
    setupStatus.textContent = message;
    setupStatus.classList.add("is-error");
    enableButton.disabled = false;
    enableButton.textContent = "Try again";
  }

  function stopVoiceMode({ restoreScrollMode = true, quiet = false } = {}) {
    sessionToken += 1;
    active = false;
    starting = false;
    clearTimeout(recognitionRestartTimer);
    clearTimeout(feedbackResetTimer);
    cancelAnimationFrame(visualizerFrame);
    visualizerFrame = 0;

    if (recognition) {
      recognition.onend = null;
      try { recognition.abort(); } catch { /* recognition may already be stopped */ }
    }
    recognition = null;
    recognitionRunning = false;

    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    sourceNode?.disconnect();
    sourceNode = null;
    analyser = null;
    frequencyData = null;
    waveformData = null;
    audioContext?.close?.();
    audioContext = null;

    preview.hidden = true;
    preview.classList.remove("is-listening", "is-triggered");
    setVoiceModeText("Available · Try");
    if (restoreScrollMode) setSelectedMode("scroll");
    if (narrationButton && !narrationPreviouslyDisabled) {
      narrationButton.disabled = false;
      narrationButton.title = "";
    }
    if (!quiet) modeStatus.textContent = "Microphone stopped. Scroll and swipe navigation remain available.";
  }

  voiceButton.addEventListener("click", openDialog);
  enableButton.addEventListener("click", startVoiceMode);
  dialogClose.addEventListener("click", () => closeDialog({ restoreScrollMode: true }));
  cancelButton.addEventListener("click", () => closeDialog({ restoreScrollMode: true }));
  stopButton.addEventListener("click", () => stopVoiceMode());

  dialogBackdrop.addEventListener("click", (event) => {
    if (event.target === dialogBackdrop) closeDialog({ restoreScrollMode: true });
  });
  dialogBackdrop.addEventListener("wheel", (event) => event.stopPropagation());
  dialogBackdrop.addEventListener("touchmove", (event) => event.stopPropagation());

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dialogBackdrop.hidden) closeDialog({ restoreScrollMode: true });
  });

  addEventListener("portfolio:mode-selected", (event) => {
    if (event.detail?.mode === "voice") return;
    if (!dialogBackdrop.hidden) dialogBackdrop.hidden = true;
    if (active || starting) stopVoiceMode({ restoreScrollMode: false, quiet: true });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (active || starting)) stopVoiceMode({ restoreScrollMode: true, quiet: true });
  });
  addEventListener("pagehide", () => stopVoiceMode({ restoreScrollMode: false, quiet: true }));

  window.PORTFOLIO_VOICE = {
    stop: () => stopVoiceMode(),
    isActive: () => active
  };
})();
