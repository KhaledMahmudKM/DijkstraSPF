//Divider code
function makeLeftResizable(dividerId, leftPaneId) {
  const divider = document.getElementById(dividerId);
  const leftPane = document.getElementById(leftPaneId);

  let isDragging = false;
  let startX, startWidth;

  divider.addEventListener("mousedown", e => {
    e.preventDefault();
    isDragging = true;
    startX = e.clientX;
    startWidth = leftPane.offsetWidth;
    document.body.style.cursor = "col-resize";
  });

  document.addEventListener("mousemove", e => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    leftPane.style.width = `${startWidth + dx}px`;
  });

  document.addEventListener("mouseup", () => {
    isDragging = false;
    document.body.style.cursor = "default";
  });
}

function makeRightResizable(dividerId, rightPaneId) {
  const divider = document.getElementById(dividerId);
  const rightPane = document.getElementById(rightPaneId);

  let isDragging = false;
  let startX, startWidth;

  divider.addEventListener("mousedown", e => {
    e.preventDefault();
    isDragging = true;
    startX = e.clientX;
    startWidth = rightPane.offsetWidth;
    document.body.style.cursor = "col-resize";
  });

  document.addEventListener("mousemove", e => {
    if (!isDragging) return;
    const dx = startX - e.clientX; // reverse direction for right pane
    rightPane.style.width = `${startWidth + dx}px`;
  });

  document.addEventListener("mouseup", () => {
    isDragging = false;
    document.body.style.cursor = "default";
  });
}
