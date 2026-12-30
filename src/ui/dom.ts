type Attributes = Record<string, string | boolean>;

/** Creates an element with attributes and children. */
export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === true) node.setAttribute(name, "");
    else if (value !== false) node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

export function button(label: string, onClick: () => void, attributes: Attributes = {}) {
  const node = element("button", { type: "button", ...attributes }, label);
  node.addEventListener("click", onClick);
  return node;
}

/** A group of radio buttons that looks like one segmented control. */
export function choice<T extends string>(
  title: string,
  name: string,
  choices: readonly { value: T; label: string }[],
  selected: T,
  onChange: (value: T) => void,
): HTMLFieldSetElement {
  const group = element("fieldset", { class: "choice" }, element("legend", {}, title));
  const row = element("div", { class: "options" });
  for (const { value, label } of choices) {
    const input = element("input", { type: "radio", name, value });
    input.checked = value === selected;
    input.addEventListener("change", () => onChange(value));
    row.append(element("label", {}, input, element("span", {}, label)));
  }
  group.append(row);
  return group;
}
