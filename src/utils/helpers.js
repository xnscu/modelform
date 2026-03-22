const PRIMITIVE_TYPES = {
  string: true,
  number: true,
  boolean: true,
  bigint: true,
};

function clean_choice(c) {
  if (Array.isArray(c)) {
    const [value, label, hint] = c;
    return [value, String(label || value), hint];
  } else {
    const { value, label, hint } = c;
    return [value, String(label || value), hint];
  }
}

export function normalize_choice(choice) {
  if (PRIMITIVE_TYPES[typeof choice]) {
    return { value: choice, label: String(choice) };
  } else if (typeof choice == "object") {
    const [value, label, hint] = clean_choice(choice);
    return { ...choice, value, label, hint };
  } else {
    throw new Error("invalid choice type:" + typeof choice);
  }
}

export function chunk(elements, n = 1) {
  const res = [];
  let unit = [];
  for (const e of elements) {
    if (unit.length === n) {
      res.push(unit);
      unit = [e];
    } else {
      unit.push(e);
    }
  }
  if (unit.length) {
    res.push(unit);
  }
  return res;
}
