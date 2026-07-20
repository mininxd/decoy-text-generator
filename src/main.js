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
const btnDownload = document.getElementById("btn-download");
const btnDownloadFont = document.getElementById("btn-download-font");

if (btnDownloadFont) {
  btnDownloadFont.href = decoyFontUrl;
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
  decoy(hiddenText, decoyText);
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

// Download action to render and download as JPG/PNG in 4K with 0% margin (fully filled and centered)
if (btnDownload) {
  btnDownload.addEventListener("click", () => {
    const svgElement = document.getElementById("decoy-svg");
    if (!svgElement) return;

    const ratio = selectRatio ? selectRatio.value : "1:1";
    const format = "png";

    // 1. Determine target 4K dimensions based on selected ratio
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

    // 2. Serialize SVG to XML string
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgElement);

    // 3. Create blob URL for the SVG
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);

    // 4. Create an Image to load the SVG
    const img = new Image();
    img.onload = () => {
      // 5. Create canvas and context
      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");

      // 6. Fill background with white
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetWidth, targetHeight);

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