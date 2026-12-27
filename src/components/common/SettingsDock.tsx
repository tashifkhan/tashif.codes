"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
	AnimatePresence,
	MotionGlobalConfig,
	motion,
	useDragControls,
	useReducedMotion,
} from "motion/react";
import {
	ChevronDown,
	Monitor,
	Moon,
	Sun,
	Turtle,
	Vibrate,
	VibrateOff,
	X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	hapticsEnabled,
	setHapticsEnabled,
	trigger,
} from "@/lib/haptics";
import {
	motionReduced,
	reduceMotionKey,
	setReduceMotion,
	systemReducesMotion,
} from "@/lib/motion";
import { cn } from "@/lib/utils";
import {
	DEFAULT_SKIN,
	SKIN_COLORS_KEY,
	SKIN_KEY,
	SKIN_STYLES,
	groupsOf,
	shownColor,
	styleOf,
	type Mode,
	type SkinColor,
	type SkinId,
	type SkinStyle,
} from "@/lib/skins";

type ThemeMode = "light" | "dark" | "system";
type Skin = SkinId;

/** Stylesheets for the styles that load on demand, set by Layout.astro. */
declare global {
	interface Window {
		__skinCss?: Record<string, string>;
	}
}

const MODES = [
	{ value: "light", label: "Light", icon: Sun },
	{ value: "dark", label: "Dark", icon: Moon },
	{ value: "system", label: "System", icon: Monitor },
] as const;

/** Phones get a bottom sheet instead of the corner panel. */
const PHONE = "(max-width: 639px)";
/** The styles on show before the reader asks for all of them. */
const FEATURED = 5;

function readMode(): ThemeMode {
	if (typeof window === "undefined") return "system";
	const stored = localStorage.getItem("theme");
	return stored === "dark" || stored === "light" || stored === "system"
		? stored
		: "system";
}

function readSkin(): Skin {
	if (typeof document === "undefined") return "studio";
	const current = document.documentElement.dataset.skin;
	return SKIN_STYLES.some((style) => style.id === current)
		? (current as Skin)
		: DEFAULT_SKIN;
}

function readSavedColors(): Record<string, string> {
	try {
		return JSON.parse(localStorage.getItem(SKIN_COLORS_KEY) || "{}") ?? {};
	} catch {
		return {};
	}
}

/** The colour combo a style is showing: its saved one, or its first. */
function colorFor(skin: Skin): string {
	const style = styleOf(skin);
	const saved = readSavedColors()[skin];
	return style.colors.some((c) => c.id === saved) ? saved : style.colors[0].id;
}

function systemIsDark(): boolean {
	return matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolvedDark(mode: ThemeMode): boolean {
	return mode === "dark" || (mode === "system" && systemIsDark());
}

function applyMode(mode: ThemeMode) {
	const root = document.documentElement;
	const dark = resolvedDark(mode);
	root.classList.toggle("dark", dark);
	root.style.colorScheme = dark ? "dark" : "light";
	root.dataset.themeMode = mode;
	try {
		localStorage.setItem("theme", mode);
	} catch {}
}

/**
 * Links a lazy skin's stylesheet and resolves once it has loaded, so the
 * switch never shows a half-styled page. Simple and studio resolve at once.
 */
function loadSkin(skin: Skin): Promise<void> {
	const href = window.__skinCss?.[skin];
	if (!href || document.querySelector(`link[data-skin-css="${skin}"]`)) {
		return Promise.resolve();
	}
	return new Promise((resolve) => {
		const link = document.createElement("link");
		link.rel = "stylesheet";
		link.dataset.skinCss = skin;
		link.href = href;
		link.onload = () => resolve();
		// A failed load still switches, to the base palette, instead of hanging.
		link.onerror = () => resolve();
		document.head.append(link);
	});
}

/** Sets a style's colour combo. The first combo is the default: no attribute. */
function applyColor(skin: Skin, color: string, save = true) {
	const root = document.documentElement;
	if (color === styleOf(skin).colors[0].id) delete root.dataset.color;
	else root.dataset.color = color;
	if (!save) return;
	try {
		localStorage.setItem(
			SKIN_COLORS_KEY,
			JSON.stringify({ ...readSavedColors(), [skin]: color }),
		);
	} catch {}
}

function applySkin(skin: Skin) {
	document.documentElement.dataset.skin = skin;
	// Only the active skin's stylesheet stays linked.
	document
		.querySelectorAll(`link[data-skin-css]:not([data-skin-css="${skin}"])`)
		.forEach((link) => link.remove());
	applyColor(skin, colorFor(skin), false);
	try {
		localStorage.setItem(SKIN_KEY, skin);
	} catch {}
}

function runViewTransition(
	kind: "theme" | "skin",
	origin: HTMLElement,
	update: () => void,
) {
	const root = document.documentElement;
	const reduced = motionReduced();
	const supportsTypes =
		typeof CSS !== "undefined" &&
		CSS.supports(`selector(:active-view-transition-type(${kind}))`);

	if (!document.startViewTransition || reduced) {
		update();
		return;
	}

	const box = origin.getBoundingClientRect();
	const x = box.left + box.width / 2;
	const y = box.top + box.height / 2;
	const radius = Math.hypot(
		Math.max(x, innerWidth - x),
		Math.max(y, innerHeight - y),
	);

	root.style.setProperty("--vt-x", `${x}px`);
	root.style.setProperty("--vt-y", `${y}px`);
	root.style.setProperty("--vt-r", `${radius}px`);
	const attribute = kind === "theme" ? "themeSwitch" : "skinSwitch";
	root.dataset[attribute] = "";

	try {
		// Older view-transition implementations do not understand types.
		// They still get the same reveal through the data-attribute
		// fallback selectors in studio-skin.css.
		const transition = document.startViewTransition(
			supportsTypes
				? ({ update, types: [kind] } as unknown as () => void)
				: update,
		);
		transition.finished.finally(() => {
			delete root.dataset[attribute];
		});
	} catch {
		delete root.dataset[attribute];
		update();
	}
}

export default function SettingsDock() {
	const [mounted, setMounted] = useState(false);
	const [mode, setMode] = useState<ThemeMode>("system");
	const [skin, setSkin] = useState<Skin>(DEFAULT_SKIN);
	const [color, setColor] = useState<string>(SKIN_STYLES[0].colors[0].id);
	const [hapticsOn, setHapticsOn] = useState(false);
	const [reduceOn, setReduceOn] = useState(false);
	const [systemReduce, setSystemReduce] = useState(false);
	const [expanded, setExpanded] = useState(true);
	const [visible, setVisible] = useState(true);
	const [phone, setPhone] = useState(false);
	const [dark, setDark] = useState(false);
	// The panel that opens itself on arrival stays short. Opened by hand, it
	// shows every style.
	const [showAll, setShowAll] = useState(false);
	const sheetDrag = useDragControls();
	const openButton = useRef<HTMLButtonElement | null>(null);
	const idleTimer = useRef<number | null>(null);
	const prefersReduced = useReducedMotion() || reduceOn;

	const pageScrollTop = () =>
		window.scrollY ||
		document.documentElement.scrollTop ||
		document.body.scrollTop ||
		0;

	useEffect(() => {
		const sync = () => {
			setMode(readMode());
			setDark(resolvedDark(readMode()));
			setSkin(readSkin());
			setColor(colorFor(readSkin()));
			setHapticsOn(hapticsEnabled());
			setReduceOn(motionReduced());
			setSystemReduce(systemReducesMotion());
		};

		// Never open by itself on a phone: the sheet covers the page.
		const phoneQuery = matchMedia(PHONE);
		const schemeQuery = matchMedia("(prefers-color-scheme: dark)");
		const onPhone = () => {
			setPhone(phoneQuery.matches);
			if (phoneQuery.matches) setExpanded(false);
		};
		sync();
		setPhone(phoneQuery.matches);
		setExpanded(!phoneQuery.matches && pageScrollTop() < 96);
		setMounted(true);

		const onHaptics = () => setHapticsOn(hapticsEnabled());
		const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
		const onStorage = (event: StorageEvent) => {
			if (
				event.key === "theme" ||
				event.key === SKIN_KEY ||
				event.key === SKIN_COLORS_KEY ||
				event.key === "site-haptics-enabled" ||
				event.key === reduceMotionKey
			) {
				if (event.key === reduceMotionKey) {
					document.documentElement.toggleAttribute(
						"data-reduce-motion",
						event.newValue === "true",
					);
				}
				sync();
			}
		};
		const onPageLoad = () => {
			setShowAll(false);
			setExpanded(!phoneQuery.matches && pageScrollTop() < 96);
			setVisible(true);
		};

		window.addEventListener("haptics-preference-change", onHaptics);
		window.addEventListener("storage", onStorage);
		window.addEventListener("motion-preference-change", sync);
		motionQuery.addEventListener("change", sync);
		schemeQuery.addEventListener("change", sync);
		phoneQuery.addEventListener("change", onPhone);
		document.addEventListener("astro:page-load", onPageLoad);

		return () => {
			window.removeEventListener("haptics-preference-change", onHaptics);
			window.removeEventListener("storage", onStorage);
			window.removeEventListener("motion-preference-change", sync);
			motionQuery.removeEventListener("change", sync);
			schemeQuery.removeEventListener("change", sync);
			phoneQuery.removeEventListener("change", onPhone);
			document.removeEventListener("astro:page-load", onPageLoad);
		};
	}, []);

	// Motion-driven islands (charts, tooltips) skip their animations too.
	useEffect(() => {
		MotionGlobalConfig.skipAnimations = reduceOn;
	}, [reduceOn]);

	useEffect(() => {
		if (!expanded) return;

		const closeOnOutsidePress = (event: PointerEvent) => {
			const target = event.target;
			if (target instanceof Element && target.closest("[data-settings-dock]")) {
				return;
			}
			setExpanded(false);
		};

		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			setExpanded(false);
			requestAnimationFrame(() => openButton.current?.focus());
		};

		document.addEventListener("pointerdown", closeOnOutsidePress, true);
		document.addEventListener("keydown", closeOnEscape);
		return () => {
			document.removeEventListener("pointerdown", closeOnOutsidePress, true);
			document.removeEventListener("keydown", closeOnEscape);
		};
	}, [expanded]);

	// The page behind the sheet stays put.
	const sheetOpen = phone && expanded;
	useEffect(() => {
		if (!sheetOpen) return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = "hidden";
		return () => {
			root.style.overflow = before;
		};
	}, [sheetOpen]);

	useEffect(() => {
		if (!expanded || pageScrollTop() < 96) return;

		const timer = window.setTimeout(() => {
			const dock = document.querySelector("[data-settings-dock]");
			if (
				dock instanceof HTMLElement &&
				(dock.matches(":hover") || dock.contains(document.activeElement))
			) {
				return;
			}
			setExpanded(false);
		}, 5000);

		return () => window.clearTimeout(timer);
	}, [expanded]);

	useEffect(() => {
		let wasScrolling = false;
		// Docs pages scroll inside a nested pane, so window.scrollY stays 0
		// there. Track the offset of whichever element actually scrolled, or
		// the dock thinks it is back at the top and re-opens after every scroll.
		let scrollTop = pageScrollTop();
		let fromDocument = true;
		// A wheel at the edge of a nested pane fires no scroll event; if the
		// page itself can't scroll, that wheel must not count as "at the top".
		const documentScrolls = () =>
			document.documentElement.scrollHeight > window.innerHeight + 1;

		const onScroll = (event: Event) => {
			// Scrolling the picker's own list is not scrolling the page.
			if (event.target instanceof Element && event.target.closest("[data-settings-dock]")) return;
			if (event.type === "scroll") {
				const target = event.target;
				fromDocument = !(
					target instanceof Element &&
					target !== document.documentElement &&
					target !== document.body
				);
				scrollTop = fromDocument
					? pageScrollTop()
					: (target as Element).scrollTop;
			}

			if (!wasScrolling) {
				wasScrolling = true;
				setVisible(false);
			}

			if (idleTimer.current) window.clearTimeout(idleTimer.current);
			idleTimer.current = window.setTimeout(() => {
				wasScrolling = false;
				// Scrolling only ever collapses the dock. It opens again only
				// when the reader returns to the top of the page itself.
				if (scrollTop >= 96) setExpanded(false);
				else if (fromDocument && documentScrolls() && !matchMedia(PHONE).matches) {
					setExpanded(true);
				}
				setVisible(true);
			}, 220);
		};

		window.addEventListener("scroll", onScroll, { passive: true });
		// Capture scrolls inside nested scrollers too, not just window scroll.
		document.addEventListener("scroll", onScroll, {
			passive: true,
			capture: true,
		});
		window.addEventListener("touchmove", onScroll, { passive: true });
		window.addEventListener("wheel", onScroll, { passive: true });

		return () => {
			window.removeEventListener("scroll", onScroll);
			document.removeEventListener("scroll", onScroll, true);
			window.removeEventListener("touchmove", onScroll);
			window.removeEventListener("wheel", onScroll);
			if (idleTimer.current) window.clearTimeout(idleTimer.current);
		};
	}, []);

	const chooseMode = (
		next: ThemeMode,
		event: MouseEvent<HTMLButtonElement>,
	) => {
		if (next === mode) {
			trigger("selection");
			return;
		}

		trigger("selection");
		runViewTransition("theme", event.currentTarget, () => {
			applyMode(next);
			setMode(next);
			setDark(resolvedDark(next));
		});
	};

	const chooseSkin = (
		next: Skin,
		event: MouseEvent<HTMLButtonElement>,
	) => {
		if (next === skin) {
			trigger("selection");
			return;
		}

		trigger("selection");
		const origin = event.currentTarget;
		// Fetch the stylesheet first, then reveal the new look in one wipe.
		void loadSkin(next).then(() => {
			runViewTransition("skin", origin, () => {
				applySkin(next);
				setSkin(next);
				setColor(colorFor(next));
			});
		});
	};

	const chooseColor = (
		next: SkinColor,
		event: MouseEvent<HTMLButtonElement>,
	) => {
		trigger("selection");
		// Mocha has no light half. Picking it in light mode turns the lights off.
		const flips = next.mode !== undefined && next.mode !== (dark ? "dark" : "light");
		if (next.id === color && !flips) return;
		runViewTransition("skin", event.currentTarget, () => {
			applyColor(skin, next.id);
			setColor(next.id);
			if (flips && next.mode) {
				applyMode(next.mode);
				setMode(next.mode);
				setDark(next.mode === "dark");
			}
		});
	};

	const toggleHaptics = () => {
		const next = !hapticsOn;
		setHapticsEnabled(next);
		setHapticsOn(next);
		if (next) trigger("selection");
	};

	const toggleReduceMotion = () => {
		trigger("selection");
		setReduceMotion(!document.documentElement.hasAttribute("data-reduce-motion"));
	};

	const transition = prefersReduced
		? { duration: 0 }
		: { type: "spring" as const, stiffness: 380, damping: 30 };

	if (!mounted) return null;

	const now: Mode = dark ? "dark" : "light";
	const style = styleOf(skin);
	const shown = shownColor(style, color, now);
	const groups = groupsOf(style, shown);
	const swatches = style.colors.filter((c) => c.group === shown.group);
	const everyStyle = phone || showAll;
	// The short row always includes the style that is on.
	const featured = SKIN_STYLES.slice(0, FEATURED);
	const tiles = everyStyle
		? SKIN_STYLES
		: featured.includes(style)
			? featured
			: [...featured.slice(0, FEATURED - 1), style];

	const open = () => {
		trigger("selection");
		setShowAll(true);
		setExpanded(true);
	};
	const close = () => {
		trigger("selection");
		setExpanded(false);
		requestAnimationFrame(() => openButton.current?.focus({ preventScroll: true }));
	};

	const card =
		"rounded-[1.35rem] border border-border/60 bg-background/45 max-sm:bg-background/60";
	const label = "text-[11px] font-medium tracking-wide text-muted-foreground max-sm:text-xs";

	const controls = (
		<>
			<div
				role="radiogroup"
				aria-label="Theme mode"
				className="grid grid-cols-3 gap-1 rounded-[1.25rem] bg-muted/60 p-1"
			>
				{MODES.map(({ value, label: name, icon: Icon }) => {
					const active = mode === value;
					return (
						<Button
							key={value}
							type="button"
							role="radio"
							aria-checked={active}
							aria-label={`${name} theme`}
							title={`${name} theme`}
							data-haptic="manual"
							variant={active ? "default" : "ghost"}
							size="sm"
							onClick={(event) => chooseMode(value, event)}
							className={cn(
								"h-9 gap-1.5 rounded-[1rem] px-2 text-[11px] font-medium max-sm:h-11 max-sm:text-sm",
								active
									? "shadow-sm"
									: "text-muted-foreground hover:bg-background/60",
							)}
						>
							<Icon className="h-3.5 w-3.5 max-sm:h-4 max-sm:w-4" />
							<span>{name}</span>
						</Button>
					);
				})}
			</div>

			<div className={cn(card, "mt-2 p-2.5 max-sm:mt-3 max-sm:p-3")}>
				<div className="flex items-center justify-between gap-3">
					<p id="dock-style-label" className={label}>
						Style
					</p>
					{!phone && (
						<button
							type="button"
							aria-expanded={showAll}
							data-haptic="manual"
							onClick={() => {
								trigger("selection");
								setShowAll((value) => !value);
							}}
							className="-my-1 inline-flex h-7 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-foreground outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring"
						>
							{showAll ? "Fewer" : `All ${SKIN_STYLES.length}`}
							<ChevronDown
								className={cn("h-3 w-3 transition-transform", showAll && "rotate-180")}
							/>
						</button>
					)}
					{phone && (
						<p className="truncate text-xs font-medium text-foreground">{style.name}</p>
					)}
				</div>
				<div
					role="radiogroup"
					aria-labelledby="dock-style-label"
					className="mt-2 grid grid-cols-5 gap-1 max-sm:grid-cols-4 max-sm:gap-1.5"
				>
					{tiles.map((option) => (
						<StyleTile
							key={option.id}
							style={option}
							// Each tile previews the colour that style would open with.
							color={shownColor(
								option,
								option.id === skin ? color : colorFor(option.id),
								now,
							)}
							mode={now}
							active={option.id === skin}
							onPick={(event) => chooseSkin(option.id, event)}
						/>
					))}
				</div>
			</div>

			<div className={cn(card, "mt-2 p-2.5 max-sm:p-3")}>
				<div className="flex items-baseline justify-between gap-3">
					<p id="dock-color-label" className={label}>
						Colour
					</p>
					<p className="truncate text-xs font-medium text-foreground" aria-live="polite">
						{shown.name}
					</p>
				</div>
				{groups.length > 0 && (
					<div
						role="radiogroup"
						aria-label="Flavour"
						className="mt-2 grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-muted/60 p-1"
					>
						{groups.map((option) => {
							const active = option.group === shown.group;
							return (
								<button
									key={option.group}
									type="button"
									role="radio"
									aria-checked={active}
									data-haptic="manual"
									onClick={(event) => chooseColor(option, event)}
									className={cn(
										"h-7 truncate rounded-lg px-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring max-sm:h-10 max-sm:text-[13px]",
										active
											? "bg-card text-foreground shadow-sm ring-1 ring-border"
											: "text-muted-foreground hover:text-foreground",
									)}
								>
									{option.groupName}
								</button>
							);
						})}
					</div>
				)}
				<div
					role="radiogroup"
					aria-labelledby="dock-color-label"
					className="mt-2 flex flex-wrap items-center gap-2 p-1 max-sm:mt-3"
				>
					{swatches.map((option) => {
						const active = option.id === shown.id;
						const [paper, , , accent] = option[option.mode ?? now];
						return (
							<button
								key={option.id}
								type="button"
								role="radio"
								aria-checked={active}
								aria-label={option.name}
								title={option.name}
								data-haptic="manual"
								onClick={(event) => chooseColor(option, event)}
								className={cn(
									"size-7 rounded-full outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring max-sm:size-8",
									active &&
										"ring-2 ring-foreground/75 ring-offset-2 ring-offset-card",
								)}
							>
								{/* Paper on one half, accent on the other: the colour at a glance. */}
								<span
									className="block size-full rounded-full ring-1 ring-foreground/20"
									style={{
										background: `linear-gradient(135deg, ${paper} 0 50%, ${accent} 50% 100%)`,
									}}
								/>
							</button>
						);
					})}
				</div>
			</div>

			<div className="mt-2 grid grid-cols-2 gap-2">
				<div className={cn(card, "flex items-center justify-between gap-2 py-1.5 pl-3 pr-1.5")}>
					<p className={cn(label, "flex min-w-0 items-center gap-2")}>
						{hapticsOn ? (
							<Vibrate className="h-3.5 w-3.5 shrink-0 text-primary" />
						) : (
							<VibrateOff className="h-3.5 w-3.5 shrink-0" />
						)}
						<span className="truncate">Haptics</span>
					</p>
					<Switch
						on={hapticsOn}
						label="Haptic feedback"
						title={`Haptic feedback ${hapticsOn ? "on" : "off"}`}
						onToggle={toggleHaptics}
					/>
				</div>

				<div className={cn(card, "flex items-center justify-between gap-2 py-1.5 pl-3 pr-1.5")}>
					<p className={cn(label, "flex min-w-0 items-center gap-2")}>
						<Turtle className={cn("h-3.5 w-3.5 shrink-0", reduceOn && "text-primary")} />
						<span className="truncate">Less motion</span>
					</p>
					<Switch
						on={reduceOn}
						label="Reduce motion"
						title={
							systemReduce
								? "Reduced by your system setting"
								: `Reduce motion ${reduceOn ? "on" : "off"}`
						}
						disabled={systemReduce}
						onToggle={toggleReduceMotion}
					/>
				</div>
			</div>
		</>
	);

	return (
		<div data-settings-dock className="print:hidden">
			{/* Phones: a sheet from the bottom edge, over a dimmed page. */}
			<AnimatePresence initial={false}>
				{sheetOpen && (
					<motion.div
						key="scrim"
						aria-hidden="true"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: prefersReduced ? 0 : 0.2 }}
						onClick={close}
						className="fixed inset-0 z-[9998] bg-black/45"
					/>
				)}
				{sheetOpen && (
					<motion.div
						key="sheet"
						role="dialog"
						aria-modal="true"
						aria-label="Appearance"
						initial={prefersReduced ? false : { y: "100%" }}
						animate={{ y: 0 }}
						exit={prefersReduced ? { opacity: 0 } : { y: "100%" }}
						transition={
							prefersReduced
								? { duration: 0 }
								: { type: "spring", stiffness: 420, damping: 42 }
						}
						drag="y"
						dragControls={sheetDrag}
						dragListener={false}
						dragConstraints={{ top: 0, bottom: 0 }}
						dragElastic={{ top: 0, bottom: 0.8 }}
						onDragEnd={(_, info) => {
							if (info.offset.y > 90 || info.velocity.y > 500) close();
						}}
						className="fixed inset-x-0 bottom-0 z-[9999] flex max-h-[88dvh] flex-col rounded-t-[1.75rem] border-t border-border bg-card text-card-foreground shadow-[0_-18px_50px_-20px_rgba(0,0,0,0.5)]"
					>
						{/* Drag the header down to close. */}
						<div
							onPointerDown={(event) => sheetDrag.start(event)}
							className="shrink-0 cursor-grab touch-none px-4 pb-2 pt-2.5 active:cursor-grabbing"
						>
							<span
								aria-hidden="true"
								className="mx-auto block h-1 w-10 rounded-full bg-muted-foreground/35"
							/>
							<div className="mt-1.5 flex items-center justify-between">
								<span className="flex items-center gap-2 text-base font-semibold">
									<ThemeMark className="h-4 w-4" />
									Appearance
								</span>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									aria-label="Close appearance settings"
									data-haptic="manual"
									autoFocus
									onPointerDown={(event) => event.stopPropagation()}
									onClick={close}
									className="-mr-2 h-11 w-11 rounded-full text-muted-foreground"
								>
									<X className="h-5 w-5" />
								</Button>
							</div>
						</div>
						<div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
							{controls}
						</div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* The button waits, unseen, under the open sheet, so focus can return to it. */}
			<div className={cn("fixed bottom-4 left-4 z-[70] sm:bottom-6 sm:left-6", sheetOpen && "invisible")}>
				<AnimatePresence mode="wait" initial={false}>
					{visible && expanded && !phone && (
						<motion.div
							key="expanded"
							role="group"
							aria-label="Appearance and haptics"
							initial={
								prefersReduced
									? false
									: { opacity: 0, y: 14, scale: 0.92 }
							}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, y: 12, scale: 0.6 }}
							transition={transition}
							className="max-h-[calc(100dvh-3rem)] w-[24rem] origin-bottom-left overflow-y-auto overscroll-contain rounded-[2rem] border border-border/60 bg-card/80 p-2.5 shadow-[0_24px_70px_-24px_rgba(0,0,0,0.55)] ring-1 ring-white/10 backdrop-blur-2xl"
						>
							<div className="mb-1.5 flex items-center justify-between px-1.5">
								<div className="flex items-center gap-1.5">
									<ThemeMark className="h-3 w-3 text-muted-foreground" />
									<span className={label}>Appearance</span>
								</div>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									aria-label="Collapse appearance settings"
									title="Collapse"
									data-haptic="manual"
									onClick={close}
									className="-mr-1 h-9 w-9 rounded-full text-muted-foreground"
								>
									<ChevronDown className="h-3.5 w-3.5" />
								</Button>
							</div>
							{controls}
						</motion.div>
					)}

					{visible && (!expanded || phone) && (
						<motion.div
							key="collapsed"
							initial={prefersReduced ? false : { opacity: 0, scale: 0.5, y: 8 }}
							animate={{ opacity: 1, scale: 1, y: 0 }}
							exit={{ opacity: 0, scale: 0.5 }}
							transition={transition}
							className="w-fit"
						>
							<Button
								ref={openButton}
								type="button"
								aria-label="Open appearance settings"
								aria-expanded={expanded}
								title="Appearance and haptics"
								data-haptic="manual"
								variant="ghost"
								size="icon"
								onClick={open}
								className="group h-[52px] w-[52px] rounded-full border border-border/60 bg-card/70 text-foreground shadow-xl ring-1 ring-white/10 backdrop-blur-2xl hover:bg-card/90"
							>
								<ThemeMark className="h-6 w-6 transition-transform duration-500 ease-out group-hover:rotate-180" />
							</Button>
						</motion.div>
					)}
				</AnimatePresence>
			</div>
		</div>
	);
}

/** A style as a tiny page: its paper, with a card in its own corners, edge and shadow. */
function StyleTile({
	style,
	color,
	mode,
	active,
	onPick,
}: {
	style: SkinStyle;
	color: SkinColor;
	mode: Mode;
	active: boolean;
	onPick: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
	const [paper, card, ink, accent, edge] = color[mode];
	const soft = `color-mix(in srgb, ${ink} 22%, ${card})`;
	const edges = {
		ink: `1.5px solid ${edge}`,
		line: `1px solid ${edge}`,
		dash: `1.5px dashed ${soft}`,
		hair: `1px solid ${soft}`,
		none: "none",
	};
	return (
		<button
			type="button"
			role="radio"
			aria-checked={active}
			data-haptic="manual"
			onClick={onPick}
			className={cn(
				"group/style flex min-w-0 flex-col items-stretch gap-1.5 rounded-xl px-0.5 pb-1.5 pt-0.5 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
				active ? "bg-foreground/10" : "hover:bg-foreground/5",
			)}
		>
			<span
				aria-hidden="true"
				className={cn(
					"relative block h-11 overflow-hidden rounded-lg ring-1 max-sm:h-13",
					active ? "ring-2 ring-primary" : "ring-foreground/15",
				)}
				style={{ backgroundColor: paper }}
			>
				<span
					className="absolute inset-x-1.5 bottom-[-6px] top-2 block px-1.5 pt-1.5"
					style={{
						backgroundColor: card,
						borderRadius: style.radius,
						border: edges[style.edge],
						boxShadow: style.stamp ? `2px 2px 0 ${edge}` : "none",
					}}
				>
					<span
						className="block h-1.5 w-6"
						style={{
							backgroundColor: accent,
							borderRadius: style.radius > 8 ? 999 : style.radius / 3,
						}}
					/>
					<span className="mt-1 block h-1 w-full rounded-full" style={{ backgroundColor: soft }} />
					<span className="mt-1 block h-1 w-2/3 rounded-full" style={{ backgroundColor: soft }} />
				</span>
			</span>
			<span
				className={cn(
					"truncate text-[10px] leading-tight tracking-tight max-sm:text-[11.5px]",
					active
						? "font-semibold text-foreground"
						: "text-muted-foreground group-hover/style:text-foreground",
				)}
			>
				{style.name}
			</span>
		</button>
	);
}

function Switch({
	on,
	label,
	title,
	disabled = false,
	onToggle,
}: {
	on: boolean;
	label: string;
	title: string;
	disabled?: boolean;
	onToggle: () => void;
}) {
	return (
		<Button
			type="button"
			role="switch"
			aria-checked={on}
			aria-label={label}
			title={title}
			data-haptic="manual"
			variant="ghost"
			disabled={disabled}
			onClick={onToggle}
			className="h-8 rounded-full px-1.5"
		>
			<span
				className={cn(
					"relative h-5 w-9 rounded-full transition-colors",
					on ? "bg-primary" : "bg-muted-foreground/25",
				)}
			>
				<span
					className={cn(
						"absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm ring-1 ring-black/10 transition-transform",
						on ? "translate-x-4" : "translate-x-0",
					)}
				/>
			</span>
		</Button>
	);
}

/** A split swatch: the light/dark half in the text colour, the other half in
    the skin's accent. Stands for the whole dock without a separate dot. */
function ThemeMark({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
			<path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" />
			<path d="M12 3a9 9 0 0 1 0 18Z" fill="var(--primary)" />
			<circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
		</svg>
	);
}
