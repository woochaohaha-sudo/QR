const STORAGE_KEY = "qr_studio_history_v1";

const tabs = document.querySelectorAll(".tab");
const tabPanes = document.querySelectorAll(".tab-pane");
const urlInput = document.getElementById("url-input");
const pasteUrlBtn = document.getElementById("paste-url-btn");
const clearUrlBtn = document.getElementById("clear-url-btn");
const chips = document.querySelectorAll(".chip");

const wifiSsid = document.getElementById("wifi-ssid");
const wifiEnc = document.getElementById("wifi-enc");
const wifiPass = document.getElementById("wifi-pass");

const vcardName = document.getElementById("vcard-name");
const vcardPhone = document.getElementById("vcard-phone");
const vcardEmail = document.getElementById("vcard-email");
const vcardOrg = document.getElementById("vcard-org");

const textInput = document.getElementById("text-input");

const presetSwatches = document.querySelectorAll(".preset-swatch");
const fgColorInput = document.getElementById("fg-color");
const bgColorInput = document.getElementById("bg-color");
const fgHex = document.getElementById("fg-hex");
const bgHex = document.getElementById("bg-hex");

const sizeSlider = document.getElementById("size-slider");
const sizeLabel = document.getElementById("size-label");
const eccSelect = document.getElementById("ecc-select");

const logoInput = document.getElementById("logo-input");
const removeLogoBtn = document.getElementById("remove-logo-btn");

const qrCanvas = document.getElementById("qr-canvas");
const dataPreview = document.getElementById("data-preview");
const liveStatus = document.getElementById("live-status");

const downloadBtn = document.getElementById("download-btn");
const copyImgBtn = document.getElementById("copy-img-btn");
const copyDataBtn = document.getElementById("copy-data-btn");

const historyToggleBtn = document.getElementById("history-toggle-btn");
const historyDrawer = document.getElementById("history-drawer");
const closeHistoryBtn = document.getElementById("close-history-btn");
const clearHistoryBtn = document.getElementById("clear-history-btn");
const historyList = document.getElementById("history-list");
const historyCount = document.getElementById("history-count");
const toast = document.getElementById("toast");

let activeTab = "url";
let logoImage = null;
let currentPayload = "https://github.com";
let hasValidQr = false;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2200);
}

function setStatus(ok, text) {
  liveStatus.classList.toggle("error", !ok);
  liveStatus.innerHTML = `<span class="dot"></span>${text}`;
}

function escapeWifiField(str) {
  return str.replace(/([\\;,:""])/g, "\\$1");
}

function getPayload() {
  if (activeTab === "url") {
    const val = urlInput.value.trim();
    if (!val) return "https://github.com";
    return /^https?:\/\//i.test(val) ? val : `https://${val}`;
  }
  if (activeTab === "wifi") {
    const ssid = escapeWifiField(wifiSsid.value.trim() || "MyWiFi");
    const enc = wifiEnc.value;
    const pass = enc === "nopass" ? "" : escapeWifiField(wifiPass.value);
    return `WIFI:T:${enc};S:${ssid};P:${pass};;`;
  }
  if (activeTab === "vcard") {
    const name = vcardName.value.trim() || "홍길동";
    const phone = vcardPhone.value.trim();
    const email = vcardEmail.value.trim();
    const org = vcardOrg.value.trim();
    return [
      "BEGIN:VCARD",
      "VERSION:3.0",
      `FN:${name}`,
      org ? `ORG:${org}` : "",
      phone ? `TEL:${phone}` : "",
      email ? `EMAIL:${email}` : "",
      "END:VCARD",
    ]
      .filter(Boolean)
      .join("\n");
  }
  return textInput.value.trim() || "QR Studio PRO";
}

function clearCanvas(size) {
  qrCanvas.width = size;
  qrCanvas.height = size;
  const ctx = qrCanvas.getContext("2d");
  ctx.clearRect(0, 0, size, size);
}

function renderQR() {
  const size = Number(sizeSlider.value) || 320;

  if (typeof qrcode === "undefined") {
    hasValidQr = false;
    clearCanvas(size);
    setStatus(false, "라이브러리 로드 실패");
    showToast("QR 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인하세요.");
    return;
  }

  const payload = getPayload();
  currentPayload = payload;
  dataPreview.textContent = payload.replace(/\n/g, " · ");

  try {
    // Convert UTF-8 string to 1-byte-per-char string so qrcode-generator encodes exact UTF-8 bytes
    const utf8Bytes = new TextEncoder().encode(payload);
    const binaryStr = Array.from(utf8Bytes, (b) => String.fromCharCode(b)).join("");

    const qr = qrcode(0, eccSelect.value || "M");
    qr.addData(binaryStr, "Byte");
    qr.make();

    const count = qr.getModuleCount();
    const quietZone = 4; // 4-module quiet zone around QR for reliable scanning & printing
    const totalModules = count + quietZone * 2;
    const cellSize = size / totalModules;

    const fg = fgColorInput.value;
    const bg = bgColorInput.value;

    qrCanvas.width = size;
    qrCanvas.height = size;
    const ctx = qrCanvas.getContext("2d");

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = fg;
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) {
          const x = Math.floor((col + quietZone) * cellSize);
          const y = Math.floor((row + quietZone) * cellSize);
          const w = Math.ceil((col + quietZone + 1) * cellSize) - x;
          const h = Math.ceil((row + quietZone + 1) * cellSize) - y;
          ctx.fillRect(x, y, w, h);
        }
      }
    }

    if (logoImage) {
      const logoSize = Math.round(size * 0.2);
      const pad = 6;
      const x = Math.round((size - logoSize) / 2);
      const y = Math.round((size - logoSize) / 2);

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x - pad, y - pad, logoSize + pad * 2, logoSize + pad * 2, 10);
      ctx.fill();
      ctx.drawImage(logoImage, x, y, logoSize, logoSize);
    }

    hasValidQr = true;
    setStatus(true, "실시간 생성 완료");
  } catch (err) {
    hasValidQr = false;
    clearCanvas(size);
    setStatus(false, "생성 실패 (데이터 길이 초과 등)");
    showToast("QR 코드 생성에 실패했습니다. 입력 길이를 줄여보세요.");
  }
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveToHistory(type, value) {
  // Do not store Wi-Fi passwords in localStorage
  if (type === "wifi") return;
  const items = loadHistory().filter((item) => item.value !== value);
  items.unshift({ type, value, time: Date.now() });
  const trimmed = items.slice(0, 15);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  renderHistory();
}

function renderHistory() {
  const items = loadHistory();
  historyCount.textContent = items.length;
  historyList.innerHTML = "";

  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "history-item";
    empty.textContent = "저장된 생성 기록이 없습니다.";
    historyList.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";
    li.innerHTML = `
      <div class="history-item-type">${item.type.toUpperCase()}</div>
      <div class="history-item-val"></div>
    `;
    li.querySelector(".history-item-val").textContent = item.value;
    li.addEventListener("click", () => {
      if (item.type === "url") {
        switchTab("url");
        urlInput.value = item.value;
      } else {
        switchTab("text");
        textInput.value = item.value;
      }
      renderQR();
      historyDrawer.classList.add("hidden");
    });
    historyList.appendChild(li);
  });
}

function switchTab(tabName) {
  activeTab = tabName;
  tabs.forEach((t) => {
    const isTarget = t.dataset.tab === tabName;
    t.classList.toggle("active", isTarget);
    t.setAttribute("aria-selected", String(isTarget));
  });
  tabPanes.forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tabName}`);
  });
  renderQR();
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

[
  urlInput,
  wifiSsid,
  wifiEnc,
  wifiPass,
  vcardName,
  vcardPhone,
  vcardEmail,
  vcardOrg,
  textInput,
].forEach((el) => {
  el.addEventListener("input", renderQR);
});

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    urlInput.value = chip.dataset.url;
    renderQR();
  });
});

pasteUrlBtn.addEventListener("click", async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (text) {
      urlInput.value = text.trim();
      renderQR();
    }
  } catch {
    showToast("클립보드 읽기 권한이 필요합니다.");
  }
});

clearUrlBtn.addEventListener("click", () => {
  urlInput.value = "";
  renderQR();
  urlInput.focus();
});

presetSwatches.forEach((swatch) => {
  swatch.addEventListener("click", () => {
    presetSwatches.forEach((s) => s.classList.remove("active"));
    swatch.classList.add("active");
    fgColorInput.value = swatch.dataset.fg;
    bgColorInput.value = swatch.dataset.bg;
    fgHex.textContent = swatch.dataset.fg;
    bgHex.textContent = swatch.dataset.bg;
    renderQR();
  });
});

fgColorInput.addEventListener("input", () => {
  fgHex.textContent = fgColorInput.value;
  renderQR();
});

bgColorInput.addEventListener("input", () => {
  bgHex.textContent = bgColorInput.value;
  renderQR();
});

sizeSlider.addEventListener("input", () => {
  sizeLabel.textContent = `${sizeSlider.value} x ${sizeSlider.value} px`;
  renderQR();
});

eccSelect.addEventListener("change", renderQR);

logoInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      logoImage = img;
      removeLogoBtn.classList.remove("hidden");
      eccSelect.value = "H";
      renderQR();
      showToast("로고가 적용되었습니다.");
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

removeLogoBtn.addEventListener("click", () => {
  logoImage = null;
  logoInput.value = "";
  removeLogoBtn.classList.add("hidden");
  renderQR();
});

downloadBtn.addEventListener("click", () => {
  if (!hasValidQr) {
    showToast("유효한 QR 코드가 없습니다.");
    return;
  }
  const link = document.createElement("a");
  link.download = `qr-studio-${Date.now()}.png`;
  link.href = qrCanvas.toDataURL("image/png");
  link.click();
  saveToHistory(activeTab, currentPayload);
  showToast("PNG 이미지가 다운로드되었습니다.");
});

copyImgBtn.addEventListener("click", () => {
  if (!hasValidQr) {
    showToast("유효한 QR 코드가 없습니다.");
    return;
  }
  qrCanvas.toBlob(async (blob) => {
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      saveToHistory(activeTab, currentPayload);
      showToast("QR 이미지가 클립보드에 복사되었습니다.");
    } catch {
      showToast("브라우저 보안 정책으로 이미지 복사가 제한되었습니다.");
    }
  });
});

copyDataBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(currentPayload);
    showToast("데이터가 클립보드에 복사되었습니다.");
  } catch {
    showToast("데이터 복사에 실패했습니다.");
  }
});

historyToggleBtn.addEventListener("click", () => {
  historyDrawer.classList.toggle("hidden");
});

closeHistoryBtn.addEventListener("click", () => {
  historyDrawer.classList.add("hidden");
});

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  renderHistory();
  showToast("생성 기록이 삭제되었습니다.");
});

renderHistory();
renderQR();
