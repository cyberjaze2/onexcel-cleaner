const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const chooseButton = document.getElementById("chooseButton");
const cleanButton = document.getElementById("cleanButton");
const fileDetails = document.getElementById("fileDetails");
const fileName = document.getElementById("fileName");
const fileSize = document.getElementById("fileSize");
const statusMessage = document.getElementById("status");
const result = document.getElementById("result");
const originalSize = document.getElementById("originalSize");
const cleanedSize = document.getElementById("cleanedSize");
const percentSaved = document.getElementById("percentSaved");
const downloadLink = document.getElementById("downloadLink");

const MAX_FILE_SIZE = 4 * 1024 * 1024;
let selectedFile = null;
let downloadObjectUrl = null;

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`;
}

function showStatus(message, type = "normal") {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", type === "error");
}

function resetResult() {
  result.classList.add("hidden");
  downloadLink.removeAttribute("href");
  downloadLink.removeAttribute("download");

  if (downloadObjectUrl) {
    URL.revokeObjectURL(downloadObjectUrl);
    downloadObjectUrl = null;
  }
}

function setSelectedFile(file) {
  resetResult();

  if (!file) return;

  if (!file.name.toLowerCase().endsWith(".xlsx")) {
    selectedFile = null;
    cleanButton.disabled = true;
    fileDetails.classList.add("hidden");
    showStatus("Please choose an .xlsx workbook.", "error");
    return;
  }

  if (file.size > MAX_FILE_SIZE) {
    selectedFile = null;
    cleanButton.disabled = true;
    fileDetails.classList.add("hidden");
    showStatus("This workbook is over 4MB. Please try a smaller file for now.", "error");
    return;
  }

  selectedFile = file;
  fileName.textContent = file.name;
  fileSize.textContent = formatBytes(file.size);
  fileDetails.classList.remove("hidden");
  cleanButton.disabled = false;
  showStatus("");
}

chooseButton.addEventListener("click", (event) => {
  event.stopPropagation();
  fileInput.click();
});

dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener("change", () => {
  setSelectedFile(fileInput.files[0]);
});

["dragenter", "dragover"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("is-dragging");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-dragging");
  });
});

dropZone.addEventListener("drop", (event) => {
  setSelectedFile(event.dataTransfer.files[0]);
});

cleanButton.addEventListener("click", async () => {
  if (!selectedFile) return;

  cleanButton.disabled = true;
  cleanButton.textContent = "Cleaning...";
  showStatus("Cleaning your workbook. This usually takes a few seconds.");
  resetResult();

  const formData = new FormData();
  formData.append("file", selectedFile);

  try {
    const response = await fetch("/clean", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.detail || "Something went wrong while cleaning this workbook.");
    }

    const cleanedBlob = await response.blob();
    const originalBytes = Number(response.headers.get("X-Original-Size") || selectedFile.size);
    const cleanedBytes = Number(response.headers.get("X-Cleaned-Size") || cleanedBlob.size);
    const savedPercent = response.headers.get("X-Percent-Saved") || "0";
    const downloadFilename = selectedFile.name.replace(/\.xlsx$/i, "_cleaned.xlsx");

    downloadObjectUrl = URL.createObjectURL(cleanedBlob);
    originalSize.textContent = formatBytes(originalBytes);
    cleanedSize.textContent = formatBytes(cleanedBytes);
    percentSaved.textContent = `${savedPercent}%`;
    downloadLink.href = downloadObjectUrl;
    downloadLink.download = downloadFilename;
    result.classList.remove("hidden");
    showStatus("Done. Your cleaned workbook is ready.");
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    cleanButton.disabled = false;
    cleanButton.textContent = "Clean Workbook";
  }
});
