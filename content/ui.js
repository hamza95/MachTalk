function showLoadingOverlay() {
  removeLoadingOverlay();
  const overlay = document.createElement("div");
  overlay.id = "loading-overlay";
  overlay.style = `
    position:fixed;bottom:120px;right:30px;
    padding:12px 20px;background:#f0f0f0;border-radius:8px;
    z-index:99999;font-size:14px;display:flex;align-items:center;gap:8px;color:#111;
  `;
  overlay.innerHTML = `<span style='width:14px;height:14px;border:2px solid #ccc;border-top:2px solid #111;border-radius:50%;animation:spin 1s linear infinite;'></span><span>Translating...</span>`;
  document.head.insertAdjacentHTML('beforeend', `<style>@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }</style>`);
  document.body.appendChild(overlay);
}

function removeLoadingOverlay() {
  const overlay = document.getElementById("loading-overlay");
  if (overlay) overlay.remove();
}

function showTranslationOverlay(original, translation) {
  removeOverlay();
  const overlay = document.createElement("div");
  overlay.id = "translator-overlay";
  overlay.style = `position:fixed;bottom:100px;right:20px;width:400px;max-height:550px;overflow:auto;background:#fff;color:#111;padding:20px;border-radius:12px;box-shadow:0 6px 16px rgba(0,0,0,0.25);z-index:99999;font-family:sans-serif;font-size:14px;`;

  overlay.innerHTML = `<div><strong>🗣️ Original:</strong><br><em>${original}</em></div><div><strong>💡 Suggestions:</strong></div>`;

  const options = translation.trim().split(/\n(?=\d+\.\s)/);
  options.forEach(opt => {
    const [line, ...rest] = opt.trim().split("\n");
    const text = line.replace(/^\d+\.\s*/, "").trim();
    const explanation = rest.join(" ").replace(/^\(|\)$/g, "").trim();

    const block = document.createElement("div");
    block.style = `margin-top:16px;padding:14px;border:1px solid #e0e0e0;border-radius:10px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,0.04);`;
    const btn = document.createElement("button");
    btn.textContent = text;
    btn.style = `all:unset;cursor:pointer;font-weight:600;font-size:15px;color:#0056b3;display:block;margin-bottom:8px;`;
    btn.onclick = () => selectClearAndInsert(text, 2000);
    block.appendChild(btn);

    const expl = document.createElement("div");
    expl.style = `font-size:13px;color:#555;line-height:1.4;`;
    expl.innerHTML = `📝 <span>${explanation}</span>`;
    block.appendChild(expl);
    overlay.appendChild(block);
  });

  const cancel = document.createElement("button");
  cancel.textContent = "❌ Cancel";
  cancel.style = `margin-top:20px;float:right;background:#eee;padding:6px 12px;border:none;border-radius:6px;cursor:pointer;`;
  cancel.onclick = removeOverlay;
  overlay.appendChild(cancel);

  document.body.appendChild(overlay);
}
