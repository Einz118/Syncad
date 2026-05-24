import * as THREE from "three";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/controls/OrbitControls.js";
import { PLYLoader } from "https://cdn.jsdelivr.net/npm/three@0.161.0/examples/jsm/loaders/PLYLoader.js";

const state = {
  revisions: [],
  filteredRevisions: [],
  selected: [],
  meshes: [],
  opacity: 0.9,
  layers: {
    added: true,
    removed: true,
    unchanged: true,
  },
  autoLoadedDemo: false,
};

const loadingOverlay = document.querySelector("#loading-overlay");
const revisionList = document.querySelector("#revisionList");
const revisionSearch = document.querySelector("#revisionSearch");
const selectionSummary = document.querySelector("#selectionSummary");
const selectionHint = document.querySelector("#selectionHint");
const compareButton = document.querySelector("#compareButton");
const resetSelection = document.querySelector("#resetSelection");
const viewerTitle = document.querySelector("#viewerTitle");
const viewerStatus = document.querySelector("#viewerStatus");
const viewerPlaceholder = document.querySelector("#viewerPlaceholder");
const revealSlider = document.querySelector("#revealSlider");
const opacityValue = document.querySelector("#opacityValue");
const uploadModal = document.querySelector("#uploadModal");
const uploadForm = document.querySelector("#uploadForm");
const fileInput = document.querySelector("#fileInput");
const fileName = document.querySelector("#fileName");
const tagInput = document.querySelector("#tagInput");
const dropZone = document.querySelector("#dropZone");
const uploadProgress = document.querySelector("#uploadProgress");
const uploadButton = document.querySelector("#uploadButton");
const formMessage = document.querySelector("#formMessage");
const toastRegion = document.querySelector("#toastRegion");
const canvas = document.querySelector("#viewerCanvas");
const exportScreenshotButton = document.querySelector("#exportScreenshot");
const comparisonSummary = document.querySelector("#comparisonSummary");
const diffMethod = document.querySelector("#diffMethod");
const diffConfidence = document.querySelector("#diffConfidence");
const addedVolume = document.querySelector("#addedVolume");
const removedVolume = document.querySelector("#removedVolume");
const toggleAdded = document.querySelector("#toggleAdded");
const toggleRemoved = document.querySelector("#toggleRemoved");
const toggleUnchanged = document.querySelector("#toggleUnchanged");

const scene = new THREE.Scene();
scene.background = new THREE.Color("#050816");

const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 10000);
camera.position.set(4, 3, 5);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const ambient = new THREE.AmbientLight("#ffffff", 0.82);
const key = new THREE.DirectionalLight("#ffffff", 1.5);
key.position.set(5, 7, 4);
scene.add(ambient, key);

const grid = new THREE.GridHelper(8, 32, "#38bdf8", "#243044");
grid.position.y = -1;
scene.add(grid);

const loader = new PLYLoader();

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function revisionLabel(revision) {
  return revision.tag && revision.tag !== "untagged" ? revision.tag : revision.filename;
}

function formatDate(value) {
  return new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function showLoading(active) {
  loadingOverlay.classList.toggle("hidden", !active);
}

function setViewerStatus(message) {
  viewerStatus.textContent = message;
}

function setFormMessage(message) {
  formMessage.textContent = message || "";
}

function showToast(message, tone = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${tone}`;
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 4200);
}

function setBusy(active) {
  compareButton.disabled = active || state.selected.length !== 2;
  uploadButton.disabled = active;
  exportScreenshotButton.disabled = active || !state.meshes.length;
  document.querySelectorAll(".revision-card").forEach((card) => {
    card.disabled = active;
  });
}

function resize() {
  const bounds = canvas.parentElement.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  renderer.setSize(bounds.width, bounds.height, false);
  camera.aspect = bounds.width / bounds.height;
  camera.updateProjectionMatrix();
}

function animate() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function clearMeshes() {
  state.meshes.forEach((mesh) => {
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
  state.meshes = [];
  exportScreenshotButton.disabled = true;
}

function updateLayerVisibility() {
  state.meshes.forEach((mesh, index) => {
    if (index === 0) mesh.visible = state.layers.unchanged;
    if (index === 1) mesh.visible = state.layers.added;
    if (index === 2) mesh.visible = state.layers.removed;
  });
  toggleAdded.classList.toggle("active", state.layers.added);
  toggleRemoved.classList.toggle("active", state.layers.removed);
  toggleUnchanged.classList.toggle("active", state.layers.unchanged);
}

function fitCameraToMeshes(meshes) {
  const box = new THREE.Box3();
  meshes.forEach((mesh) => box.expandByObject(mesh));
  if (box.isEmpty()) return;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 1);
  const distance = maxDim / (2 * Math.tan((camera.fov * Math.PI) / 360));
  camera.position.copy(center).add(new THREE.Vector3(distance, distance * 0.72, distance));
  controls.target.copy(center);
  controls.update();
}

function makeMaterial(color, opacity) {
  return new THREE.MeshStandardMaterial({
    color,
    opacity,
    transparent: opacity < 1,
    roughness: 0.68,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
}

function loadPly(url, color, opacity) {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (geometry) => {
        geometry.computeVertexNormals();
        resolve(new THREE.Mesh(geometry, makeMaterial(color, opacity)));
      },
      undefined,
      reject
    );
  });
}

async function loadDiff(urls) {
  clearMeshes();
  const meshes = await Promise.all([
    loadPly(urls.unchanged, "#94a3b8", 0.68),
    loadPly(urls.added, "#34d399", state.opacity),
    loadPly(urls.removed, "#fb7185", state.opacity),
  ]);
  meshes.forEach((mesh) => scene.add(mesh));
  state.meshes = meshes;
  updateLayerVisibility();
  exportScreenshotButton.disabled = false;
  fitCameraToMeshes(meshes);
  viewerPlaceholder.classList.add("hidden");

  if (window.gsap) {
    window.gsap.from(meshes.map((mesh) => mesh.scale), {
      x: 0.94,
      y: 0.94,
      z: 0.94,
      duration: 0.35,
      ease: "power2.out",
    });
  }
}

function updateOpacity() {
  state.opacity = Number(revealSlider.value);
  opacityValue.textContent = `${Math.round(state.opacity * 100)}%`;
  state.meshes.forEach((mesh, index) => {
    if (index === 0) {
      mesh.material.opacity = 0.7;
    } else {
      mesh.material.opacity = state.opacity;
    }
    mesh.material.transparent = mesh.material.opacity < 1;
    mesh.material.needsUpdate = true;
  });
}

function updateSelection() {
  const selectedRevisions = state.selected
    .map((id) => state.revisions.find((revision) => revision.id === id))
    .filter(Boolean);

  selectionSummary.textContent = `${selectedRevisions.length} selected`;
  const demoSelected = selectedRevisions.length === 2 && selectedRevisions.every((revision) => revision.is_demo);
  selectionHint.textContent = demoSelected
    ? "Showcase pair selected. Upload your own revisions anytime."
    : "Select exactly two revisions to compare.";
  compareButton.classList.toggle("hidden", selectedRevisions.length !== 2);
  compareButton.disabled = selectedRevisions.length !== 2;
  viewerTitle.textContent =
    selectedRevisions.length === 2
      ? `${revisionLabel(selectedRevisions[0])} vs ${revisionLabel(selectedRevisions[1])}`
      : "Select two revisions to compare";
  setViewerStatus(
    selectedRevisions.length === 2
      ? "Ready to compare selected revisions."
      : "Choose revisions from the rail, then run a comparison."
  );

  document.querySelectorAll(".revision-card").forEach((card) => {
    const selected = state.selected.includes(card.dataset.id);
    card.classList.toggle("selected", selected);
    card.querySelector("input").checked = selected;
    card.setAttribute("aria-pressed", String(selected));
  });
}

function toggleSelection(id) {
  if (state.selected.includes(id)) {
    state.selected = state.selected.filter((selectedId) => selectedId !== id);
  } else {
    if (state.selected.length >= 2) state.selected.shift();
    state.selected.push(id);
  }
  updateSelection();
}

function renderRevisions() {
  if (!state.filteredRevisions.length) {
    const emptyCopy = state.revisions.length
      ? "No revisions match that filter."
      : "No revisions yet. Upload two CAD files to begin.";
    revisionList.innerHTML = `<div class="empty-state">${emptyCopy}</div>`;
    updateSelection();
    return;
  }

  revisionList.innerHTML = state.filteredRevisions
    .map(
      (revision) => `
        <button class="revision-card" type="button" data-id="${escapeHtml(revision.id)}" aria-pressed="false">
          <div class="revision-card-top">
            <img src="${escapeHtml(revision.thumbnail_url)}" alt="${escapeHtml(revisionLabel(revision))}" />
            <div>
              <strong>${escapeHtml(revision.filename)}</strong>
              ${revision.is_demo ? '<em class="sample-badge">Sample</em>' : ""}
              <span>${escapeHtml(revision.tag || "untagged")}</span>
              <span>${formatDate(revision.created_at)} - ${Number(revision.vertices || 0).toLocaleString()} vertices</span>
            </div>
          </div>
          <label class="select-line">
            <input type="checkbox" tabindex="-1" />
            Select for diff
          </label>
        </button>
      `
    )
    .join("");

  document.querySelectorAll(".revision-card").forEach((card) => {
    card.addEventListener("click", () => toggleSelection(card.dataset.id));
  });
  updateSelection();
}

function applyFilter() {
  const query = revisionSearch.value.trim().toLowerCase();
  state.filteredRevisions = query
    ? state.revisions.filter((revision) =>
        [revision.filename, revision.tag, revision.created_at].some((value) =>
          String(value || "").toLowerCase().includes(query)
        )
      )
    : [...state.revisions];
  renderRevisions();
}

async function fetchRevisions() {
  const response = await fetch("/api/revisions");
  if (!response.ok) throw new Error("Could not load revisions.");
  state.revisions = await response.json();
  state.revisions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  applyFilter();

  if (!state.autoLoadedDemo) {
    const requestedPair = new URLSearchParams(window.location.search).get("compare")?.split(",").filter(Boolean);
    if (requestedPair?.length === 2 && requestedPair.every((id) => state.revisions.some((revision) => revision.id === id))) {
      state.selected = requestedPair;
      state.autoLoadedDemo = true;
      updateSelection();
      await compareSelected(true);
      return;
    }
    const samplePair = state.revisions.filter((revision) => revision.is_demo).slice(0, 2);
    if (samplePair.length === 2) {
      state.selected = samplePair
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        .map((revision) => revision.id);
      state.autoLoadedDemo = true;
      updateSelection();
      await compareSelected(true);
    }
  }
}

async function compareSelected(isAutoLoad = false) {
  if (state.selected.length !== 2) return;
  showLoading(true);
  setBusy(true);
  setViewerStatus(
    isAutoLoad
      ? "Loading the showcase comparison."
      : "Running geometric comparison. This can take a few seconds for larger files."
  );
  try {
    const response = await fetch("/api/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id1: state.selected[0], id2: state.selected[1] }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Compare failed.");
    await loadDiff(payload.urls);
    setViewerStatus(`Comparison loaded using ${payload.method || "available"} diff method.`);
    diffMethod.textContent = payload.method || "unknown";
    diffConfidence.textContent = payload.confidence || "unknown";
    addedVolume.textContent = `${payload.metrics?.added_volume ?? "—"} cm³`;
    removedVolume.textContent = `${payload.metrics?.removed_volume ?? "—"} cm³`;
    comparisonSummary.classList.remove("hidden");
    if (payload.warning) showToast(payload.warning, "info");
    if (!isAutoLoad) showToast("Comparison ready.", "success");
  } catch (error) {
    setViewerStatus("Comparison failed. Check the selected files and try again.");
    showToast(error.message, "error");
  } finally {
    showLoading(false);
    setBusy(false);
  }
}

async function uploadRevision(event) {
  event.preventDefault();
  const file = fileInput.files[0];
  if (!file) {
    setFormMessage("Choose a CAD file before uploading.");
    fileName.focus?.();
    return;
  }

  setFormMessage("");
  const formData = new FormData();
  formData.append("file", file);
  formData.append("tag", tagInput.value.trim());

  uploadProgress.classList.remove("hidden");
  showLoading(true);
  setBusy(true);
  try {
    const response = await fetch("/api/upload", { method: "POST", body: formData });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Upload failed.");
    uploadModal.classList.add("hidden");
    uploadForm.reset();
    fileName.textContent = "or click to browse .stl, .step, .obj, .iges";
    await fetchRevisions();
    showToast("Revision uploaded and thumbnail generated.", "success");
  } catch (error) {
    setFormMessage(error.message);
    showToast(error.message, "error");
  } finally {
    uploadProgress.classList.add("hidden");
    showLoading(false);
    setBusy(false);
  }
}

function exportScreenshot() {
  if (!state.meshes.length) return;
  renderer.render(scene, camera);
  const link = document.createElement("a");
  link.download = `syncad-${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  showToast("Screenshot exported.", "success");
}

document.querySelector("#newRevisionButton").addEventListener("click", () => {
  setFormMessage("");
  uploadModal.classList.remove("hidden");
  fileInput.focus();
});
document.querySelector("#closeUpload").addEventListener("click", () => uploadModal.classList.add("hidden"));
exportScreenshotButton.addEventListener("click", exportScreenshot);
compareButton.addEventListener("click", compareSelected);
resetSelection.addEventListener("click", () => {
  state.selected = [];
  updateSelection();
});
uploadForm.addEventListener("submit", uploadRevision);
revealSlider.addEventListener("input", updateOpacity);
revisionSearch.addEventListener("input", applyFilter);
toggleAdded.addEventListener("click", () => {
  state.layers.added = !state.layers.added;
  updateLayerVisibility();
});
toggleRemoved.addEventListener("click", () => {
  state.layers.removed = !state.layers.removed;
  updateLayerVisibility();
});
toggleUnchanged.addEventListener("click", () => {
  state.layers.unchanged = !state.layers.unchanged;
  updateLayerVisibility();
});

fileInput.addEventListener("change", () => {
  fileName.textContent = fileInput.files[0]?.name || "or click to browse .stl, .step, .obj, .iges";
  setFormMessage("");
});

["dragenter", "dragover"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("dragging");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("dragging");
  });
});

dropZone.addEventListener("drop", (event) => {
  const file = event.dataTransfer.files[0];
  if (!file) return;
  fileInput.files = event.dataTransfer.files;
  fileName.textContent = file.name;
  setFormMessage("");
});

uploadModal.addEventListener("click", (event) => {
  if (event.target === uploadModal) uploadModal.classList.add("hidden");
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !uploadModal.classList.contains("hidden")) {
    uploadModal.classList.add("hidden");
  }
});

window.addEventListener("resize", resize);
resize();
animate();
updateOpacity();
fetchRevisions().catch((error) => showToast(error.message, "error"));
