(() => {
  "use strict";

  const MEDIAPIPE_VERSION = "1.0.1";
  const MEDIAPIPE_MODULE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/vision_bundle.mjs`;
  const MEDIAPIPE_WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
  const FACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

  const cameraButton = document.querySelector('[data-mode="camera"]');
  const scrollButton = document.querySelector('[data-mode="scroll"]');
  const modeStatus = document.querySelector("#modeStatus");
  const dialogBackdrop = document.querySelector("#cameraDialog");
  const dialogClose = document.querySelector("#cameraDialogClose");
  const cancelButton = document.querySelector("#cameraCancelButton");
  const enableButton = document.querySelector("#cameraEnableButton");
  const setupStatus = document.querySelector("#cameraSetupStatus");
  const deviceType = document.querySelector("#cameraDeviceType");
  const preview = document.querySelector("#cameraPreview");
  const video = document.querySelector("#gestureVideo");
  const feedback = document.querySelector("#gestureFeedback");
  const stopButton = document.querySelector("#cameraStopButton");

  if (!cameraButton || !dialogBackdrop || !video || !window.PORTFOLIO_NAV) return;

  const isMobile = matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  deviceType.textContent = isMobile ? "a mobile device" : "a desktop or laptop browser";

  let stream = null;
  let faceLandmarker = null;
  let animationFrame = 0;
  let active = false;
  let starting = false;
  let sessionToken = 0;
  let previousFocus = null;
  let lastVideoTime = -1;
  let lastInferenceTime = 0;
  let feedbackHoldUntil = 0;
  let globalCooldownUntil = 0;
  let calibrationStart = null;
  let calibrationSamples = 0;
  let calibrated = false;
  let calibrationSums = { blink: 0, brows: 0, smile: 0 };
  let baselines = { blink: 0.04, brows: 0.08, smile: 0.08 };
  let smoothed = { blink: 0, brows: 0, smile: 0 };

  const gestureRules = {
    blink: { label: "Blink", action: "Next project", holdFrames: 2, frames: 0, armed: false, threshold: .54, reset: .28 },
    brows: { label: "Eyebrows", action: "Previous project", holdFrames: 3, frames: 0, armed: false, threshold: .46, reset: .25 },
    smile: { label: "Smile", action: "Home", holdFrames: 4, frames: 0, armed: false, threshold: .58, reset: .33 }
  };

  function setSelectedMode(mode) {
    document.querySelectorAll(".mode-option").forEach((button) => {
      const selected = button.dataset.mode === mode;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function setCameraModeText(text) {
    const state = cameraButton.querySelector(".mode-state");
    if (state) state.textContent = text;
  }

  function openDialog() {
    if (active) {
      preview.hidden = false;
      feedback.textContent = "Camera gestures active · manual scroll also works";
      modeStatus.textContent = "Camera gestures are active. Manual scrolling remains available.";
      return;
    }

    previousFocus = document.activeElement;
    setupStatus.textContent = "";
    setupStatus.classList.remove("is-error");
    enableButton.disabled = false;
    enableButton.textContent = "Enable front camera";
    dialogBackdrop.hidden = false;
    setSelectedMode("camera");
    setCameraModeText("Ready to enable");
    requestAnimationFrame(() => dialogClose.focus());
  }

  function closeDialog({ restoreScrollMode = false } = {}) {
    dialogBackdrop.hidden = true;
    if (restoreScrollMode && !active) {
      setSelectedMode("scroll");
      setCameraModeText("Available · Try");
      modeStatus.textContent = "Scroll, swipe, or select Scroll to enter.";
    }
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }

  function permissionErrorMessage(error) {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      return "Camera access needs a supported browser and a secure HTTPS or localhost page.";
    }
    if (error?.name === "NotAllowedError") return "Camera permission was not granted. You can continue with normal scrolling.";
    if (error?.name === "NotFoundError") return "No front camera was found on this device.";
    if (error?.name === "NotReadableError") return "The camera is busy in another application. Close it there and try again.";
    return "The camera could not start. You can continue with normal scrolling.";
  }

  async function createLandmarker() {
    const imported = await import(MEDIAPIPE_MODULE);
    const vision = imported.default || imported;
    const { FaceLandmarker, FilesetResolver } = vision;
    if (!FaceLandmarker || !FilesetResolver) throw new Error("MediaPipe Face Landmarker could not be loaded.");

    const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM);
    const options = {
      baseOptions: { modelAssetPath: FACE_MODEL, delegate: "GPU" },
      runningMode: "VIDEO",
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: false,
      numFaces: 1,
      minFaceDetectionConfidence: .5,
      minFacePresenceConfidence: .5,
      minTrackingConfidence: .5
    };

    try {
      return await FaceLandmarker.createFromOptions(fileset, options);
    } catch (gpuError) {
      console.info("GPU face tracking unavailable; using the CPU fallback.", gpuError);
      delete options.baseOptions.delegate;
      return FaceLandmarker.createFromOptions(fileset, options);
    }
  }

  function resetCalibration() {
    calibrationStart = null;
    calibrationSamples = 0;
    calibrated = false;
    calibrationSums = { blink: 0, brows: 0, smile: 0 };
    smoothed = { blink: 0, brows: 0, smile: 0 };
    Object.values(gestureRules).forEach((rule) => {
      rule.frames = 0;
      rule.armed = false;
    });
  }

  function blendshapeScores(categories) {
    const values = Object.create(null);
    categories.forEach((category) => {
      values[category.categoryName] = category.score;
    });

    const blinkLeft = values.eyeBlinkLeft || 0;
    const blinkRight = values.eyeBlinkRight || 0;
    const browInner = values.browInnerUp || 0;
    const browOuter = ((values.browOuterUpLeft || 0) + (values.browOuterUpRight || 0)) / 2;
    const smileLeft = values.mouthSmileLeft || 0;
    const smileRight = values.mouthSmileRight || 0;

    return {
      blink: Math.min(blinkLeft, blinkRight),
      brows: Math.max(browInner, browOuter),
      smile: (smileLeft + smileRight) / 2
    };
  }

  function finishCalibration() {
    const divisor = Math.max(1, calibrationSamples);
    baselines = {
      blink: calibrationSums.blink / divisor,
      brows: calibrationSums.brows / divisor,
      smile: calibrationSums.smile / divisor
    };

    gestureRules.blink.threshold = Math.min(.78, Math.max(.5, baselines.blink + .34));
    gestureRules.blink.reset = Math.min(.38, baselines.blink + .15);
    gestureRules.brows.threshold = Math.min(.72, Math.max(.4, baselines.brows + .24));
    gestureRules.brows.reset = Math.min(.34, baselines.brows + .12);
    gestureRules.smile.threshold = Math.min(.78, Math.max(.5, baselines.smile + .3));
    gestureRules.smile.reset = Math.min(.42, baselines.smile + .16);

    Object.entries(gestureRules).forEach(([name, rule]) => {
      rule.armed = smoothed[name] < rule.reset;
      rule.frames = 0;
    });
    calibrated = true;
    feedback.textContent = "Ready · blink, raise eyebrows, or smile";
  }

  function navigateWithGesture(name, now) {
    const rule = gestureRules[name];
    globalCooldownUntil = now + 1550;
    feedbackHoldUntil = now + 1100;
    feedback.textContent = `${rule.label} detected · ${rule.action}`;
    preview.classList.add("is-triggered");
    setTimeout(() => preview.classList.remove("is-triggered"), 650);

    if (name === "blink") window.PORTFOLIO_NAV.next();
    else if (name === "brows") window.PORTFOLIO_NAV.previous();
    else if (name === "smile") window.PORTFOLIO_NAV.home();
  }

  function evaluateGestures(scores, now) {
    Object.keys(smoothed).forEach((name) => {
      smoothed[name] = smoothed[name] * .52 + scores[name] * .48;
    });

    if (!calibrated) {
      if (calibrationStart === null) calibrationStart = now;
      if (now - calibrationStart < 1500 || calibrationSamples < 10) {
        calibrationSamples += 1;
        Object.keys(calibrationSums).forEach((name) => { calibrationSums[name] += scores[name]; });
        const remaining = Math.max(0, 1.5 - (now - calibrationStart) / 1000);
        feedback.textContent = `Look naturally · calibrating ${remaining.toFixed(1)}s`;
        return;
      }
      finishCalibration();
    }

    const priority = ["smile", "blink", "brows"];
    for (const name of priority) {
      const rule = gestureRules[name];
      const score = smoothed[name];

      if (score < rule.reset) {
        rule.armed = true;
        rule.frames = 0;
      } else if (rule.armed && score >= rule.threshold) {
        rule.frames += 1;
      } else if (score < rule.threshold) {
        rule.frames = 0;
      }

      if (rule.armed && rule.frames >= rule.holdFrames && now >= globalCooldownUntil) {
        rule.armed = false;
        rule.frames = 0;
        navigateWithGesture(name, now);
        break;
      }
    }

    if (now >= feedbackHoldUntil) feedback.textContent = "Ready · blink, raise eyebrows, or smile";
  }

  function detectionLoop(now) {
    if (!active || !faceLandmarker) return;
    animationFrame = requestAnimationFrame(detectionLoop);

    const interval = isMobile ? 84 : 66;
    if (now - lastInferenceTime < interval || video.readyState < 2 || video.currentTime === lastVideoTime) return;
    lastInferenceTime = now;
    lastVideoTime = video.currentTime;

    try {
      const result = faceLandmarker.detectForVideo(video, now);
      const categories = result.faceBlendshapes?.[0]?.categories;
      if (!categories?.length) {
        preview.classList.remove("is-detecting");
        if (now >= feedbackHoldUntil) feedback.textContent = "No face detected · centre your face";
        return;
      }
      preview.classList.add("is-detecting");
      evaluateGestures(blendshapeScores(categories), now);
    } catch (error) {
      console.warn("A camera frame could not be analysed.", error);
    }
  }

  async function startCamera() {
    if (starting || active) return;
    starting = true;
    let startupStage = "permission";
    const token = ++sessionToken;
    setupStatus.classList.remove("is-error");
    setupStatus.textContent = "Waiting for camera permission…";
    enableButton.disabled = true;
    enableButton.textContent = "Starting…";

    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera API unavailable");
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: isMobile ? 24 : 30, max: 30 }
        }
      });
      if (token !== sessionToken) return;

      video.srcObject = stream;
      await video.play();
      active = true;
      preview.hidden = false;
      preview.classList.remove("is-triggered", "is-detecting");
      closeDialog();
      feedback.textContent = "Loading on-device gesture model…";
      modeStatus.textContent = "Camera gestures are active. Manual scrolling remains available.";
      setCameraModeText("Active · Face gestures");

      startupStage = "model";
      faceLandmarker = await createLandmarker();
      if (!active || token !== sessionToken) {
        faceLandmarker?.close?.();
        return;
      }

      resetCalibration();
      feedback.textContent = "Centre your face to calibrate";
      animationFrame = requestAnimationFrame(detectionLoop);
    } catch (error) {
      console.error("Camera gesture mode could not start.", error);
      stopCamera({ restoreScrollMode: false, quiet: true });
      dialogBackdrop.hidden = false;
      setupStatus.textContent = startupStage === "model"
        ? "The camera opened, but the gesture model could not load. Check your internet connection and try again."
        : permissionErrorMessage(error);
      setupStatus.classList.add("is-error");
      enableButton.disabled = false;
      enableButton.textContent = "Try again";
    } finally {
      starting = false;
    }
  }

  function stopCamera({ restoreScrollMode = true, quiet = false } = {}) {
    sessionToken += 1;
    active = false;
    starting = false;
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.pause();
    video.srcObject = null;
    faceLandmarker?.close?.();
    faceLandmarker = null;
    preview.hidden = true;
    preview.classList.remove("is-triggered", "is-detecting");
    resetCalibration();
    setCameraModeText("Available · Try");
    if (restoreScrollMode) setSelectedMode("scroll");
    if (!quiet) modeStatus.textContent = "Camera stopped. Scroll and swipe navigation remain available.";
  }

  cameraButton.addEventListener("click", openDialog);
  enableButton.addEventListener("click", startCamera);
  dialogClose.addEventListener("click", () => closeDialog({ restoreScrollMode: true }));
  cancelButton.addEventListener("click", () => closeDialog({ restoreScrollMode: true }));
  stopButton.addEventListener("click", () => stopCamera());

  dialogBackdrop.addEventListener("click", (event) => {
    if (event.target === dialogBackdrop) closeDialog({ restoreScrollMode: true });
  });
  dialogBackdrop.addEventListener("wheel", (event) => event.stopPropagation());
  dialogBackdrop.addEventListener("touchmove", (event) => event.stopPropagation());

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dialogBackdrop.hidden) closeDialog({ restoreScrollMode: true });
  });

  addEventListener("portfolio:mode-selected", (event) => {
    if (event.detail?.mode === "camera") return;
    if (!dialogBackdrop.hidden) dialogBackdrop.hidden = true;
    if (active || starting) stopCamera({ restoreScrollMode: false, quiet: true });
  });

  addEventListener("pagehide", () => stopCamera({ restoreScrollMode: false, quiet: true }));
})();
