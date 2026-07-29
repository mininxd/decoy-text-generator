import decoy from "./decoy.js";
import decoyData from "./decoy.json";
import decoyFontUrl from "./fonts/decoy.ttf";
import "remixicon/fonts/remixicon.css";

// Extract all pairs from decoy.json
const pairs = Object.values(decoyData);
// Pick a random pair on load
const randomPair = pairs[Math.floor(Math.random() * pairs.length)];
const defaultHidden = randomPair[0];
const defaultDecoy = randomPair[1];

const inputHidden = document.getElementById("input-hidden");
const inputDecoy = document.getElementById("input-decoy");
const selectRatio = document.getElementById("select-ratio");
const selectFormat = document.getElementById("select-format");
const checkTransparent = document.getElementById("check-transparent");
const btnDownload = document.getElementById("btn-download");
const btnDownloadFont = document.getElementById("btn-download-font");

const btnToggleAdvanced = document.getElementById("btn-toggle-advanced");
const panelAdvanced = document.getElementById("panel-advanced");
const iconAdvancedArrow = document.getElementById("icon-advanced-arrow");
const sliderMinBreak = document.getElementById("slider-min-break");
const labelSliderVal = document.getElementById("label-slider-val");
const sliderBlurPower = document.getElementById("slider-blur-power");
const labelBlurVal = document.getElementById("label-blur-val");
const checkDisableBreak = document.getElementById("check-disable-break");

if (btnDownloadFont) {
  btnDownloadFont.href = decoyFontUrl;
}

if (btnToggleAdvanced && panelAdvanced && iconAdvancedArrow) {
  btnToggleAdvanced.addEventListener("click", () => {
    panelAdvanced.classList.toggle("hidden");
    panelAdvanced.classList.toggle("flex");
    iconAdvancedArrow.classList.toggle("rotate-180");
  });
}

// Auto-grow height of textareas based on content
function autoGrow(element) {
  if (!element) return;
  element.style.height = "auto";
  element.style.height = element.scrollHeight + "px";
}

function update() {
  const hiddenText = inputHidden && inputHidden.value ? inputHidden.value : defaultHidden;
  const decoyText = inputDecoy && inputDecoy.value ? inputDecoy.value : defaultDecoy;

  const disableBreak = checkDisableBreak && checkDisableBreak.checked;

  if (sliderMinBreak) {
    sliderMinBreak.disabled = disableBreak;
  }

  const minBreak = sliderMinBreak ? parseInt(sliderMinBreak.value, 10) : 5;
  const maxChars = disableBreak ? 999999 : minBreak;

  const blurPower = sliderBlurPower ? parseFloat(sliderBlurPower.value) : 2.8;

  decoy(hiddenText, decoyText, maxChars, 64, blurPower);
}

if (inputHidden && inputDecoy) {
  const handler = () => {
    autoGrow(inputHidden);
    autoGrow(inputDecoy);
    update();
  };
  inputHidden.addEventListener("input", handler);
  inputDecoy.addEventListener("input", handler);

  // Initial grow on load
  autoGrow(inputHidden);
  autoGrow(inputDecoy);
}

if (selectRatio) {
  selectRatio.addEventListener("change", update);
}

if (sliderMinBreak && labelSliderVal) {
  sliderMinBreak.addEventListener("input", () => {
    const val = sliderMinBreak.value;
    labelSliderVal.textContent = val === "5" ? `${val} (default)` : val;
    update();
  });
}

if (sliderBlurPower && labelBlurVal) {
  sliderBlurPower.addEventListener("input", () => {
    const val = parseFloat(sliderBlurPower.value).toFixed(1);
    labelBlurVal.textContent = val === "2.8" ? "2.8 (default)" : val;
    update();
  });
}

if (checkDisableBreak) {
  checkDisableBreak.addEventListener("change", update);
}

if (btnDownload) {
  btnDownload.addEventListener("click", () => {
    const svgElement = document.getElementById("decoy-svg");
    if (!svgElement) return;

    const ratio = selectRatio ? selectRatio.value : "1:1";
    const format = selectFormat ? selectFormat.value : "png";

    if (format === "svg") {
      const originalViewBox = svgElement.getAttribute("viewBox");
      const bgElement = document.getElementById("bg");
      const originalBgWidth = bgElement ? bgElement.getAttribute("width") : null;
      const originalBgHeight = bgElement ? bgElement.getAttribute("height") : null;

      const hiddenTextEl = document.getElementById("hidden-text");
      const decoyTextEl = document.getElementById("decoy-text");
      let maxWidth = 0;
      const tspans = hiddenTextEl ? hiddenTextEl.querySelectorAll("tspan") : [];
      tspans.forEach((tspan) => {
        const length = tspan.getComputedTextLength();
        if (length > maxWidth) maxWidth = length;
      });

      const fontSize = 64;
      const PADDING = 50;
      const LINE_HEIGHT = fontSize * 1.25;
      const N = tspans.length || 1;
      const baselineOffset = fontSize * 0.15625;

      const rawWidth = Math.max(maxWidth, 100) + PADDING * 2;
      const rawHeight = 200 * (fontSize / 64) + (N - 1) * LINE_HEIGHT;
      const rawCenterX = rawWidth / 2;
      const rawCenterY = rawHeight / 2;

      svgElement.setAttribute("viewBox", `0 0 ${rawWidth} ${rawHeight}`);
      if (bgElement) {
        bgElement.setAttribute("width", rawWidth);
        bgElement.setAttribute("height", rawHeight);
      }

      const origDecoyCoords = [];
      if (decoyTextEl) {
        decoyTextEl.querySelectorAll("tspan").forEach((tspan, index) => {
          origDecoyCoords.push({ x: tspan.getAttribute("x"), y: tspan.getAttribute("y") });
          const y = rawCenterY + (index - (N - 1) / 2) * LINE_HEIGHT + baselineOffset;
          tspan.setAttribute("x", rawCenterX);
          tspan.setAttribute("y", y);
        });
      }

      const origHiddenCoords = [];
      if (hiddenTextEl) {
        hiddenTextEl.querySelectorAll("tspan").forEach((tspan, index) => {
          origHiddenCoords.push({ x: tspan.getAttribute("x"), y: tspan.getAttribute("y") });
          const y = rawCenterY + (index - (N - 1) / 2) * LINE_HEIGHT + baselineOffset;
          tspan.setAttribute("x", rawCenterX);
          tspan.setAttribute("y", y);
        });
      }

      const isTransparent = checkTransparent && checkTransparent.checked;
      if (isTransparent && bgElement) {
        bgElement.setAttribute("fill", "none");
      }

      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgElement);

      if (isTransparent && bgElement) {
        bgElement.setAttribute("fill", "white");
      }

      if (originalViewBox) svgElement.setAttribute("viewBox", originalViewBox);
      if (bgElement && originalBgWidth) bgElement.setAttribute("width", originalBgWidth);
      if (bgElement && originalBgHeight) bgElement.setAttribute("height", originalBgHeight);

      if (decoyTextEl) {
        decoyTextEl.querySelectorAll("tspan").forEach((tspan, i) => {
          if (origDecoyCoords[i]) {
            tspan.setAttribute("x", origDecoyCoords[i].x);
            tspan.setAttribute("y", origDecoyCoords[i].y);
          }
        });
      }

      if (hiddenTextEl) {
        hiddenTextEl.querySelectorAll("tspan").forEach((tspan, i) => {
          if (origHiddenCoords[i]) {
            tspan.setAttribute("x", origHiddenCoords[i].x);
            tspan.setAttribute("y", origHiddenCoords[i].y);
          }
        });
      }

      const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
      const svgUrl = URL.createObjectURL(svgBlob);

      const link = document.createElement("a");
      const hiddenVal = inputHidden && inputHidden.value ? inputHidden.value : defaultHidden;
      const cleanFilename = hiddenVal.toLowerCase().replace(/\n/g, "_").replace(/[^a-z0-9_]+/g, "").substring(0, 20);
      const randomSuffix = Math.random().toString(36).substring(2, 7);

      link.download = `decoy_${cleanFilename}_${randomSuffix}.svg`;
      link.href = svgUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(svgUrl);
      return;
    }

    let targetWidth = 3840;
    let targetHeight = 3840;

    if (ratio.includes(":")) {
      const parts = ratio.split(":");
      const w = parseFloat(parts[0]);
      const h = parseFloat(parts[1]);
      if (w > 0 && h > 0) {
        if (w >= h) {
          targetWidth = 3840;
          targetHeight = Math.round(3840 * (h / w));
        } else {
          targetHeight = 3840;
          targetWidth = Math.round(3840 * (w / h));
        }
      }
    }

    // Disable button during rendering
    const originalText = btnDownload.innerHTML;
    btnDownload.disabled = true;
    btnDownload.innerHTML = '<i class="ri-loader-2-line animate-spin inline-block text-[16px]"></i> Loading...';

    // Serialize SVG to XML string
    const isTransparent = checkTransparent && checkTransparent.checked;
    const bgElement = document.getElementById("bg");
    if (isTransparent && bgElement) {
      bgElement.setAttribute("fill", "none");
    }

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);

    if (isTransparent && bgElement) {
      bgElement.setAttribute("fill", "white");
    }

    // Create blob URL for the SVG
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);

    // Create an Image to load the SVG
    const img = new Image();
    img.onload = () => {
      // Create canvas and context
      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");

      // Fill background with white if not transparent
      const isTransparent = checkTransparent && checkTransparent.checked;
      if (!isTransparent) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      } else {
        ctx.clearRect(0, 0, targetWidth, targetHeight);
      }

      // 7. Calculate centered source dimensions
      const viewBox = svgElement.getAttribute("viewBox").split(" ").map(Number);
      const svgW = viewBox[2];
      const svgH = viewBox[3];

      // Fit within 100% of canvas area (0% margin, completely centered)
      const margin = 1.0;
      const scaleX = (targetWidth * margin) / svgW;
      const scaleY = (targetHeight * margin) / svgH;
      const scale = Math.min(scaleX, scaleY);

      const drawW = svgW * scale;
      const drawH = svgH * scale;
      const drawX = (targetWidth - drawW) / 2;
      const drawY = (targetHeight - drawH) / 2;

      // 8. Draw the SVG image centered on canvas
      ctx.drawImage(img, drawX, drawY, drawW, drawH);

      // 9. Export to selected format
      const mimeType = format === "jpg" ? "image/jpeg" : "image/png";
      const quality = format === "jpg" ? 0.95 : undefined;
      const dataUrl = canvas.toDataURL(mimeType, quality);

      // 10. Trigger browser download
      const link = document.createElement("a");
      const hiddenVal = inputHidden && inputHidden.value ? inputHidden.value : defaultHidden;
      // Replace newlines with underscores in the filename
      const cleanFilename = hiddenVal.toLowerCase().replace(/\n/g, "_").replace(/[^a-z0-9_]+/g, "").substring(0, 20);
      const randomSuffix = Math.random().toString(36).substring(2, 7);

      link.download = `decoy_${cleanFilename}_${randomSuffix}.${format}`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up and restore button
      URL.revokeObjectURL(svgUrl);
      btnDownload.disabled = false;
      btnDownload.innerHTML = originalText;
    };

    img.onerror = (err) => {
      console.error("Failed to load SVG: ", err);
      URL.revokeObjectURL(svgUrl);
      btnDownload.disabled = false;
      btnDownload.innerHTML = originalText;
      alert("Failed to render image. Please try again.");
    };

    img.src = svgUrl;
  });
}

// Initial render
update();