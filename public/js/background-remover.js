
(() => {
  "use strict";

  const app = document.getElementById("toolApp");
  if (!app) return;

  app.innerHTML = `
    <style>
      .br-wrap{max-width:760px;margin:0 auto;padding:20px;
        background:#fff;border:1px solid var(--line);border-radius:18px;
        box-shadow:0 14px 40px #163d7610;text-align:center}
      .br-upload{display:block;padding:28px 15px;text-align:center;
        border:2px dashed #a9bde0;border-radius:13px;background:#f7faff;
        cursor:pointer}
      .br-upload input{display:none}
      .br-btn{border:0;border-radius:9px;padding:13px 20px;
        background:#155eef;color:#fff;font-weight:600;cursor:pointer}
      .br-btn:disabled{opacity:.5;cursor:not-allowed}
      .br-muted{color:#64748b;font-size:14px}
      .br-progress{height:9px;background:#e8edf5;border-radius:20px;
        overflow:hidden;margin:14px 0}
      .br-progress div{height:100%;width:0;background:#155eef;
        transition:width .3s}
      .br-grid{display:grid;grid-template-columns:1fr 1fr;
        gap:12px;margin-top:20px}
      .br-grid img{width:100%;max-height:300px;object-fit:contain;
        background-color:#f1f5f9;
        background-image:linear-gradient(45deg,#ddd 25%,transparent 25%),
        linear-gradient(-45deg,#ddd 25%,transparent 25%),
        linear-gradient(45deg,transparent 75%,#ddd 75%),
        linear-gradient(-45deg,transparent 75%,#ddd 75%);
        background-size:20px 20px;background-position:0 0,0 10px,10px -10px,-10px 0}
      .br-label{font-size:13px;font-weight:600;margin-bottom:7px}
      .br-status{margin-top:12px;font-size:14px;color:#334155}
      @media(max-width:520px){
        .br-wrap{padding:13px}
        .br-grid{grid-template-columns:1fr}
      }
    </style>

    <section class="br-wrap">
            <p class="br-muted">
        Remove image backgrounds automatically with AI.
        Your image stays on your device.
      </p>

      <label class="br-upload">
        <input id="brFile" type="file"
          accept="image/png,image/jpeg,image/webp">
        <span style="font-size:32px">📷</span>
        <p><strong>Choose an image</strong></p>
        <span class="br-muted">PNG, JPG or WebP · Maximum 40 MB</span>
      </label>

      <p id="brFileName" class="br-muted"></p>

      <button id="brProcess" class="br-btn" disabled>
        Remove Background
      </button>

      <div class="br-progress">
        <div id="brBar"></div>
      </div>

      <p id="brStatus" class="br-status" aria-live="polite">
        Select an image to begin.
      </p>

      <div id="brResult" hidden>
        <div class="br-grid">
          <div>
            <div class="br-label">Original Image</div>
            <img id="brOriginal" alt="Original image preview">
          </div>
          <div>
            <div class="br-label">Background Removed</div>
            <img id="brOutput" alt="Transparent background result">
          </div>
        </div>

        <p style="margin-top:20px">
          <button id="brDownload" class="br-btn">
            Download Transparent PNG
          </button>
        </p>
      </div>
    </section>
  `;

  const $ = id => document.getElementById(id);

  const fileInput = $("brFile");
  const processBtn = $("brProcess");
  const status = $("brStatus");
  const bar = $("brBar");
  const resultBox = $("brResult");

  let selectedFile = null;
  let originalURL = null;
  let outputURL = null;
  let outputBlob = null;
  let busy = false;

  function setStatus(message) {
    status.textContent = message;
  }

  function clearResult() {
    if (originalURL) URL.revokeObjectURL(originalURL);
    if (outputURL) URL.revokeObjectURL(outputURL);

    originalURL = null;
    outputURL = null;
    outputBlob = null;

    resultBox.hidden = true;
    bar.style.width = "0%";
  }

  fileInput.addEventListener("change", () => {
    clearResult();

    selectedFile = fileInput.files[0] || null;

    if (!selectedFile) {
      processBtn.disabled = true;
      return;
    }

    if (!selectedFile.type.startsWith("image/")) {
      selectedFile = null;
      processBtn.disabled = true;
      setStatus("Please select a valid image.");
      return;
    }

    if (selectedFile.size > 40 * 1024 * 1024) {
      selectedFile = null;
      processBtn.disabled = true;
      setStatus("Image is too large. Maximum size is 40 MB.");
      return;
    }

    originalURL = URL.createObjectURL(selectedFile);
    $("brOriginal").src = originalURL;
    $("brFileName").textContent =
      selectedFile.name + " · " +
      (selectedFile.size / 1024 / 1024).toFixed(2) + " MB";

    processBtn.disabled = false;
    setStatus("Image ready. Press Remove Background.");
  });

  processBtn.addEventListener("click", async () => {
    if (!selectedFile || busy) return;

    busy = true;
processBtn.disabled = true;

if (outputURL) URL.revokeObjectURL(outputURL);
outputURL = null;
outputBlob = null;
resultBox.hidden = true;
bar.style.width = "0%";

    try {
      setStatus("Loading AI engine...");

      const ai = await import(
        "https://esm.sh/@bg0/browser@0.1.1?bundle"
      );

      if (typeof ai.removeBackground !== "function") {
        throw new Error("AI engine could not be initialized.");
      }

      setStatus("Preparing AI model...");

      const result = await ai.removeBackground(selectedFile, {
        quality: "quality",
        onProgress: ({ stage, progress, message }) => {
          const percent = Math.max(0, Math.min(
            100,
            Math.round(progress <= 1 ? progress * 100 : progress)
          ));

          bar.style.width = percent + "%";

          if (stage === "downloading") {
            setStatus("Downloading AI model... " + percent + "%");
          } else if (stage === "processing") {
            setStatus("AI is removing the background...");
          } else {
            setStatus(message || "Processing image...");
          }
        }
      });

      if (!result || !result.blob) {
        throw new Error("AI did not return an image.");
      }

      outputBlob = result.blob;
      outputURL = URL.createObjectURL(outputBlob);

      $("brOutput").src = outputURL;
      resultBox.hidden = false;
      bar.style.width = "100%";

      setStatus(
        "Background removed successfully! " +
        "Engine: " + result.provider +
        " · Model: " + result.model
      );

    } catch (error) {
      console.error("Background Remover:", error);
      setStatus(
        error.message ||
        "Could not process this image. Please try again."
      );
    } finally {
      busy = false;
      processBtn.disabled = !selectedFile;
    }
  });

  $("brDownload").addEventListener("click", () => {
    if (!outputBlob) return;

    const link = document.createElement("a");
    link.href = outputURL;
    link.download = "nexotily-background-removed.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
  });

  window.addEventListener("pagehide", clearResult);
})();
