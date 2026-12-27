// Writes the skins that come from the shared palette pack, one stylesheet
// each in src/styles/skins/, and the picker's list in src/lib/skin-list.ts.
// Run `bun scripts/generate-pack-skins.mjs` after changing skin-pack.json.
//
// scripts/skin-pack/skin-pack.json is a copy. dump-core's
// scripts/skin-pack/skin-pack.mjs builds it, with every contrast checked, for
// this site, taf.sh, git.taf.sh and dump.
//
// Dump, sleeck and material keep their hand-made files, and studio and simple
// ship in the main stylesheet; the pack only supplies their previews here.
import { readFileSync, writeFileSync } from "node:fs";

const at = (path) => new URL(`../${path}`, import.meta.url);
const pack = JSON.parse(readFileSync(at("scripts/skin-pack/skin-pack.json"), "utf8"));
/** Pack id to the `data-skin` value this site has always used for it. */
const idOf = (style) => (style.id === "classic" ? "simple" : style.id);

const paws = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cg%3E%3Cellipse cx='40' cy='52' rx='11' ry='9'/%3E%3Ccircle cx='27' cy='38' r='4.5'/%3E%3Ccircle cx='36' cy='31' r='4.5'/%3E%3Ccircle cx='46' cy='31' r='4.5'/%3E%3Ccircle cx='54' cy='38' r='4.5'/%3E%3C/g%3E%3Cg transform='rotate(24 118 116)'%3E%3Cellipse cx='118' cy='122' rx='11' ry='9'/%3E%3Ccircle cx='105' cy='108' r='4.5'/%3E%3Ccircle cx='114' cy='101' r='4.5'/%3E%3Ccircle cx='124' cy='101' r='4.5'/%3E%3Ccircle cx='132' cy='108' r='4.5'/%3E%3C/g%3E%3C/svg%3E")`;
const CARDS = ':is([data-project-card] article, [data-blog-card] > div, .ld-shot-frame, #project-readme, aside > section)';
const BUTTONS = ':is(.ld-btn, :is(a, button).rounded-md, .ld-tab)';
const jetbrains = ["@fontsource/jetbrains-mono/400.css", "@fontsource/jetbrains-mono/700.css"];
const plex = ["@fontsource/ibm-plex-sans/400.css", "@fontsource/ibm-plex-sans/600.css", "@fontsource/ibm-plex-mono/400.css"];
const cat = ["@fontsource/dm-sans/400.css", "@fontsource/dm-sans/700.css", "@fontsource-variable/lexend", ...jetbrains];

/** What a style is besides its colours: fonts to load, corners, and its own few rules. */
const SHAPES = {
	codetrace: {
		about: "CodeTrace skin, from codetrace.xyz: near-black, Space Grotesk and an indigo\n * glow. Each colour after the first is a judge it reads.",
		fonts: ["@fontsource-variable/space-grotesk", ...jetbrains],
		radius: "0.7rem", weight: 600, tracking: "-0.03em",
		css: (s) => `${s} body {
	background-image: radial-gradient(900px 360px at 16% -10%, color-mix(in srgb, var(--primary) 14%, transparent), transparent 62%);
	background-attachment: fixed;
}`,
	},
	fleet: {
		about: "Fleet skin, from JetBrains Fleet: flat islands with no outline on a darker\n * frame. Comes in Fleet Purple.",
		fonts: ["@fontsource-variable/inter", ...jetbrains],
		radius: "0.625rem", weight: 600, tracking: "-0.02em",
		css: (s) => `${s} ${CARDS} {
	border-color: transparent;
	border-radius: 0.75rem;
	box-shadow: none;
}`,
	},
	zed: {
		about: "Zed skin, from the Zed editor's own themes: One, Ayu, Ayu Mirage and the\n * three Gruvboxes, set in IBM Plex.",
		fonts: plex,
		radius: "0.375rem", weight: 600, tracking: "-0.02em",
		css: (s) => `${s} ${CARDS} {
	border-radius: 0.375rem;
	box-shadow: none;
}`,
	},
	catppuccin: {
		about: "Catppuccin skin, colours straight from catppuccin/palette. Mocha, Macchiato\n * and Frappé are its dark halves; all three show Latte in light mode.",
		fonts: cat,
		radius: "0.75rem", weight: 600, tracking: "-0.015em",
		css: (s) => `${s} ${BUTTONS} {
	border-radius: 999px;
}
${s} ${CARDS} {
	border-radius: 1rem;
	box-shadow: none;
}`,
	},
	blueprint: {
		about: "Blueprint skin, a drafting sheet: grid paper, hairlines, crop marks and an\n * orange redline.",
		fonts: [...plex, "@fontsource/space-mono/400.css", "@fontsource/space-mono/700.css"],
		radius: "0.125rem", weight: 700, tracking: "-0.03em",
		css: (s) => `${s} body {
	--sheet: color-mix(in srgb, var(--primary) 9%, transparent);
	background-image:
		linear-gradient(var(--sheet) 1px, transparent 1px), linear-gradient(90deg, var(--sheet) 1px, transparent 1px),
		linear-gradient(color-mix(in srgb, var(--sheet) 55%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--sheet) 55%, transparent) 1px, transparent 1px);
	background-size: 120px 120px, 120px 120px, 24px 24px, 24px 24px;
	background-attachment: fixed;
}
/* Crop marks at the top left of every card. */
${s} ${CARDS} {
	border-color: var(--sk-edge);
	border-radius: 0.125rem;
	box-shadow: none;
	background-image: linear-gradient(var(--sk-second), var(--sk-second)), linear-gradient(var(--sk-second), var(--sk-second));
	background-size: 12px 2px, 2px 12px;
	background-position: 0 0;
	background-repeat: no-repeat;
}
${s} .ld-btn:hover {
	box-shadow: 3px 3px 0 var(--sk-second);
}`,
	},
	sketch: {
		about: "Sketch skin, from Statlift: white paper, a pen, and dashed outlines.",
		fonts: ["@fontsource/kalam/400.css", "@fontsource/kalam/700.css"],
		face: `@font-face {
	font-family: "Recursive Mono Casual";
	src: url("/fonts/recursive/Recursive-MonoCasual.woff2") format("woff2");
	font-weight: 300 1000;
	font-display: swap;
}`,
		radius: "0.75rem", weight: 400, tracking: "0",
		css: (s) => `${s} ${CARDS} {
	border: 1.5px dashed var(--border);
	border-radius: 1rem 0.75rem 1.1rem 0.7rem;
	box-shadow: none;
}
${s} [data-project-card] article:hover {
	border-color: var(--primary);
}`,
	},
	bubblegum: {
		about: "Bubblegum skin, from JIIT Campus Updates: candy papers, coloured outlines\n * and stamps in the outline's own colour.",
		fonts: ["@fontsource/antic/400.css", ...jetbrains],
		radius: "0.375rem", weight: 400, tracking: "0",
		css: (s) => `${s} ${CARDS} {
	border: 2px solid var(--sk-edge);
	box-shadow: 4px 4px 0 var(--sk-shadow);
}
${s} .ld-btn {
	border: 2px solid var(--sk-edge);
	box-shadow: 3px 3px 0 var(--sk-shadow);
}`,
	},
	meow: {
		about: "Meow skin, from git.taf.sh: the office cats. Ginger, cream, a pink nose and\n * paw prints on the page.",
		fonts: cat,
		radius: "0.9rem", weight: 700, tracking: "-0.02em",
		css: (s) => `/* The paws are a mask, so they take the accent in every colour and mode. */
${s} body::before {
	content: "";
	position: fixed;
	inset: 0;
	z-index: -1;
	pointer-events: none;
	background: var(--primary);
	opacity: 0.08;
	mask: ${paws} repeat;
}
/* :root outranks the shared body rule in studio-skin.css, whichever loads first. */
${s.replace("html", ":root")} body {
	background-color: transparent;
}
${s} ${BUTTONS} {
	border-radius: 999px;
}
${s} ${CARDS} {
	border: 1.5px solid var(--border);
	border-radius: 1.25rem;
	box-shadow: 0 3px 0 var(--border);
}
${s} ::selection {
	background: var(--sk-second);
	color: var(--sk-on-second);
}`,
	},
};

const roles = (p) => ({
	"--background": p.paper,
	"--foreground": p.ink,
	"--card": p.surface,
	"--card-foreground": p.ink,
	"--popover": p.surface,
	"--popover-foreground": p.ink,
	"--primary": p.link,
	"--primary-foreground": p.onLink,
	"--secondary": p.well,
	"--secondary-foreground": p.ink,
	"--muted": p.well,
	"--muted-foreground": p.muted,
	"--accent": p.tint,
	"--accent-foreground": p.linkStrong,
	"--destructive": p.danger,
	"--destructive-foreground": p.paper,
	"--border": p.line,
	"--input": p.line,
	"--sidebar": p.surface,
	"--sidebar-foreground": p.ink,
	"--sidebar-accent": p.well,
	"--sidebar-accent-foreground": p.ink,
	"--sidebar-border": p.line,
	"--sk-edge": p.edge,
	"--sk-second": p.highlight,
	"--sk-on-second": p.onHighlight,
});
const bubble = (p, dark) => ({ ...roles(p), "--sk-shadow": dark ? `color-mix(in srgb, ${p.paper} 45%, #000)` : `color-mix(in srgb, ${p.edge} 75%, ${p.ink})` });
const rule = (selector, vars) => `${selector} {\n${Object.entries(vars).map(([k, v]) => `\t${k}: ${v};`).join("\n")}\n}`;

for (const style of pack) {
	const shape = SHAPES[style.id];
	if (!shape) continue;
	const root = `html[data-skin="${style.id}"]`;
	const vars = style.id === "bubblegum" ? bubble : roles;
	const [first, ...rest] = style.colors;
	const out = [
		`/*\n * ${shape.about}\n * Loaded on demand. Layout.astro links this file only while the skin is on.\n *\n * GENERATED by scripts/generate-pack-skins.mjs. Edit that file or the pack.\n */`,
		shape.fonts.map((f) => `@import "${f}";`).join("\n"),
		...(shape.face ? [shape.face] : []),
		rule(root, vars(first.light, false)),
		rule(`${root}.dark`, vars(first.dark, true)),
		rule(root, {
			"--ring": "var(--primary)",
			"--sidebar-primary": "var(--primary)",
			"--sidebar-primary-foreground": "var(--primary-foreground)",
			"--sidebar-ring": "var(--primary)",
			"--chart-1": "var(--primary)",
			"--primary-color": "var(--primary)",
			"--radius": shape.radius,
			"--font-sans": style.fonts.sans,
			"--font-display": style.fonts.display,
			"--font-mono": style.fonts.mono,
			"--skin-heading-weight": shape.weight,
			"--skin-heading-tracking": shape.tracking,
		}),
		shape.css(root),
	];
	// Later colours write only what they change, with the same keys in light
	// and dark, because a light rule would otherwise beat the base's dark one.
	// Colours that agree in a mode share a rule: every Catppuccin flavour is
	// Latte by day.
	const base = { light: vars(first.light, false), dark: vars(first.dark, true) };
	const shared = new Map();
	for (const color of rest) {
		const own = { light: vars(color.light, false), dark: vars(color.dark, true) };
		const keys = Object.keys(own.light).filter((k) => own.light[k] !== base.light[k] || own.dark[k] !== base.dark[k]);
		for (const mode of ["light", "dark"]) {
			const picked = Object.fromEntries(keys.map((k) => [k, own[mode][k]]));
			const key = mode + JSON.stringify(picked);
			const selector = `${root}[data-color="${color.id}"]${mode === "dark" ? ".dark" : ""}`;
			if (shared.has(key)) shared.get(key).selectors.push(selector);
			else shared.set(key, { selectors: [selector], picked });
		}
	}
	for (const { selectors, picked } of shared.values()) out.push(rule(selectors.join(",\n"), picked));
	writeFileSync(at(`src/styles/skins/${style.id}.css`), `${out.join("\n\n")}\n`);
}

/* ---- the picker's list ---- */
const preview = (style, p) => [p.paper, p.surface, p.ink, style.id === "sleeck" ? p.highlight : style.id === "blueprint" ? p.highlight : p.accent, p.edge];
const list = pack.map((style) => ({
	id: idOf(style),
	name: style.name,
	radius: style.radius,
	edge: style.edge,
	stamp: style.stamp,
	colors: style.colors.map((c) => ({
		id: c.id,
		name: c.name,
		...(c.group && { group: c.group, groupName: c.groupName }),
		...(c.mode && { mode: c.mode, pair: c.pair }),
		light: preview(style, c.light),
		dark: preview(style, c.dark),
	})),
}));
writeFileSync(
	at("src/lib/skin-list.ts"),
	`// GENERATED by scripts/generate-pack-skins.mjs. The types and helpers are in skins.ts.
import type { SkinStyle } from "./skins";

export const SKIN_STYLES: SkinStyle[] = [
${list
	.map(
		(s) => `	{
		id: ${JSON.stringify(s.id)},
		name: ${JSON.stringify(s.name)},
		radius: ${s.radius},
		edge: ${JSON.stringify(s.edge)},
		stamp: ${s.stamp},
		colors: [
${s.colors.map((c) => `			${JSON.stringify(c)},`).join("\n")}
		],
	},`,
	)
	.join("\n")}
];
`,
);
console.log(`wrote ${Object.keys(SHAPES).length} skins and a list of ${list.length} styles, ${list.reduce((n, s) => n + s.colors.length, 0)} colours`);
