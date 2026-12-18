/** Menampilkan galat startup (fail-fast) dengan DOM aman (tanpa innerHTML). */
export function showFatalError(
  root: HTMLElement,
  title: string,
  hint: string,
  issues: readonly string[],
): void {
  root.replaceChildren();
  const panel = document.createElement('div');
  panel.className = 'fatal';
  panel.setAttribute('role', 'alert');

  const heading = document.createElement('h1');
  heading.textContent = title;
  const hintEl = document.createElement('p');
  hintEl.textContent = hint;
  const list = document.createElement('ul');
  for (const issue of issues) {
    const item = document.createElement('li');
    item.textContent = issue;
    list.append(item);
  }
  panel.append(heading, hintEl, list);
  root.append(panel);
}
