export default function decoy(text1, text2, maxChars = 30, fontSize = 64) {
  let hidden = text1.toUpperCase().trim().replace(/[ \t\r]+/g, " ");
  let decoy = text2.toUpperCase().trim().replace(/[ \t\r]+/g, " ");

  if (!hidden) hidden = " ";
  if (!decoy) decoy = " ";

  function randomChar() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    return chars[Math.floor(Math.random() * chars.length)];
  }

  function buildDecoy(hidden, decoy) {
    const source = decoy.replace(/\s/g, "");

    let index = 0;
    let result = "";

    for (const ch of hidden) {
      if (ch === " ") {
        result += " ";
      } else if (index < source.length) {
        result += source[index++];
      } else {
        result += randomChar();
      }
    }

    return result;
  }

  // Wrap text supporting explicit newlines (\n)
  function wrapText(text, maxChars) {
    const explicitLines = text.split("\n");
    const finalLines = [];

    for (const line of explicitLines) {
      if (line.trim() === "") {
        finalLines.push(" ");
        continue;
      }
      const words = line.split(" ");
      let currentLine = "";

      for (const word of words) {
        if (!word) continue;
        if (word.length > maxChars) {
          if (currentLine) {
            finalLines.push(currentLine);
            currentLine = "";
          }
          let temp = word;
          while (temp.length > maxChars) {
            finalLines.push(temp.substring(0, maxChars));
            temp = temp.substring(maxChars);
          }
          currentLine = temp;
        } else if (currentLine.length + word.length + (currentLine ? 1 : 0) <= maxChars) {
          currentLine += (currentLine ? " " : "") + word;
        } else {
          finalLines.push(currentLine);
          currentLine = word;
        }
      }
      if (currentLine) {
        finalLines.push(currentLine);
      }
    }
    return finalLines;
  }

  // Calculate dynamic maxChars: use the max of the longest word length or 10
  let calculatedMaxChars = maxChars;
  if (maxChars === 30) {
    const words = hidden.split(/[\s\n]+/);
    let maxWordLength = 0;
    for (const w of words) {
      if (w.length > maxWordLength) {
        maxWordLength = w.length;
      }
    }
    calculatedMaxChars = Math.max(maxWordLength, 10);
  }

  const hiddenLines = wrapText(hidden, calculatedMaxChars);
  const joinedHidden = hiddenLines.join(" ");
  const fullDecoy = buildDecoy(joinedHidden, decoy);

  let startIndex = 0;
  const decoyLines = [];
  for (const hLine of hiddenLines) {
    const dLine = fullDecoy.substring(startIndex, startIndex + hLine.length);
    decoyLines.push(dLine);
    startIndex += hLine.length + 1;
  }

  const svg = document.getElementById("decoy-svg");
  const bg = document.getElementById("bg");
  const decoyText = document.getElementById("decoy-text");
  const hiddenText = document.getElementById("hidden-text");
  const textGroup = document.getElementById("text-group");

  // Adjust font size using both attribute and inline style to guarantee override
  if (textGroup) {
    textGroup.setAttribute("font-size", fontSize);
    textGroup.style.fontSize = `${fontSize}px`;
  }
  if (decoyText) {
    decoyText.setAttribute("font-size", fontSize);
    decoyText.style.fontSize = `${fontSize}px`;
  }
  if (hiddenText) {
    hiddenText.setAttribute("font-size", fontSize);
    hiddenText.style.fontSize = `${fontSize}px`;
  }

  // Proportionally scale blur standard deviation
  const blurElement = svg ? svg.querySelector("#feGaussianBlur, feGaussianBlur") : null;
  if (blurElement) {
    const baseBlur = 2.85;
    const scaledBlur = baseBlur * (fontSize / 64);
    blurElement.setAttribute("stdDeviation", scaledBlur.toFixed(2));
  }

  // Proportionally scale outlines stroke-widths
  if (textGroup) {
    const useElements = textGroup.querySelectorAll("use");
    const baseStrokes = [7, 6, 2.7, 1.9];
    useElements.forEach((use, i) => {
      if (i < baseStrokes.length) {
        const scaledStroke = baseStrokes[i] * (fontSize / 64);
        use.setAttribute("stroke-width", scaledStroke.toFixed(2));
      }
    });
  }

  function updateTextLines(element, lines) {
    if (!element) return;
    element.innerHTML = "";
    lines.forEach((line) => {
      const tspan = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
      tspan.textContent = line;
      tspan.setAttribute("x", "0");
      tspan.setAttribute("y", "0");
      element.appendChild(tspan);
    });
  }

  updateTextLines(decoyText, decoyLines);
  updateTextLines(hiddenText, hiddenLines);

  requestAnimationFrame(() => {
    let maxWidth = 0;
    const tspans = hiddenText ? hiddenText.querySelectorAll("tspan") : [];
    tspans.forEach((tspan) => {
      const length = tspan.getComputedTextLength();
      if (length > maxWidth) {
        maxWidth = length;
      }
    });

    const PADDING = 45;
    const LINE_HEIGHT = fontSize * 1.25;
    const N = hiddenLines.length;
    const baselineOffset = fontSize * 0.15625;

    // Get selected aspect ratio from the DOM dropdown
    const selectRatio = document.getElementById("select-ratio");
    const ratioVal = selectRatio ? selectRatio.value : "1:1";
    let targetRatio = 1.0;
    if (ratioVal.includes(":")) {
      const parts = ratioVal.split(":");
      const w = parseFloat(parts[0]);
      const h = parseFloat(parts[1]);
      if (w > 0 && h > 0) {
        targetRatio = w / h;
      }
    }

    const textWidth = Math.max(maxWidth, 100) + PADDING * 2;
    // Scale base height and extra line-break height with font size
    const baseHeight = 200 * (fontSize / 64);
    const textHeight = baseHeight + (N - 1) * LINE_HEIGHT;

    let viewWidth = textWidth;
    let viewHeight = textHeight;

    // Adjust preview bounding box to match selected aspect ratio (letterboxing/pillarboxing)
    if (textWidth / textHeight > targetRatio) {
      viewHeight = textWidth / targetRatio;
    } else {
      viewWidth = textHeight * targetRatio;
    }

    if (svg) {
      svg.setAttribute("viewBox", `0 0 ${viewWidth} ${viewHeight}`);
      // Keep physical inline preview size fixed to the aspect ratio settings (no jumps when typing)
      svg.style.width = "100%";
      svg.style.maxWidth = "480px";
      svg.style.aspectRatio = ratioVal === "16:9" ? "16/9" : (ratioVal === "4:3" ? "4/3" : "1/1");
      svg.style.height = "auto";
    }
    if (bg) {
      bg.setAttribute("width", viewWidth);
      bg.setAttribute("height", viewHeight);
      bg.setAttribute("fill", "#fff");
    }

    const center = viewWidth / 2;
    const centerY = viewHeight / 2;

    if (decoyText) {
      const decoyTspans = decoyText.querySelectorAll("tspan");
      decoyTspans.forEach((tspan, index) => {
        const y = centerY + (index - (N - 1) / 2) * LINE_HEIGHT + baselineOffset;
        tspan.setAttribute("x", center);
        tspan.setAttribute("y", y);
      });
    }

    if (hiddenText) {
      const hiddenTspans = hiddenText.querySelectorAll("tspan");
      hiddenTspans.forEach((tspan, index) => {
        const y = centerY + (index - (N - 1) / 2) * LINE_HEIGHT + baselineOffset;
        tspan.setAttribute("x", center);
        tspan.setAttribute("y", y);
      });
    }
  });
}
