// Icon for a category: the one set in Admin → Categories, otherwise picked automatically from its name.
const RULES: [RegExp, string][] = [
  [/air[\s-]?fryer|fryer/, '🍟'],
  [/rice[\s-]?cooker/, '🍚'],
  [/pressure|cooker/, '🍲'],
  [/mixer|grinder|blender|juicer|chopper|processor/, '🥤'],
  [/induction|cooktop|hob|gas|stove|burner/, '🔥'],
  [/microwave|oven|otg|grill/, '🍕'],
  [/kettle|coffee|tea/, '☕'],
  [/toaster|sandwich|waffle/, '🍞'],
  [/fridge|refrigerator|freezer/, '🧊'],
  [/washing|washer|laundry/, '🧺'],
  [/water[\s-]?purifier|\bro\b|purifier/, '💧'],
  [/geyser|water[\s-]?heater|heater/, '🚿'],
  [/air[\s-]?condition|\bac\b|split|window ac/, '❄️'],
  [/cooler/, '🧊'],
  [/fan/, '🌀'],
  [/vacuum|cleaner|mop/, '🧹'],
  [/chimney|hood/, '🌫️'],
  [/dishwasher/, '🍽️'],
  [/iron|steam/, '👕'],
  [/lamp|light|led/, '💡'],
];

const GROUP_DEFAULT: Record<string, string> = { Cooking: '🍳', Kitchen: '🍽️', Home: '🏠' };

export function categoryIcon(c: { icon?: string; slug: string; name: string; groupName: string }): string {
  if (c.icon && c.icon.trim()) return c.icon.trim();
  const text = `${c.name} ${c.slug.replace(/-/g, ' ')}`.toLowerCase();
  for (const [re, icon] of RULES) if (re.test(text)) return icon;
  return GROUP_DEFAULT[c.groupName] || '🛒';
}
