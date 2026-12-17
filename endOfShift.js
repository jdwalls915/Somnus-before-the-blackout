(() => {
  "use strict";

  const SAVE_KEY = "somnus_save_data";
  const roomName = document.querySelector("#room-name");
  const hotspots = document.querySelector("#hotspots");
  const checklistItems = document.querySelector("#checklist-items");
  const inspectionText = document.querySelector("#inspection-text");
  const dialogue = document.querySelector("#end-shift-dialogue");
  const dialogueLine = document.querySelector("#end-shift-line");
  const fade = document.querySelector("#end-shift-fade");
  const titleCard = document.querySelector("#night-two-card");

  if (!roomName || !hotspots || !checklistItems || !dialogue || !fade || !titleCard) {
    console.warn("End-of-shift sequence needs the Night One scene and checklist elements.");
    return;
  }

  const dialogueLines = [
    "Leo, this is Elena. Thank you for stabilizing Tick-Tock. You did good work tonight.",
    "Get some rest. Tomorrow you're assigned to Sub-Level 2—the Kilowatt foundry.",
    "I'll see you on shift. Rostova out."
  ];

  let sequenceStarted = false;
  let dialogueTimer = 0;
  let terminal = null;

  function allTasksComplete() {
    const tasks = [...checklistItems.querySelectorAll("li")];
    return tasks.length === 3 && tasks.every(task => task.classList.contains("is-complete"));
  }

  function isJuniorTechStation() {
    return roomName.textContent.includes("JUNIOR TECH STATION");
  }

  function addClockOutHotspot() {
    if (!allTasksComplete() || !isJuniorTechStation() || sequenceStarted) {
      terminal?.remove();
      terminal = null;
      return;
    }

    if (terminal?.isConnected) return;

    terminal = document.createElement("button");
    terminal.type = "button";
    terminal.className = "hotspot clock-out-terminal";
    terminal.textContent = "CLOCK-OUT PUNCH TERMINAL";
    terminal.setAttribute("aria-label", "Clock out and end Night One");
    terminal.style.left = "39%";
    terminal.style.top = "66%";
    terminal.style.width = "23%";
    terminal.addEventListener("click", beginEndShift);
    hotspots.append(terminal);
  }

  function saveNightTwo() {
    let save = {};

    try {
      const existing = localStorage.getItem(SAVE_KEY);
      if (existing) {
        const parsed = JSON.parse(existing);
        if (parsed && typeof parsed === "object") save = parsed;
      }

      localStorage.setItem(SAVE_KEY, JSON.stringify({
        ...save,
        night: 2,
        blueCardUnlocked: true,
        updatedAt: new Date().toISOString()
      }));

      return true;
    } catch (error) {
      console.error("Could not save Night Two progress.", error);
      if (inspectionText) {
        inspectionText.textContent =
          "The clock-out terminal cannot write the save data. Check browser storage and try again.";
      }
      return false;
    }
  }

  function beginEndShift() {
    if (sequenceStarted || !allTasksComplete()) return;
    sequenceStarted = true;
    terminal?.remove();

    dialogue.hidden = false;
    let lineIndex = 0;

    function showNextLine() {
      if (lineIndex < dialogueLines.length) {
        dialogueLine.textContent = dialogueLines[lineIndex];
        lineIndex += 1;
        dialogueTimer = window.setTimeout(showNextLine, 2700);
        return;
      }

      if (!saveNightTwo()) {
        dialogue.hidden = true;
        sequenceStarted = false;
        addClockOutHotspot();
        return;
      }

      dialogue.hidden = true;
      fade.classList.add("is-active");

      window.setTimeout(() => {
        titleCard.hidden = false;
        window.dispatchEvent(new CustomEvent("nightComplete", {
          detail: {
            night: 2,
            blueCardUnlocked: true,
            title: "MAY 28, 1994 — NIGHT 2: HIGH VOLTAGE"
          }
        }));
      }, 1300);
    }

    showNextLine();
  }

  const observer = new MutationObserver(addClockOutHotspot);
  observer.observe(checklistItems, { childList: true, subtree: true, attributes: true });
  observer.observe(roomName, { childList: true, characterData: true, subtree: true });
  observer.observe(hotspots, { childList: true });

  addClockOutHotspot();

  window.addEventListener("beforeunload", () => window.clearTimeout(dialogueTimer));
})();
