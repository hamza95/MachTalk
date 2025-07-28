function isEnglish(text) {
  return text.split(" ").length >= 2;
}

function removeOverlay() {
  const o = document.getElementById("translator-overlay");
  if (o) o.remove();
}

function selectClearAndInsert(message = "", delayMs = 500) {
  const inputBox = document.querySelector('div[contenteditable="true"][data-tab="10"]');
  if (!inputBox) return;
  inputBox.focus();

  const range = document.createRange();
  range.selectNodeContents(inputBox);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);

  setTimeout(() => {
    document.execCommand('insertText', false, '');
    inputBox.dispatchEvent(new InputEvent('input', { bubbles: true }));
    document.execCommand('insertText', false, message);
    inputBox.dispatchEvent(new InputEvent('input', { bubbles: true }));
  }, delayMs);
}
