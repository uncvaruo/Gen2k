import { useState } from "react";

// ─── Versioning ──────────────────────────────────────────────────────────────
const SCRIPT_VERSION = "2.1";
const TUNED_FOR_PATCH = "2K26 Title Update 6 (Jun 2026)"; // update when 2K patches shooting
const GEN_DATE = new Date().toISOString().slice(0, 10);

const POSITIONS = ["Point Guard","Shooting Guard","Small Forward","Power Forward","Center"];
const ARCHETYPES = {
  "Point Guard":     ["Playmaker","Slasher","Shot Creator","3-Level Scorer","Pass-First"],
  "Shooting Guard":  ["Sharpshooter","Slasher","Two-Way","Shot Creator","3-Level Scorer"],
  "Small Forward":   ["Wing Scorer","3-and-D","Slasher","Two-Way","Playmaker"],
  "Power Forward":   ["Stretch Big","Two-Way","Inside Scorer","Slasher","Facilitator"],
  "Center":          ["Rim Protector","Stretch Big","Inside Scorer","Two-Way","Facilitator"],
};
const BADGE_TIERS = ["S","A","B","C","None"];

// ─── Preset starter builds (for members who don't know exact attributes) ─────
const PRESETS = {
  "6'3 Sniper": {
    controller: "PS", position: "Shooting Guard", archetype: "Sharpshooter",
    jumpshot: "Steph Curry", releaseSpeed: 75,
    stats: { shooting3: 92, midrange: 85, ball_handle: 80, speed: 85, strength: 50 },
    badges: { hotzone: "A", greenmachine: "B", heatcheck: "A" },
  },
  "6'4 2-Way Guard": {
    controller: "PS", position: "Point Guard", archetype: "Two-Way",
    jumpshot: "Kobe Bryant", releaseSpeed: 60,
    stats: { shooting3: 84, midrange: 80, ball_handle: 88, speed: 88, strength: 60 },
    badges: { hotzone: "B", greenmachine: "C", heatcheck: "B" },
  },
  "6'7 Playmaker": {
    controller: "PS", position: "Small Forward", archetype: "Playmaker",
    jumpshot: "Jayson Tatum", releaseSpeed: 50,
    stats: { shooting3: 80, midrange: 78, ball_handle: 90, speed: 82, strength: 65 },
    badges: { hotzone: "C", greenmachine: "C", heatcheck: "C" },
  },
  "6'9 Slasher": {
    controller: "PS", position: "Small Forward", archetype: "Slasher",
    jumpshot: "Michael Jordan", releaseSpeed: 55,
    stats: { shooting3: 74, midrange: 80, ball_handle: 82, speed: 84, strength: 75 },
    badges: { hotzone: "C", greenmachine: "None", heatcheck: "C" },
  },
  "6'10 Stretch Big": {
    controller: "PS", position: "Power Forward", archetype: "Stretch Big",
    jumpshot: "Dirk Nowitzki", releaseSpeed: 45,
    stats: { shooting3: 86, midrange: 82, ball_handle: 65, speed: 70, strength: 80 },
    badges: { hotzone: "B", greenmachine: "C", heatcheck: "B" },
  },
  "7'0 Rim Protector": {
    controller: "PS", position: "Center", archetype: "Rim Protector",
    jumpshot: "Jonathan Isaac", releaseSpeed: 50,
    stats: { shooting3: 72, midrange: 75, ball_handle: 55, speed: 68, strength: 90 },
    badges: { hotzone: "None", greenmachine: "None", heatcheck: "None" },
  },
};


// Real 2K26 jumpshot bases with measured delay offsets (ms) and insta-hold offsets
// delay: negative = earlier release (faster base), positive = later release (slower base)
// insta: adjustment to Insta_Hold_ms for catch-and-shoot feel
// req: attribute requirement note shown to user
const JUMPSHOT_DATA = {
  // ── Guards / Small (up to 6'4) ──────────────────────────────────────────
  "Steph Curry":        { delay: -28, insta: -80, speed: "Very Fast", req: "93+ 3PT or Mid" },
  "Klay Thompson":      { delay: -20, insta: -55, speed: "Very Fast", req: "No req" },
  "Damian Lillard":     { delay: -16, insta: -45, speed: "Fast",      req: "No req" },
  "Kyrie Irving":       { delay: -14, insta: -40, speed: "Fast",      req: "No req" },
  "Trae Young":         { delay: -10, insta: -30, speed: "Fast",      req: "No req" },
  "Anfernee Simons":    { delay: -18, insta: -50, speed: "Very Fast", req: "No req" },
  "SGA (Base)":         { delay: -12, insta: -35, speed: "Fast",      req: "No req" },
  "Pro Two":            { delay:   0, insta:   0, speed: "Normal",    req: "No req" },
  // ── Wings / Mid-Size (6'5–6'9) ─────────────────────────────────────────
  "Kobe Bryant":        { delay: -15, insta: -42, speed: "Fast",      req: "86+ Mid" },
  "Devin Booker":       { delay: -13, insta: -38, speed: "Fast",      req: "86+ Mid" },
  "Michael Jordan":     { delay: -12, insta: -35, speed: "Fast",      req: "78+ Mid or 3PT" },
  "Ray Allen":          { delay:  -8, insta: -20, speed: "Normal",    req: "No req" },
  "KD (Kevin Durant)":  { delay:  -5, insta: -10, speed: "Normal",    req: "No req" },
  "Jayson Tatum":       { delay:  -6, insta: -15, speed: "Normal",    req: "No req" },
  "KCP (Base)":         { delay: -16, insta: -44, speed: "Fast",      req: "86+ Mid or 3PT" },
  // ── Bigs (6'10+) ────────────────────────────────────────────────────────
  "Jonathan Isaac":     { delay: -22, insta: -60, speed: "Very Fast", req: "72+ Mid or 3PT, 6'10+" },
  "Dirk Nowitzki":      { delay:   8, insta:  20, speed: "Slow",      req: "No req, 6'10+" },
  "Karl-Anthony Towns": { delay:  -5, insta: -10, speed: "Normal",    req: "No req, 6'10+" },
  "Wembanyama":         { delay:  12, insta:  30, speed: "Slow",      req: "No req, 6'10+" },
  // ── Custom / other ──────────────────────────────────────────────────────
  "Custom / Unknown":   { delay:   0, insta:   0, speed: "Normal",    req: "Set manually on device" },
};

const JUMPSHOTS = Object.keys(JUMPSHOT_DATA);

function calcValues(build) {
  const { position, archetype, shooting3, midrange, ball_handle, speed, strength, badges, jumpshot } = build;
  const isShooter = ["Sharpshooter","3-Level Scorer","Shot Creator","Wing Scorer","3-and-D"].includes(archetype);
  const isSlasher = ["Slasher","Two-Way","Inside Scorer","Rim Protector"].includes(archetype);
  const isBig     = ["Center","Power Forward"].includes(position);
  const isPG      = position === "Point Guard";

  const js = JUMPSHOT_DATA[jumpshot] || JUMPSHOT_DATA["Custom / Unknown"];

  let baseDelay = isShooter
    ? Math.round(120 - ((shooting3 - 70) * 1.6))
    : Math.round(145 - ((midrange  - 65) * 1.4));

  // Apply the real jumpshot base offset
  baseDelay += js.delay;

  // Release speed setting (shot creator slider, 0=slowest 100=fastest).
  // Faster release = ball leaves hand sooner = earlier timing needed.
  // Maps across the confirmed ~200ms total timing range (2KLab: all shots fit a 200ms band).
  const relSpeed = build.releaseSpeed ?? 50;
  const releaseOffset = Math.round(((50 - relSpeed) / 50) * 30); // ±30ms across the slider
  baseDelay += releaseOffset;

  const hzB  = badges.hotzone      === "S" ? -14 : badges.hotzone      === "A" ? -9  : badges.hotzone      === "B" ? -5 : 0;
  const gmB  = badges.greenmachine === "S" ? -12 : badges.greenmachine  === "A" ? -8  : badges.greenmachine === "B" ? -4 : 0;

  // Calibration: each "greens hit late" nudges delay up, "early" nudges down (±6ms per step)
  const calibOffset = (build.calibration ?? 0) * 6;

  let Shot_Delay_ms;
  let source;
  if (build.labTiming && build.labTiming > 0) {
    // 2KLab override: user pasted their measured ideal timing — trust it directly,
    // then apply only calibration on top (their real-world result beats our estimate).
    Shot_Delay_ms = Math.max(0, Math.min(300, Math.round(build.labTiming) + calibOffset));
    source = "2KLab";
  } else {
    Shot_Delay_ms = Math.max(0, Math.min(300, baseDelay + hzB + gmB + calibOffset));
    source = "estimated";
  }

  // ── Per-shot-type timing ──────────────────────────────────────────────────
  // Different shot contexts release at different points in 2K26:
  //   Standstill / spot-up  → latest release (full gather, most time)
  //   Catch-and-shoot       → baseline (the value above)
  //   Dribble pull-up       → earliest release (momentum carries it sooner)
  // We branch off Shot_Delay_ms so calibration & lab timing still anchor everything.
  const clampD = n => Math.max(0, Math.min(300, Math.round(n)));
  const Shot_Delay_Standstill = clampD(Shot_Delay_ms + 14);
  const Shot_Delay_Catch      = clampD(Shot_Delay_ms);
  const Shot_Delay_PullUp     = clampD(Shot_Delay_ms - 16);

  const Shot_Humanizer = Math.max(10, Math.min(100, Math.round(55 - ((ball_handle - 60) * 0.5))));

  const Drift_Min = isSlasher ? -6 : isBig ? -5 : -4;
  const Drift_Max = isSlasher ?  6 : isBig ?  5 :  4;
  const Humanize_Min = isShooter ? -1 : -2;
  const Humanize_Max = isShooter ?  1 :  2;

  let instaHold = Math.round(620 - ((ball_handle - 60) * 3.5));
  instaHold += js.insta;
  const Insta_Hold_ms       = Math.max(100, Math.min(1000, instaHold));
  const Insta_Delay_ms      = Math.max(0,   Math.min(300,  Shot_Delay_ms - 10));
  const Turbo_Fades_Active  = (isSlasher || isBig) ? 1 : 0;
  const Insta_Shot_Active   = isBig ? 0 : 1;
  const Dribble_Macros_Active = (ball_handle >= 75 || isPG) ? 1 : 0;
  const Iso_LR_Profile      = ball_handle >= 80 ? 2 : ball_handle >= 70 ? 1 : 0;
  const Iso_UD_Profile      = isPG ? 1 : speed >= 80 ? 2 : 0;
  const Meter_Dunk_Active   = (isBig || (isSlasher && strength >= 70)) ? 1 : 0;
  const Stamina_Saver_Active = (isBig || speed < 72) ? 1 : 0;
  const Quickstop_Mode      = (isBig && strength >= 75) ? 2 : 1;
  const RS_Shooting_Active  = (shooting3 >= 85 || midrange >= 85) ? 1 : 0;

  return {
    Shot_Delay_ms, Shot_Delay_Standstill, Shot_Delay_Catch, Shot_Delay_PullUp,
    Shot_Humanizer, Drift_Min, Drift_Max, Humanize_Min, Humanize_Max,
    Insta_Hold_ms, Insta_Delay_ms, Turbo_Fades_Active, Insta_Shot_Active,
    Dribble_Macros_Active, Iso_LR_Profile, Iso_UD_Profile, Meter_Dunk_Active,
    Stamina_Saver_Active, Quickstop_Mode, RS_Shooting_Active, source,
  };
}

function buildGPC(build, v, controller) {
  const { position, archetype, shooting3, midrange, ball_handle, speed, strength, badges, jumpshot } = build;
  const isoLR = ["B-BREAK","ESCAPE","MOMENTUM"][v.Iso_LR_Profile];
  const isoUD = ["BTB SPAM","CURRY","D-BOOK"][v.Iso_UD_Profile];
  const qs    = ["OFF","AUTO STOP","L2 STOP"][v.Quickstop_Mode];
  const isXbox = controller === "Xbox";
  // Button labels for the in-code comments / guide (GPC internally uses PS4_ constants,
  // which the Zen auto-translates to the connected controller).
  const B = isXbox
    ? { shoot: "X", drive: "RT", post: "B", menu: "MENU", close: "B", lt: "LT", l3: "LS", r3: "RS" }
    : { shoot: "SQUARE", drive: "R2", post: "CIRCLE", menu: "OPTIONS", close: "CIRCLE", lt: "L2", l3: "L3", r3: "R3" };
  const plat = isXbox ? "Xbox (Series X|S / One)" : "PlayStation (PS5 / PS4)";

  return `/*
   COLDZ ZEN — NBA 2K26 EDITION (based on LegendsEliteV2)
   ═══════════════════════════════════════════
   Script Version : v${SCRIPT_VERSION}
   Tuned For      : ${TUNED_FOR_PATCH}
   Generated      : ${GEN_DATE}
   Timing Source  : ${v.source === "2KLab" ? "2KLab measured timing" : "Estimated + calibrated"}
   ═══════════════════════════════════════════
   Platform: ${plat}
   Build   : ${archetype} ${position}
   Shot    : ${jumpshot}
   3PT/Mid : ${shooting3} / ${midrange}  |  BH: ${ball_handle}  Spd: ${speed}  Str: ${strength}
   Badges  : Hotzone=${badges.hotzone}  GreenMachine=${badges.greenmachine}  HeatCheck=${badges.heatcheck}
   discord.gg/coldz | VIP Script Generator

   ⚠ If 2K patches shooting after the date above, regenerate your script.

   CALCULATED VALUES
   ─────────────────────────────────────────
   Shot Timing (auto-selected by shot type):
     • Standstill / spot-up = ${v.Shot_Delay_Standstill}ms  (latest release)
     • Catch-and-shoot      = ${v.Shot_Delay_Catch}ms  (baseline)
     • Dribble pull-up      = ${v.Shot_Delay_PullUp}ms  (earliest release)
   Shot_Humanizer       = ${v.Shot_Humanizer}    (stick stabilization)
   Drift range          = ${v.Drift_Min} to ${v.Drift_Max}
   Humanize range       = ${v.Humanize_Min} to ${v.Humanize_Max}
   Insta_Hold_ms        = ${v.Insta_Hold_ms}ms
   Insta_Delay_ms       = ${v.Insta_Delay_ms}ms
   Turbo Fades          = ${v.Turbo_Fades_Active ? "ON" : "OFF"}
   Insta Shot           = ${v.Insta_Shot_Active ? "ON" : "OFF"}
   Dribble Macros       = ${v.Dribble_Macros_Active ? "ON" : "OFF"}  L/R: ${isoLR}  U/D: ${isoUD}
   Meter Dunk           = ${v.Meter_Dunk_Active ? "ON" : "OFF"}
   Stamina Saver        = ${v.Stamina_Saver_Active ? "ON" : "OFF"}
   Quickstop            = ${qs}
   RS Shot Assist       = ${v.RS_Shooting_Active ? "ON" : "OFF"}

   The script reads your left stick the instant you press shoot:
   moving fast = pull-up timing, standing still = spot-up timing,
   light movement = catch-and-shoot. You don't do anything — it
   picks the right delay automatically for every shot.

   YOUR CONTROLS (${isXbox ? "Xbox" : "PlayStation"})
   ─────────────────────────────────────────
   Shoot          : ${B.shoot}
   Drive / Fade   : hold ${B.drive}
   Meter Dunk     : ${B.post} + ${B.drive} while driving
   Insta Shot     : ${B.l3} / ${B.r3} (catch & shoot)
   Open Menu      : hold ${B.lt} + ${B.menu}
   Change Values  : hold ${B.lt} + D-PAD UP/DOWN
   Close Menu     : ${B.close}

   HOW TO USE
   ─────────────────────────────────────────
   1. Paste into Zen Studio → Compile → Program to your slot
   2. Plug your ${isXbox ? "Xbox" : "PlayStation"} controller into the Cronus Zen
   3. Test in practice gym — fine-tune Shot_Delay_ms ±5ms for your display
   4. Adjust live on device: hold ${B.lt} + ${B.menu} to open menu

   NOTE: GPC uses PS4_ button names internally — the Cronus Zen
   automatically maps these to your ${isXbox ? "Xbox" : "PlayStation"} controller, so the
   buttons above are what YOU press in-game. No remapping needed.
=========================================================================================================*/

int Auto_Green_Active    = 1;
int Shot_Delay_ms        = ${v.Shot_Delay_ms};
// Per-shot-type timing — auto-selected by shot context (see shot_delay_for())
int Shot_Delay_Stand     = ${v.Shot_Delay_Standstill};   // standstill / spot-up (latest release)
int Shot_Delay_Catch     = ${v.Shot_Delay_Catch};        // catch-and-shoot (baseline)
int Shot_Delay_PullUp    = ${v.Shot_Delay_PullUp};       // dribble pull-up (earliest release)
int active_shot_delay    = ${v.Shot_Delay_Catch};        // resolved per shot at release
int Insta_Delay_ms       = ${v.Insta_Delay_ms};
int STICK_DOWN_LIMIT     = 100;
int STICK_UP_LIMIT       = -100;
int Drift_Min            = ${v.Drift_Min};
int Drift_Max            = ${v.Drift_Max};
int Humanize_Min         = ${v.Humanize_Min};
int Humanize_Max         = ${v.Humanize_Max};
int Shot_Humanizer       = ${v.Shot_Humanizer};
int Turbo_Fades_Active   = ${v.Turbo_Fades_Active};
int RS_Shooting_Active   = ${v.RS_Shooting_Active};
int RS_Precision_Hold    = 150;
int Insta_Shot_Active    = ${v.Insta_Shot_Active};
int Insta_Hold_ms        = ${v.Insta_Hold_ms};
int hold_tracker         = 0;
int hold_timer           = 0;
int stick_vector         = 0;
int Square_Remap_Btn     = 2;
int release_active       = 0;
int precision_active     = 0;
int fade_triggered       = 0;
int shot_stick_mag       = 0;   // left-stick magnitude sampled at shot press
int shot_ctx             = 1;   // 0=standstill 1=catch 2=pull-up
int Meter_Dunk_Active    = ${v.Meter_Dunk_Active};
int dunk_running         = 0;
int dunk_override        = 0;
int dunk_timestamp       = 0;
int dunk_max_time        = 1000;
int system_clock         = 0;
int Stamina_Saver_Active = ${v.Stamina_Saver_Active};
int ground_friction      = 70;
int friction_active      = 1;
int Dribble_Macros_Active= ${v.Dribble_Macros_Active};
int Iso_LR_Profile       = ${v.Iso_LR_Profile};
int Iso_UD_Profile       = ${v.Iso_UD_Profile};
int Quickstop_Mode       = ${v.Quickstop_Mode};
int auto_cancel          = 1;
int l2_cancel            = 0;
int Defensive_Boost      = 1;
int meter_w = 0; int glitch_fill = 0;
int matrix_x[25]; int matrix_y[25]; int matrix_speed[25]; int matrix_i;
int idle_on = 0; int idle_timer = 0; int scan_x = 10; int scan_dir = 2;
int rgb_r = 255, rgb_g = 0, rgb_b = 0, rgb_step = 5;
int val_timer = 0;
const string boot_t1[] = { "COLDZ ZEN ACTIVE..." };
const string boot_t2[] = { "GREENING UP..." };
const string boot_t3[] = { "LOCKED IN" };
const string boot_m1[] = { "COLDZ ZEN" };
const string boot_m2[] = { "discord.gg/coldz" };
const string menu_header[] = {
    "Auto Green Mode",  "Rhythm Tempo(ms)", "Shot Humanizer",   "Turbo Fades",
    "RS Shot Assist",   "Insta Shot Mode",  "Insta Hold (ms)",  "Insta Delay(ms)",
    "Remap Square To",  "Quickstop Mode",   "Defensive Boost",  "Stamina Saver",
    "Auto Meter Dunk",  "Dribble Macros",   "L/R D-Pad Move",   "U/D D-Pad Move"
};
const string pageChg[]      = {"[PAGE] ----- >", "< --- [PAGE] --- >", "< ----- [PAGE]"};
const string item_toggle[]  = {"L2 + UP/DOWN TO CHANGE"};
const string onOff[]        = {"OFF", "ON", "", "L3", "R3", "SQUARE"};
const string ms[]           = {"ms"};
const string reverse_modes[]= {"JUMPSHOT", "TURBO FADE"};
const string lr_iso_moves[] = {"B-BREAK", "ESCAPE", "MOMENTUM"};
const string ud_iso_moves[] = {"BTB SPAM", "CURRY", "D-BOOK"};
const string cancel_modes[] = {"OFF", "AUTO STOP", "L2 STOP"};

int startup=1, numpgs=16, menu_enabled=0, page=1, menuSelection, toggleType, pageChg_s;
int flashtoggle, isXbox;
int isLoadingScreen=1;
define LoadingTimer = 5500;
int LoadingTimeToRun=0;
int graph_width, x_start, mid_x, bar_pos;

init {
    Auto_Green_Active    = get_pvar(SPVAR_16, 0,   1,    1);
    Shot_Delay_ms        = get_pvar(SPVAR_17, 0,   300,  ${v.Shot_Delay_ms});
    Shot_Humanizer       = get_pvar(SPVAR_18, 10,  100,  ${v.Shot_Humanizer});
    Turbo_Fades_Active   = get_pvar(SPVAR_19, 0,   1,    ${v.Turbo_Fades_Active});
    RS_Shooting_Active   = get_pvar(SPVAR_20, 0,   1,    ${v.RS_Shooting_Active});
    Insta_Shot_Active    = get_pvar(SPVAR_21, 0,   1,    ${v.Insta_Shot_Active});
    Insta_Hold_ms        = get_pvar(SPVAR_22, 100, 1000, ${v.Insta_Hold_ms});
    Insta_Delay_ms       = get_pvar(SPVAR_23, 0,   300,  ${v.Insta_Delay_ms});
    Square_Remap_Btn     = get_pvar(SPVAR_24, 0,   2,    2);
    Stamina_Saver_Active = get_pvar(SPVAR_25, 0,   1,    ${v.Stamina_Saver_Active});
    Meter_Dunk_Active    = get_pvar(SPVAR_26, 0,   1,    ${v.Meter_Dunk_Active});
    Quickstop_Mode       = get_pvar(SPVAR_27, 0,   2,    ${v.Quickstop_Mode});
    Dribble_Macros_Active= get_pvar(SPVAR_28, 0,   1,    ${v.Dribble_Macros_Active});
    Iso_LR_Profile       = get_pvar(SPVAR_29, 0,   2,    ${v.Iso_LR_Profile});
    Iso_UD_Profile       = get_pvar(SPVAR_30, 0,   2,    ${v.Iso_UD_Profile});
    if (Quickstop_Mode == 0) { auto_cancel=0; l2_cancel=0; }
    else if (Quickstop_Mode == 1) { auto_cancel=1; l2_cancel=0; }
    else if (Quickstop_Mode == 2) { auto_cancel=0; l2_cancel=1; }
    for (matrix_i=0; matrix_i<25; matrix_i++) {
        matrix_x[matrix_i]=random(0,127); matrix_y[matrix_i]=random(-50,63); matrix_speed[matrix_i]=random(2,6);
    }
    cls_oled(OLED_BLACK);
}

combo Standard_Shot {
    set_val(PS4_RY, -50 + random(Humanize_Min, Humanize_Max));
    set_val(PS4_RX,  20 + random(Humanize_Min, Humanize_Max));
    wait(active_shot_delay);
    set_val(PS4_RY, -100 + random(Drift_Min, Drift_Max));
    set_val(PS4_RX,   25 + random(Drift_Min, Drift_Max));
    wait(300);
    set_val(PS4_RY, 0); set_val(PS4_RX, 0);
}
combo Fade_Shot {
    set_val(PS4_RY,  50 + random(Humanize_Min, Humanize_Max));
    set_val(PS4_RX, -20 + random(Humanize_Min, Humanize_Max));
    wait(active_shot_delay);
    set_val(PS4_RY,  100 + random(Drift_Min, Drift_Max));
    set_val(PS4_RX,  -25 + random(Drift_Min, Drift_Max));
    wait(300);
    set_val(PS4_RY, 0); set_val(PS4_RX, 0);
}
combo Insta_Standard {
    set_val(PS4_RY, STICK_DOWN_LIMIT + random(Drift_Min, Drift_Max));
    set_val(PS4_RX, random(Drift_Min, Drift_Max));
    wait(Insta_Hold_ms);
    set_val(PS4_RY, -50 + random(Humanize_Min, Humanize_Max));
    set_val(PS4_RX,  20 + random(Humanize_Min, Humanize_Max));
    wait(Insta_Delay_ms);
    set_val(PS4_RY, -100 + random(Drift_Min, Drift_Max));
    set_val(PS4_RX,   25 + random(Drift_Min, Drift_Max));
    wait(300);
    set_val(PS4_RY, 0); set_val(PS4_RX, 0);
}
combo Insta_Fade {
    set_val(PS4_RY, STICK_UP_LIMIT + random(Humanize_Min, Humanize_Max));
    set_val(PS4_RX, random(Drift_Min, Drift_Max));
    wait(Insta_Hold_ms);
    set_val(PS4_RY,  50 + random(Humanize_Min, Humanize_Max));
    set_val(PS4_RX, -20 + random(Humanize_Min, Humanize_Max));
    wait(Insta_Delay_ms);
    set_val(PS4_RY,  100 + random(Drift_Min, Drift_Max));
    set_val(PS4_RX,  -25 + random(Drift_Min, Drift_Max));
    wait(30);
    set_val(PS4_RY, 0); set_val(PS4_RX, 0);
}
combo Meter_Dunk_Trigger { set_val(PS4_RY,100); set_val(PS4_R2,100); wait(1000); set_val(PS4_RY,0); set_val(PS4_R2,0); }
combo Iso_B_Right   { set_val(PS4_RX,-100); wait(200); set_val(PS4_RX,0); set_val(PS4_L2,100); set_val(PS4_RX,-100); wait(150); set_val(PS4_L2,0); set_val(PS4_RX,0); wait(150); }
combo Iso_B_Left    { set_val(PS4_RX, 100); wait(200); set_val(PS4_RX,0); set_val(PS4_L2,100); set_val(PS4_RX, 100); wait(150); set_val(PS4_L2,0); set_val(PS4_RX,0); wait(150); }
combo Iso_Esc_Right { set_val(PS4_RY,100); set_val(PS4_L2,100); wait(200); set_val(PS4_RY,0); set_val(PS4_L2,0); wait(100); }
combo Iso_Esc_Left  { set_val(PS4_RY,100); set_val(PS4_L2,100); wait(200); set_val(PS4_RY,0); set_val(PS4_L2,0); wait(100); }
combo Iso_Mom_Right { set_val(PS4_L2,100); wait(100); set_val(PS4_LX, 100); set_val(PS4_L2,0); wait(200); set_val(PS4_LX,0); wait(100); }
combo Iso_Mom_Left  { set_val(PS4_L2,100); wait(100); set_val(PS4_LX,-100); set_val(PS4_L2,0); wait(200); set_val(PS4_LX,0); wait(100); }
combo Iso_BTB_Up    { set_val(PS4_RX,100); wait(50); set_val(PS4_RX,-100); wait(50); set_val(PS4_RX,100); wait(50); set_val(PS4_RX,-100); wait(50); }
combo Iso_BTB_Down  { set_val(PS4_RX,100); wait(50); set_val(PS4_RX,-100); wait(50); set_val(PS4_RX,100); wait(50); set_val(PS4_RX,-100); wait(50); }
combo Iso_Curry_Up  { set_val(PS4_L2,100); wait(100); set_val(PS4_RY,-100); wait(150); set_val(PS4_RY,0); set_val(PS4_L2,0); wait(100); }
combo Iso_Curry_Down{ set_val(PS4_L2,100); wait(100); set_val(PS4_RY,-100); wait(150); set_val(PS4_RY,0); set_val(PS4_L2,0); wait(100); }
combo Iso_DB_Up     { set_val(PS4_L1,100); set_val(PS4_RX,100); wait(100); set_val(PS4_RX,0); set_val(PS4_L1,0); wait(100); }
combo Iso_DB_Down   { set_val(PS4_L1,100); set_val(PS4_RX,100); wait(100); set_val(PS4_RX,0); set_val(PS4_L1,0); wait(100); }
combo flash_t { if (!flashtoggle) { set_rgb(255,0,0); } else { set_rgb(0,255,0); } wait(1000); set_rgb(0,0,255); }
combo flash_e { set_rgb(0,0,0); wait(150); set_rgb(0,0,255); }
combo vib_on  { set_rumble(RUMBLE_A,100); wait(200); set_rumble(RUMBLE_A,0); }
combo vib_off { set_rumble(RUMBLE_A,50);  wait(200); set_rumble(RUMBLE_A,0); }
combo vib_val { set_rumble(RUMBLE_A,50);  wait(50);  set_rumble(RUMBLE_A,0); }
combo Stamina_Control {
    if (Stamina_Saver_Active && friction_active && !dunk_override && !release_active && !precision_active && !get_val(PS4_SQUARE) && !combo_running(Standard_Shot) && !combo_running(Fade_Shot) && !combo_running(Insta_Standard) && !combo_running(Insta_Fade)) {
        if(abs(get_val(PS4_LX))>20||abs(get_val(PS4_LY))>20){set_val(PS4_LX,(get_val(PS4_LX)*ground_friction)/100);set_val(PS4_LY,(get_val(PS4_LY)*ground_friction)/100);}
        if(abs(get_val(PS4_LX))<20&&abs(get_val(PS4_LY))<20){set_val(PS4_LX,0);set_val(PS4_LY,0);}
    }
}

function run_matrix_rain() {
    for(matrix_i=0;matrix_i<25;matrix_i++){
        matrix_y[matrix_i]+=matrix_speed[matrix_i];
        if(matrix_y[matrix_i]>63){matrix_y[matrix_i]=-5;matrix_x[matrix_i]=random(0,127);matrix_speed[matrix_i]=random(2,6);}
        if(matrix_speed[matrix_i]>3){rect_oled(matrix_x[matrix_i],matrix_y[matrix_i],1,3,1,OLED_WHITE);}
        else{rect_oled(matrix_x[matrix_i],matrix_y[matrix_i],1,1,1,OLED_WHITE);}
    }
}
function render_idle_matrix() {
    cls_oled(OLED_BLACK);
    rect_oled(0,0,127,63,0,OLED_WHITE); rect_oled(2,2,123,59,0,OLED_WHITE);
    print(center_x(get_string_length(boot_m1[0]),OLED_FONT_MEDIUM_WIDTH),16,OLED_FONT_MEDIUM,OLED_WHITE,boot_m1[0]);
    print(center_x(get_string_length(boot_m2[0]),OLED_FONT_SMALL_WIDTH),36,OLED_FONT_SMALL,OLED_WHITE,boot_m2[0]);
    rect_oled(scan_x,48,16,4,1,OLED_WHITE); scan_x+=scan_dir;
    if(scan_x>106||scan_x<4){scan_dir=-scan_dir;}
    if(rgb_r>=255&&rgb_b<=0&&rgb_g<255){rgb_g+=rgb_step;if(rgb_g>255)rgb_g=255;}
    else if(rgb_g>=255&&rgb_b<=0&&rgb_r>0){rgb_r-=rgb_step;if(rgb_r<0)rgb_r=0;}
    else if(rgb_g>=255&&rgb_r<=0&&rgb_b<255){rgb_b+=rgb_step;if(rgb_b>255)rgb_b=255;}
    else if(rgb_b>=255&&rgb_r<=0&&rgb_g>0){rgb_g-=rgb_step;if(rgb_g<0)rgb_g=0;}
    else if(rgb_b>=255&&rgb_g<=0&&rgb_r<255){rgb_r+=rgb_step;if(rgb_r>255)rgb_r=255;}
    else if(rgb_r>=255&&rgb_g<=0&&rgb_b>0){rgb_b-=rgb_step;if(rgb_b<0)rgb_b=0;}
    set_rgb(rgb_r,rgb_g,rgb_b);
}
function map_calc(val,in_min,in_max,out_min,out_max){return(val-in_min)*(out_max-out_min)/(in_max-in_min)+out_min;}
function draw_slider(value,min_val,max_val,y_pos){
    graph_width=80;x_start=(OLED_WIDTH-graph_width)/2;mid_x=x_start+graph_width/2;
    bar_pos=map_calc(value,min_val,max_val,0,graph_width);
    line_oled(x_start,y_pos,x_start+graph_width,y_pos,1,OLED_WHITE);
    line_oled(mid_x,y_pos-3,mid_x,y_pos+3,1,OLED_WHITE);
    line_oled(x_start,y_pos-2,x_start,y_pos+2,1,OLED_WHITE);
    line_oled(x_start+graph_width,y_pos-2,x_start+graph_width,y_pos+2,1,OLED_WHITE);
    rect_oled(x_start,y_pos-2,bar_pos,4,1,OLED_WHITE);
}
function center_x(f_chars,f_font){return(OLED_WIDTH/2)-((f_chars*f_font)/2);}
int bufferIndex,digitIndex,charIndex;
function format_num(f_val,f_digits){
    bufferIndex=1;digitIndex=10000;
    if(f_val<0){putc_oled(bufferIndex,45);bufferIndex+=1;f_val=abs(f_val);}
    for(charIndex=5;charIndex>=1;charIndex--){
        if(f_digits>=charIndex){putc_oled(bufferIndex,(f_val/digitIndex)+48);f_val%=digitIndex;bufferIndex++;if(charIndex==4){putc_oled(bufferIndex,44);bufferIndex++;}}
        digitIndex/=10;
    }
    puts_oled(center_x(bufferIndex+1,OLED_FONT_MEDIUM_WIDTH)-10,33,OLED_FONT_MEDIUM,bufferIndex-1,OLED_WHITE);
}
int logVal;
function get_digits(num){logVal=0;do{num/=10;logVal++;}while(num);return logVal;}
int stringLength;
function get_string_length(offset){stringLength=0;while(duint8(offset++)){stringLength++;}return stringLength+1;}

function process_dribble_macros() {
    if(!Dribble_Macros_Active||get_val(PS4_SQUARE)||(Square_Remap_Btn==0&&get_val(PS4_L3))||(Square_Remap_Btn==1&&get_val(PS4_R3))||get_val(PS4_L2)>50){
        combo_stop(Iso_B_Right);combo_stop(Iso_Esc_Right);combo_stop(Iso_Mom_Right);
        combo_stop(Iso_B_Left);combo_stop(Iso_Esc_Left);combo_stop(Iso_Mom_Left);
        combo_stop(Iso_BTB_Up);combo_stop(Iso_Curry_Up);combo_stop(Iso_DB_Up);
        combo_stop(Iso_BTB_Down);combo_stop(Iso_Curry_Down);combo_stop(Iso_DB_Down);
        return;
    }
    if(event_press(PS4_RIGHT)){if(Iso_LR_Profile==0)combo_run(Iso_B_Right);else if(Iso_LR_Profile==1)combo_run(Iso_Esc_Right);else combo_run(Iso_Mom_Right);}
    if(get_val(PS4_RIGHT))set_val(PS4_RIGHT,0);
    if(event_press(PS4_LEFT)){if(Iso_LR_Profile==0)combo_run(Iso_B_Left);else if(Iso_LR_Profile==1)combo_run(Iso_Esc_Left);else combo_run(Iso_Mom_Left);}
    if(get_val(PS4_LEFT))set_val(PS4_LEFT,0);
    if(event_press(PS4_UP)){if(Iso_UD_Profile==0)combo_run(Iso_BTB_Up);else if(Iso_UD_Profile==1)combo_run(Iso_Curry_Up);else combo_run(Iso_DB_Up);}
    if(get_val(PS4_UP))set_val(PS4_UP,0);
    if(event_press(PS4_DOWN)){if(Iso_UD_Profile==0)combo_run(Iso_BTB_Down);else if(Iso_UD_Profile==1)combo_run(Iso_Curry_Down);else combo_run(Iso_DB_Down);}
    if(get_val(PS4_DOWN))set_val(PS4_DOWN,0);
}

main {
    if(get_console()==PIO_XB1){isXbox=1;}else{isXbox=0;}
    system_clock+=get_rtime();
    if(startup&&isLoadingScreen){
        cls_oled(OLED_BLACK);
        if(LoadingTimeToRun<1500){run_matrix_rain();rect_oled(4,25,120,14,0,OLED_WHITE);meter_w=(LoadingTimeToRun*118)/1500;rect_oled(5,26,meter_w,12,1,OLED_WHITE);print(center_x(get_string_length(boot_t1[0]),OLED_FONT_SMALL_WIDTH),45,OLED_FONT_SMALL,OLED_WHITE,boot_t1[0]);}
        else if(LoadingTimeToRun<3000){run_matrix_rain();rect_oled(58,10,12,40,0,OLED_WHITE);rect_oled(58,15,12,8,1,OLED_WHITE);glitch_fill=random(10,40);rect_oled(60,50-glitch_fill,8,glitch_fill,1,OLED_WHITE);print(center_x(get_string_length(boot_t2[0]),OLED_FONT_SMALL_WIDTH),52,OLED_FONT_SMALL,OLED_WHITE,boot_t2[0]);}
        else if(LoadingTimeToRun<4000){rect_oled(0,15,127,34,1,OLED_WHITE);print(center_x(get_string_length(boot_t3[0]),OLED_FONT_SMALL_WIDTH),28,OLED_FONT_SMALL,OLED_BLACK,boot_t3[0]);}
        else{print(center_x(get_string_length(boot_m1[0]),OLED_FONT_MEDIUM_WIDTH),24,OLED_FONT_MEDIUM,OLED_WHITE,boot_m1[0]);print(center_x(get_string_length(boot_m2[0]),OLED_FONT_SMALL_WIDTH),42,OLED_FONT_SMALL,OLED_WHITE,boot_m2[0]);}
        LoadingTimeToRun+=get_rtime();
        if(LoadingTimeToRun>=LoadingTimer){cls_oled(OLED_BLACK);isLoadingScreen=0;startup=0;idle_on=1;idle_timer=50;}
    } else {
        combo_run(Stamina_Control);
        if(event_press(PS4_CIRCLE)&&menu_enabled){menu_enabled=0;combo_run(vib_off);idle_on=1;}
        else if(!menu_enabled&&get_val(PS4_L2)&&event_press(PS4_OPTIONS)){menu_enabled=1;page=1;combo_run(vib_on);set_rgb(0,0,255);idle_on=0;val_timer=0;}
        if(menu_enabled){
            cls_oled(OLED_BLACK);rect_oled(0,0,OLED_WIDTH,OLED_HEIGHT,OLED_BLACK,OLED_WHITE);line_oled(0,13,OLED_WIDTH-1,13,1,OLED_WHITE);
            print(center_x(get_string_length(pageChg[pageChg_s]),OLED_FONT_SMALL_WIDTH),2,OLED_FONT_SMALL,OLED_WHITE,pageChg[pageChg_s]);
            print(center_x(get_string_length(menu_header[page-1]),OLED_FONT_SMALL_WIDTH),17,OLED_FONT_SMALL,OLED_WHITE,menu_header[page-1]);
            if(page==4){print(center_x(get_string_length(reverse_modes[Turbo_Fades_Active]),OLED_FONT_MEDIUM_WIDTH),33,OLED_FONT_MEDIUM,OLED_WHITE,reverse_modes[Turbo_Fades_Active]);}
            else if(page==9){print(center_x(get_string_length(onOff[Square_Remap_Btn+3]),OLED_FONT_MEDIUM_WIDTH),33,OLED_FONT_MEDIUM,OLED_WHITE,onOff[Square_Remap_Btn+3]);}
            else if(page==10){print(center_x(get_string_length(cancel_modes[Quickstop_Mode]),OLED_FONT_MEDIUM_WIDTH),33,OLED_FONT_MEDIUM,OLED_WHITE,cancel_modes[Quickstop_Mode]);}
            else if(page==15){print(center_x(get_string_length(lr_iso_moves[Iso_LR_Profile]),OLED_FONT_MEDIUM_WIDTH),33,OLED_FONT_MEDIUM,OLED_WHITE,lr_iso_moves[Iso_LR_Profile]);}
            else if(page==16){print(center_x(get_string_length(ud_iso_moves[Iso_UD_Profile]),OLED_FONT_MEDIUM_WIDTH),33,OLED_FONT_MEDIUM,OLED_WHITE,ud_iso_moves[Iso_UD_Profile]);}
            else if(page!=2&&page!=3&&page!=7&&page!=8){print(center_x(get_string_length(onOff[menuSelection]),OLED_FONT_MEDIUM_WIDTH),33,OLED_FONT_MEDIUM,OLED_WHITE,onOff[menuSelection]);}
            line_oled(0,50,OLED_WIDTH-1,50,1,OLED_WHITE);
            print(center_x(get_string_length(item_toggle[toggleType]),OLED_FONT_SMALL_WIDTH),53,OLED_FONT_SMALL,OLED_WHITE,item_toggle[toggleType]);
            if(page==1){pageChg_s=0;}else if(page==numpgs){pageChg_s=2;}else{pageChg_s=1;}
            if(page>numpgs)page=numpgs; if(page<1)page=1;
            if(get_val(PS4_L2)){set_val(PS4_LEFT,0);set_val(PS4_RIGHT,0);}
            if(get_val(PS4_L2)&&event_press(PS4_LEFT)){page--;combo_run(vib_val);}
            if(get_val(PS4_L2)&&event_press(PS4_RIGHT)){page++;combo_run(vib_val);}
            if(page==1){menuSelection=Auto_Green_Active;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)&&event_press(PS4_UP)){Auto_Green_Active=1;set_pvar(SPVAR_16,1);flashtoggle=1;combo_run(vib_val);combo_run(flash_t);}if(get_val(PS4_L2)&&event_press(PS4_DOWN)){Auto_Green_Active=0;set_pvar(SPVAR_16,0);flashtoggle=0;combo_run(vib_val);combo_run(flash_t);}}
            if(page==2){menuSelection=2;toggleType=0;format_num(Shot_Delay_ms,get_digits(Shot_Delay_ms));print(80,33,OLED_FONT_SMALL,OLED_WHITE,ms[0]);draw_slider(Shot_Delay_ms,0,300,46);if(get_val(PS4_L2)){if(get_val(PS4_UP)){if(event_press(PS4_UP)){Shot_Delay_ms++;combo_run(vib_val);}else if(get_ptime(PS4_UP)>300){val_timer+=get_rtime();if(val_timer>30){Shot_Delay_ms++;val_timer=0;}}}else if(get_val(PS4_DOWN)){if(event_press(PS4_DOWN)){Shot_Delay_ms--;combo_run(vib_val);}else if(get_ptime(PS4_DOWN)>300){val_timer+=get_rtime();if(val_timer>30){Shot_Delay_ms--;val_timer=0;}}}else{val_timer=0;}if(Shot_Delay_ms>300)Shot_Delay_ms=300;if(Shot_Delay_ms<0)Shot_Delay_ms=0;set_val(PS4_UP,0);set_val(PS4_DOWN,0);if(event_release(PS4_UP)||event_release(PS4_DOWN)){set_pvar(SPVAR_17,Shot_Delay_ms);combo_run(flash_e);}}}
            if(page==3){menuSelection=2;toggleType=0;format_num(Shot_Humanizer,get_digits(Shot_Humanizer));print(80,33,OLED_FONT_SMALL,OLED_WHITE,ms[0]);draw_slider(Shot_Humanizer,10,100,46);if(get_val(PS4_L2)){if(get_val(PS4_UP)){if(event_press(PS4_UP)){Shot_Humanizer++;combo_run(vib_val);}else if(get_ptime(PS4_UP)>300){val_timer+=get_rtime();if(val_timer>30){Shot_Humanizer++;val_timer=0;}}}else if(get_val(PS4_DOWN)){if(event_press(PS4_DOWN)){Shot_Humanizer--;combo_run(vib_val);}else if(get_ptime(PS4_DOWN)>300){val_timer+=get_rtime();if(val_timer>30){Shot_Humanizer--;val_timer=0;}}}else{val_timer=0;}if(Shot_Humanizer>100)Shot_Humanizer=100;if(Shot_Humanizer<10)Shot_Humanizer=10;set_val(PS4_UP,0);set_val(PS4_DOWN,0);if(event_release(PS4_UP)||event_release(PS4_DOWN)){set_pvar(SPVAR_18,Shot_Humanizer);combo_run(flash_e);}}}
            if(page==4){menuSelection=Turbo_Fades_Active;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)&&event_press(PS4_UP)){Turbo_Fades_Active=1;set_pvar(SPVAR_19,1);flashtoggle=1;combo_run(vib_val);combo_run(flash_t);}if(get_val(PS4_L2)&&event_press(PS4_DOWN)){Turbo_Fades_Active=0;set_pvar(SPVAR_19,0);flashtoggle=0;combo_run(vib_val);combo_run(flash_t);}}
            if(page==5){menuSelection=RS_Shooting_Active;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)&&event_press(PS4_UP)){RS_Shooting_Active=1;set_pvar(SPVAR_20,1);flashtoggle=1;combo_run(vib_val);combo_run(flash_t);}if(get_val(PS4_L2)&&event_press(PS4_DOWN)){RS_Shooting_Active=0;set_pvar(SPVAR_20,0);flashtoggle=0;combo_run(vib_val);combo_run(flash_t);}}
            if(page==6){menuSelection=Insta_Shot_Active;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)&&event_press(PS4_UP)){Insta_Shot_Active=1;set_pvar(SPVAR_21,1);flashtoggle=1;combo_run(vib_val);combo_run(flash_t);}if(get_val(PS4_L2)&&event_press(PS4_DOWN)){Insta_Shot_Active=0;set_pvar(SPVAR_21,0);flashtoggle=0;combo_run(vib_val);combo_run(flash_t);}}
            if(page==7){menuSelection=2;toggleType=0;format_num(Insta_Hold_ms,get_digits(Insta_Hold_ms));print(80,33,OLED_FONT_SMALL,OLED_WHITE,ms[0]);draw_slider(Insta_Hold_ms,100,1000,46);if(get_val(PS4_L2)){if(get_val(PS4_UP)){if(event_press(PS4_UP)){Insta_Hold_ms++;combo_run(vib_val);}else if(get_ptime(PS4_UP)>300){val_timer+=get_rtime();if(val_timer>15){Insta_Hold_ms+=5;val_timer=0;}}}else if(get_val(PS4_DOWN)){if(event_press(PS4_DOWN)){Insta_Hold_ms--;combo_run(vib_val);}else if(get_ptime(PS4_DOWN)>300){val_timer+=get_rtime();if(val_timer>15){Insta_Hold_ms-=5;val_timer=0;}}}else{val_timer=0;}if(Insta_Hold_ms>1000)Insta_Hold_ms=1000;if(Insta_Hold_ms<100)Insta_Hold_ms=100;set_val(PS4_UP,0);set_val(PS4_DOWN,0);if(event_release(PS4_UP)||event_release(PS4_DOWN)){set_pvar(SPVAR_22,Insta_Hold_ms);combo_run(flash_e);}}}
            if(page==8){menuSelection=2;toggleType=0;format_num(Insta_Delay_ms,get_digits(Insta_Delay_ms));print(80,33,OLED_FONT_SMALL,OLED_WHITE,ms[0]);draw_slider(Insta_Delay_ms,0,300,46);if(get_val(PS4_L2)){if(get_val(PS4_UP)){if(event_press(PS4_UP)){Insta_Delay_ms++;combo_run(vib_val);}else if(get_ptime(PS4_UP)>300){val_timer+=get_rtime();if(val_timer>30){Insta_Delay_ms++;val_timer=0;}}}else if(get_val(PS4_DOWN)){if(event_press(PS4_DOWN)){Insta_Delay_ms--;combo_run(vib_val);}else if(get_ptime(PS4_DOWN)>300){val_timer+=get_rtime();if(val_timer>30){Insta_Delay_ms--;val_timer=0;}}}else{val_timer=0;}if(Insta_Delay_ms>300)Insta_Delay_ms=300;if(Insta_Delay_ms<0)Insta_Delay_ms=0;set_val(PS4_UP,0);set_val(PS4_DOWN,0);if(event_release(PS4_UP)||event_release(PS4_DOWN)){set_pvar(SPVAR_23,Insta_Delay_ms);combo_run(flash_e);}}}
            if(page==9){menuSelection=Square_Remap_Btn;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)&&event_press(PS4_UP)){Square_Remap_Btn++;if(Square_Remap_Btn>2)Square_Remap_Btn=0;set_pvar(SPVAR_24,Square_Remap_Btn);combo_run(vib_val);}if(get_val(PS4_L2)&&event_press(PS4_DOWN)){Square_Remap_Btn--;if(Square_Remap_Btn<0)Square_Remap_Btn=2;set_pvar(SPVAR_24,Square_Remap_Btn);combo_run(vib_val);}}
            if(page==10){menuSelection=Quickstop_Mode;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)){if(event_press(PS4_UP)){Quickstop_Mode++;combo_run(vib_val);}if(event_press(PS4_DOWN)){Quickstop_Mode--;combo_run(vib_val);}}if(Quickstop_Mode>2)Quickstop_Mode=0;if(Quickstop_Mode<0)Quickstop_Mode=2;set_pvar(SPVAR_27,Quickstop_Mode);if(Quickstop_Mode==0){auto_cancel=0;l2_cancel=0;}else if(Quickstop_Mode==1){auto_cancel=1;l2_cancel=0;}else if(Quickstop_Mode==2){auto_cancel=0;l2_cancel=1;}}
            if(page==11){menuSelection=Defensive_Boost;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)&&event_press(PS4_UP)){Defensive_Boost=1;combo_run(vib_val);}if(get_val(PS4_L2)&&event_press(PS4_DOWN)){Defensive_Boost=0;combo_run(vib_val);}}
            if(page==12){menuSelection=Stamina_Saver_Active;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)&&event_press(PS4_UP)){Stamina_Saver_Active=1;set_pvar(SPVAR_25,1);flashtoggle=1;combo_run(vib_val);combo_run(flash_t);}if(get_val(PS4_L2)&&event_press(PS4_DOWN)){Stamina_Saver_Active=0;set_pvar(SPVAR_25,0);flashtoggle=0;combo_run(vib_val);combo_run(flash_t);}}
            if(page==13){menuSelection=Meter_Dunk_Active;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)&&event_press(PS4_UP)){Meter_Dunk_Active=1;set_pvar(SPVAR_26,1);flashtoggle=1;combo_run(vib_val);combo_run(flash_t);}if(get_val(PS4_L2)&&event_press(PS4_DOWN)){Meter_Dunk_Active=0;set_pvar(SPVAR_26,0);flashtoggle=0;combo_run(vib_val);combo_run(flash_t);}}
            if(page==14){menuSelection=Dribble_Macros_Active;toggleType=0;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)&&event_press(PS4_UP)){Dribble_Macros_Active=1;set_pvar(SPVAR_28,1);flashtoggle=1;combo_run(vib_val);combo_run(flash_t);}if(get_val(PS4_L2)&&event_press(PS4_DOWN)){Dribble_Macros_Active=0;set_pvar(SPVAR_28,0);flashtoggle=0;combo_run(vib_val);combo_run(flash_t);}}
            if(page==15){menuSelection=Iso_LR_Profile;toggleType=1;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)){if(event_press(PS4_UP)){Iso_LR_Profile++;combo_run(vib_val);}if(event_press(PS4_DOWN)){Iso_LR_Profile--;combo_run(vib_val);}}if(Iso_LR_Profile>2)Iso_LR_Profile=0;if(Iso_LR_Profile<0)Iso_LR_Profile=2;}
            if(page==16){menuSelection=Iso_UD_Profile;toggleType=1;if(get_val(PS4_L2)){set_val(PS4_UP,0);set_val(PS4_DOWN,0);}if(get_val(PS4_L2)){if(event_press(PS4_UP)){Iso_UD_Profile++;combo_run(vib_val);}if(event_press(PS4_DOWN)){Iso_UD_Profile--;combo_run(vib_val);}}if(Iso_UD_Profile>2)Iso_UD_Profile=0;if(Iso_UD_Profile<0)Iso_UD_Profile=2;}
        }
        if(!menu_enabled){
            set_rgb(0,255,0);
            if(idle_on){idle_timer+=get_rtime();if(idle_timer>=50){render_idle_matrix();idle_timer=0;}}
            if(Meter_Dunk_Active&&get_val(PS4_CIRCLE)&&get_val(PS4_R2)&&!get_val(PS4_L2)){if(!dunk_running){combo_run(Meter_Dunk_Trigger);dunk_running=1;dunk_override=1;dunk_timestamp=system_clock;}}
            else{if(dunk_running&&(!get_val(PS4_CIRCLE)||!get_val(PS4_R2)||(system_clock-dunk_timestamp)>=dunk_max_time)){combo_stop(Meter_Dunk_Trigger);dunk_running=0;dunk_override=0;}}
            if(Square_Remap_Btn==0){if(get_val(PS4_L3))set_val(PS4_SQUARE,100);}else if(Square_Remap_Btn==1){if(get_val(PS4_R3))set_val(PS4_SQUARE,100);}
            if(event_press(PS4_SQUARE)&&!(Square_Remap_Btn==0&&get_val(PS4_L3))&&!(Square_Remap_Btn==1&&get_val(PS4_R3))){if(Turbo_Fades_Active&&get_val(PS4_R2)){fade_triggered=1;}else{fade_triggered=0;}}
            // ── Shot-context detection (sets the right delay for THIS shot) ──
            // Sampled at shot-button press: hard stick = dribble pull-up (earlier),
            // near-neutral = standstill/spot-up (later), light motion = catch-and-shoot.
            if(event_press(PS4_SQUARE)||(Square_Remap_Btn==0&&event_press(PS4_R3))||(Square_Remap_Btn==1&&event_press(PS4_L3))){
                shot_stick_mag = abs(get_val(PS4_LX));
                if(abs(get_val(PS4_LY)) > shot_stick_mag){ shot_stick_mag = abs(get_val(PS4_LY)); }
                if(shot_stick_mag > 65){ active_shot_delay = Shot_Delay_PullUp; shot_ctx = 2; }
                else if(shot_stick_mag < 18){ active_shot_delay = Shot_Delay_Stand; shot_ctx = 0; }
                else { active_shot_delay = Shot_Delay_Catch; shot_ctx = 1; }
            }
            if(Auto_Green_Active){
                if(!(Square_Remap_Btn==0&&get_val(PS4_L3))&&!(Square_Remap_Btn==1&&get_val(PS4_R3))&&get_val(PS4_SQUARE)){
                    if(Turbo_Fades_Active&&get_val(PS4_R2)>20){fade_triggered=1;}else{fade_triggered=0;}
                    if(!get_val(PS4_R1)){set_val(PS4_SQUARE,0);release_active=1;if(fade_triggered){set_val(PS4_RY,STICK_UP_LIMIT+random(Drift_Min,Drift_Max));}else{set_val(PS4_RY,STICK_DOWN_LIMIT+random(Drift_Min,Drift_Max));}set_val(PS4_RX,random(Drift_Min,Drift_Max));}
                }
                if(!(Square_Remap_Btn==0&&get_val(PS4_L3))&&!(Square_Remap_Btn==1&&get_val(PS4_R3))&&event_release(PS4_SQUARE)){if(release_active){if(fade_triggered){combo_run(Fade_Shot);}else{combo_run(Standard_Shot);}release_active=0;fade_triggered=0;}}
            }
            if(Insta_Shot_Active){if((Square_Remap_Btn==0&&event_press(PS4_R3))||(Square_Remap_Btn==1&&event_press(PS4_L3))){if(Turbo_Fades_Active&&get_val(PS4_R2)){combo_run(Insta_Fade);}else{combo_run(Insta_Standard);}}}
            if(RS_Shooting_Active){if(!(get_val(PS4_L2)>20&&(get_val(PS4_R1)>20||get_val(PS4_LEFT)||get_val(PS4_RIGHT)||get_val(PS4_UP)||get_val(PS4_DOWN)||get_val(PS4_OPTIONS)))){if(abs(get_val(PS4_RY))>75||abs(get_val(PS4_RX))>75){if(!hold_tracker){hold_tracker=1;precision_active=1;hold_timer=0;if(get_val(PS4_RY)<0){stick_vector=1;}else{stick_vector=0;}}hold_timer+=get_rtime();}else{if(hold_tracker){if(hold_timer>RS_Precision_Hold){if(!stick_vector){combo_run(Standard_Shot);}else{combo_run(Fade_Shot);}}hold_tracker=0;precision_active=0;hold_timer=0;}}}}
            if(Defensive_Boost){if(get_val(PS4_L2)>50){set_val(PS4_RY,(get_val(PS4_RY)*13)/10);}}
            if(auto_cancel||l2_cancel){if(get_val(PS4_RX)<5&&get_val(PS4_RX)>-5&&get_val(PS4_RY)<5&&get_val(PS4_RY)>-5){if(!get_val(PS4_R3)){if(auto_cancel){if(get_val(PS4_L1)||get_val(PS4_R1)){set_val(PS4_LX,0);set_val(PS4_LY,0);set_val(PS4_L3,100);set_val(PS4_L3,0);}}else if(l2_cancel){if(get_val(PS4_L2)){set_val(PS4_LX,0);set_val(PS4_LY,0);set_val(PS4_L3,100);set_val(PS4_L3,0);}}}}}
            process_dribble_macros();
        }
    }
}`;
}

// ─── Shareable build codes ───────────────────────────────────────────────────
// Compact, URL-safe encoding of a build so members can paste a code in Discord.
function encodeBuild(b) {
  const posI = POSITIONS.indexOf(b.position);
  const archI = (ARCHETYPES[b.position] || []).indexOf(b.archetype);
  const jsI = JUMPSHOTS.indexOf(b.jumpshot);
  const tier = t => BADGE_TIERS.indexOf(t);
  const parts = [
    b.controller === "Xbox" ? 1 : 0,
    posI, archI, jsI, b.releaseSpeed ?? 50,
    b.stats.shooting3, b.stats.midrange, b.stats.ball_handle, b.stats.speed, b.stats.strength,
    tier(b.badges.hotzone), tier(b.badges.greenmachine), tier(b.badges.heatcheck),
  ];
  try {
    return "CZ" + btoa(parts.join(".")).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  } catch (e) { return ""; }
}

function decodeBuild(code) {
  try {
    const raw = code.trim().replace(/^CZ/, "").replace(/-/g, "+").replace(/_/g, "/");
    const parts = atob(raw).split(".").map(Number);
    if (parts.length < 13 || parts.some(isNaN)) return null;
    const [ctrl, posI, archI, jsI, rel, s3, mid, bh, spd, str, hz, gm, hc] = parts;
    const position = POSITIONS[posI];
    if (!position) return null;
    const archetype = (ARCHETYPES[position] || [])[archI] || ARCHETYPES[position][0];
    const jumpshot = JUMPSHOTS[jsI] || "Pro Two";
    return {
      controller: ctrl === 1 ? "Xbox" : "PS",
      position, archetype, jumpshot, releaseSpeed: rel,
      stats: { shooting3: s3, midrange: mid, ball_handle: bh, speed: spd, strength: str },
      badges: { hotzone: BADGE_TIERS[hz] ?? "None", greenmachine: BADGE_TIERS[gm] ?? "None", heatcheck: BADGE_TIERS[hc] ?? "None" },
    };
  } catch (e) { return null; }
}

// ─── UI Components ───────────────────────────────────────────────────────────
function StatSlider({ label, value, onChange, min = 25, max = 99 }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ color: "#bbb", fontSize: 13 }}>{label}</span>
        <span style={{ color: "#e8003d", fontWeight: 800, fontSize: 13 }}>{value}</span>
      </div>
      <input type="range" min={min} max={max} value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: "#e8003d", cursor: "pointer" }} />
    </div>
  );
}

function Sel({ label, value, onChange, options }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ color: "#888", fontSize: 11, display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: 0.8 }}>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}
        style={{ width: "100%", background: "#181818", color: "#fff", border: "1px solid #2a2a2a", borderRadius: 6, padding: "9px 10px", fontSize: 13, cursor: "pointer" }}>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function ValRow({ label, value, sub }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "10px 0", borderBottom: "1px solid #161616" }}>
      <div>
        <div style={{ color: "#ccc", fontSize: 13 }}>{label}</div>
        {sub && <div style={{ color: "#383838", fontSize: 11, marginTop: 2 }}>{sub}</div>}
      </div>
      <div style={{ color: "#e8003d", fontWeight: 800, fontSize: 14, marginLeft: 16, flexShrink: 0 }}>{value}</div>
    </div>
  );
}

function OnOffBadge({ on }) {
  return (
    <span style={{ background: on ? "#00ff8822" : "#33333322", color: on ? "#00ff88" : "#555", border: `1px solid ${on ? "#00ff8844" : "#333"}`, borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 700 }}>
      {on ? "ON" : "OFF"}
    </span>
  );
}

export default function App() {
  const [step, setStep]         = useState(1);
  const [controller, setCtrl]   = useState("PS");
  const [position, setPos]      = useState("Point Guard");
  const [archetype, setArch]    = useState("Playmaker");
  const [jumpshot, setJump]     = useState("Pro Two");
  const [releaseSpeed, setRel]  = useState(50);
  const [stats, setStats]       = useState({ shooting3: 78, midrange: 72, ball_handle: 78, speed: 82, strength: 60 });
  const [badges, setBadges]     = useState({ hotzone: "None", greenmachine: "None", heatcheck: "None" });
  const [vals, setVals]         = useState(null);
  const [gpc, setGpc]           = useState("");
  const [tab, setTab]           = useState("values");
  const [copied, setCopied]     = useState(false);
  const [buildName, setBuildName] = useState("");
  const [saved, setSaved]       = useState([]);
  const [savedLoaded, setSavedLoaded] = useState(false);
  const [toast, setToast]       = useState("");
  const [calibration, setCalibration] = useState(0);   // -3..+3 steps
  const [labTiming, setLabTiming] = useState("");       // optional 2KLab ms override
  const [shareCode, setShareCode] = useState("");       // import field
  const [showShare, setShowShare] = useState(false);

  const archetypeOptions = ARCHETYPES[position];

  // Load saved builds once on mount (browser localStorage)
  if (!savedLoaded) {
    setSavedLoaded(true);
    try {
      const raw = localStorage.getItem("coldz_builds");
      if (raw) setSaved(JSON.parse(raw));
    } catch (e) { /* no saved builds yet */ }
  }

  function showToast(msg) { setToast(msg); setTimeout(() => setToast(""), 2200); }

  function currentBuild() {
    return { controller, position, archetype, jumpshot, releaseSpeed, stats, badges };
  }

  function buildWithTuning() {
    return {
      position, archetype, jumpshot, releaseSpeed, ...stats, badges,
      calibration,
      labTiming: labTiming === "" ? 0 : Number(labTiming),
    };
  }

  function handleGenerate() {
    const build = buildWithTuning();
    const v = calcValues(build);
    setVals(v);
    setGpc(buildGPC(build, v, controller));
    setStep(3);
    setTab("values");
  }

  // Re-run generation in place (used by calibration buttons on the result screen)
  function regenerate(nextCalibration) {
    const build = { ...buildWithTuning(), calibration: nextCalibration };
    const v = calcValues(build);
    setVals(v);
    setGpc(buildGPC(build, v, controller));
  }

  function handleCalibrate(dir) {
    // dir: +1 if greens hit LATE (need more delay), -1 if EARLY (need less)
    const next = Math.max(-3, Math.min(3, calibration + dir));
    setCalibration(next);
    regenerate(next);
    showToast(dir > 0 ? "Nudged later (+6ms)" : "Nudged earlier (−6ms)");
  }

  function applyPreset(name) {
    const p = PRESETS[name];
    if (!p) return;
    setCtrl(p.controller); setPos(p.position); setArch(p.archetype);
    setJump(p.jumpshot); setRel(p.releaseSpeed);
    setStats(p.stats); setBadges(p.badges);
    setCalibration(0); setLabTiming("");
    showToast(`Loaded preset: ${name}`);
    setStep(2);
  }

  function handleCopyShareCode() {
    const code = encodeBuild(currentBuild());
    if (!code) { showToast("Couldn't generate code"); return; }
    navigator.clipboard.writeText(code);
    showToast("Build code copied — paste it in Discord");
  }

  function handleImportShareCode() {
    const b = decodeBuild(shareCode);
    if (!b) { showToast("Invalid build code"); return; }
    setCtrl(b.controller); setPos(b.position); setArch(b.archetype);
    setJump(b.jumpshot); setRel(b.releaseSpeed);
    setStats(b.stats); setBadges(b.badges);
    setCalibration(0); setLabTiming(""); setShareCode(""); setShowShare(false);
    showToast("Build imported");
    setStep(2);
  }

  function handleCopy() {
    navigator.clipboard.writeText(gpc);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  function handleDownload() {
    const safe = `${archetype}_${position}`.replace(/[^a-z0-9]/gi, "_");
    const blob = new Blob([gpc], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ColdzZen_${safe}.gpc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleSaveBuild() {
    const name = (buildName || `${archetype} ${position}`).trim();
    const entry = { id: Date.now(), name, ...currentBuild() };
    const next = [entry, ...saved.filter(b => b.name !== name)].slice(0, 12);
    setSaved(next);
    setBuildName("");
    try {
      localStorage.setItem("coldz_builds", JSON.stringify(next));
      showToast(`Saved "${name}"`);
    } catch (e) { showToast("Couldn't save build"); }
  }

  function handleLoadBuild(b) {
    setCtrl(b.controller); setPos(b.position); setArch(b.archetype);
    setJump(b.jumpshot); setRel(b.releaseSpeed ?? 50);
    setStats(b.stats); setBadges(b.badges);
    setCalibration(0); setLabTiming("");
    showToast(`Loaded "${b.name}"`);
    setStep(2);
  }

  function handleDeleteBuild(id) {
    const next = saved.filter(b => b.id !== id);
    setSaved(next);
    try { localStorage.setItem("coldz_builds", JSON.stringify(next)); } catch (e) {}
  }

  const isoLR = vals ? ["B-BREAK","ESCAPE","MOMENTUM"][vals.Iso_LR_Profile] : "";
  const isoUD = vals ? ["BTB SPAM","CURRY","D-BOOK"][vals.Iso_UD_Profile] : "";
  const qs    = vals ? ["OFF","AUTO STOP","L2 STOP"][vals.Quickstop_Mode] : "";

  const S = {
    wrap:    { minHeight: "100vh", background: "#080808", fontFamily: "'Inter','Segoe UI',sans-serif", color: "#fff", paddingBottom: 60 },
    header:  { background: "#0d0d0d", borderBottom: "2px solid #e8003d", padding: "16px 20px", display: "flex", alignItems: "center" },
    logo:    { fontSize: 20, fontWeight: 900, letterSpacing: 1 },
    red:     { color: "#e8003d" },
    vip:     { background: "#e8003d", color: "#fff", fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, letterSpacing: 1 },
    card:    { background: "#111", border: "1px solid #1e1e1e", borderRadius: 10, padding: 18, marginBottom: 14 },
    cardRed: { background: "#0e0004", border: "1px solid #e8003d33", borderRadius: 10, padding: 18, marginBottom: 14 },
    sec:     { fontSize: 11, fontWeight: 700, color: "#e8003d", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 },
    btn:     { background: "#e8003d", color: "#fff", border: "none", borderRadius: 7, padding: "13px 0", fontWeight: 800, fontSize: 14, cursor: "pointer", width: "100%", letterSpacing: 0.5 },
    ghost:   { background: "transparent", color: "#444", border: "1px solid #222", borderRadius: 7, padding: "11px 0", fontWeight: 600, fontSize: 13, cursor: "pointer", width: "100%", marginTop: 8 },
    ctrl:    a => ({ flex: 1, padding: "10px 0", borderRadius: 7, fontWeight: 700, fontSize: 13, cursor: "pointer", border: a ? "2px solid #e8003d" : "1px solid #222", background: a ? "#1a0008" : "#141414", color: a ? "#e8003d" : "#555", transition: "all 0.15s" }),
    tab:     a => ({ flex: 1, padding: "9px 0", background: a ? "#e8003d" : "#181818", color: a ? "#fff" : "#555", border: "none", borderRadius: 6, fontWeight: 700, fontSize: 12, cursor: "pointer" }),
    prog:    { display: "flex", gap: 6, padding: "16px 20px 0" },
    dot:     (a, d) => ({ flex: 1, height: 3, borderRadius: 2, background: d ? "#e8003d" : a ? "#e8003d55" : "#1a1a1a", transition: "all 0.3s" }),
    code:    { background: "#050505", border: "1px solid #1a1a1a", borderRadius: 8, padding: 14, fontSize: 10.5, color: "#7fff7f", fontFamily: "monospace", whiteSpace: "pre-wrap", overflowX: "auto", maxHeight: 340, overflowY: "auto", lineHeight: 1.65 },
    inner:   { background: "#0d0d0d", borderRadius: 8, padding: "0 14px" },
  };

  return (
    <div style={S.wrap}>
      {/* Header */}
      <div style={S.header}>
        <div>
          <div style={S.logo}>COLDZ <span style={S.red}>ZEN</span></div>
          <div style={{ color: "#333", fontSize: 11, marginTop: 1 }}>NBA 2K26 · Script Generator</div>
        </div>
        <div style={{ marginLeft: "auto" }}><span style={S.vip}>VIP</span></div>
      </div>

      {/* Progress */}
      <div style={S.prog}>
        <div style={S.dot(step===1, step>1)} />
        <div style={S.dot(step===2, step>2)} />
        <div style={S.dot(step===3, false)} />
      </div>

      <div style={{ padding: "14px 16px 0" }}>

        {/* STEP 1 */}
        {step === 1 && <>
          <div style={S.card}>
            <div style={S.sec}>⚡ Quick Start Presets</div>
            <div style={{ color: "#555", fontSize: 12, marginBottom: 12 }}>Don't know your exact attributes? Start from a tuned preset and adjust.</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {Object.keys(PRESETS).map(name => (
                <button key={name} onClick={() => applyPreset(name)}
                  style={{ background: "#161616", color: "#ddd", border: "1px solid #262626", borderRadius: 7, padding: "10px 8px", fontSize: 12, fontWeight: 600, cursor: "pointer", textAlign: "left" }}>
                  {name}
                </button>
              ))}
            </div>
            <button onClick={() => setShowShare(!showShare)}
              style={{ background: "transparent", color: "#e8003d", border: "1px solid #e8003d33", borderRadius: 7, padding: "10px 0", fontSize: 12, fontWeight: 700, cursor: "pointer", width: "100%", marginTop: 10 }}>
              {showShare ? "✕ Close" : "🔗 Import a Build Code"}
            </button>
            {showShare && (
              <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
                <input value={shareCode} onChange={e => setShareCode(e.target.value)} placeholder="Paste code (CZ…)"
                  style={{ flex: 1, background: "#181818", color: "#fff", border: "1px solid #2a2a2a", borderRadius: 6, padding: "9px 10px", fontSize: 13 }} />
                <button onClick={handleImportShareCode} style={{ background: "#e8003d", color: "#fff", border: "none", borderRadius: 6, padding: "0 16px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Load</button>
              </div>
            )}
          </div>

          <div style={S.card}>
            <div style={S.sec}>🎮 Controller</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button style={S.ctrl(controller==="PS")}   onClick={() => setCtrl("PS")}>PlayStation</button>
              <button style={S.ctrl(controller==="Xbox")} onClick={() => setCtrl("Xbox")}>Xbox</button>
            </div>
          </div>

          <div style={S.card}>
            <div style={S.sec}>🏀 Your Build</div>
            <Sel label="Position"       value={position}  onChange={v => { setPos(v); setArch(ARCHETYPES[v][0]); }} options={POSITIONS} />
            <Sel label="Archetype"      value={archetype} onChange={setArch} options={archetypeOptions} />
            <div style={{ marginBottom: 14 }}>
              <label style={{ color: "#888", fontSize: 11, display: "block", marginBottom: 5, textTransform: "uppercase", letterSpacing: 0.8 }}>Jumpshot Base</label>
              <select value={jumpshot} onChange={e => setJump(e.target.value)}
                style={{ width: "100%", background: "#181818", color: "#fff", border: "1px solid #2a2a2a", borderRadius: 6, padding: "9px 10px", fontSize: 13, cursor: "pointer" }}>
                {JUMPSHOTS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
              {JUMPSHOT_DATA[jumpshot] && (
                <div style={{ marginTop: 7, background: "#0d0d0d", borderRadius: 6, padding: "8px 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: JUMPSHOT_DATA[jumpshot].speed === "Very Fast" ? "#00ff88" : JUMPSHOT_DATA[jumpshot].speed === "Fast" ? "#88ff44" : JUMPSHOT_DATA[jumpshot].speed === "Slow" ? "#ff6644" : "#aaa" }}>
                      ⚡ {JUMPSHOT_DATA[jumpshot].speed}
                    </span>
                    <div style={{ color: "#383838", fontSize: 11, marginTop: 2 }}>{JUMPSHOT_DATA[jumpshot].req}</div>
                  </div>
                  <div style={{ color: "#e8003d", fontWeight: 800, fontSize: 13 }}>
                    {JUMPSHOT_DATA[jumpshot].delay >= 0 ? `+${JUMPSHOT_DATA[jumpshot].delay}ms` : `${JUMPSHOT_DATA[jumpshot].delay}ms`}
                  </div>
                </div>
              )}
            </div>

            <div style={{ marginBottom: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8 }}>Release Speed</span>
                <span style={{ color: "#e8003d", fontWeight: 800, fontSize: 13 }}>
                  {releaseSpeed <= 33 ? "Slower" : releaseSpeed >= 67 ? "Faster" : "Balanced"} · {releaseSpeed}
                </span>
              </div>
              <input type="range" min={0} max={100} value={releaseSpeed}
                onChange={e => setRel(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#e8003d", cursor: "pointer" }} />
              <div style={{ color: "#383838", fontSize: 11, marginTop: 2 }}>Match your shot creator's release speed slider</div>
            </div>
          </div>

          {saved.length > 0 && (
            <div style={S.card}>
              <div style={S.sec}>💾 Saved Builds</div>
              {saved.map(b => (
                <div key={b.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: "1px solid #181818" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: "#ddd", fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.name}</div>
                    <div style={{ color: "#444", fontSize: 11 }}>{b.archetype} · {b.jumpshot}</div>
                  </div>
                  <button onClick={() => handleLoadBuild(b)} style={{ background: "#1a0008", color: "#e8003d", border: "1px solid #e8003d44", borderRadius: 6, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Load</button>
                  <button onClick={() => handleDeleteBuild(b.id)} style={{ background: "transparent", color: "#444", border: "1px solid #222", borderRadius: 6, padding: "6px 9px", fontSize: 12, cursor: "pointer" }}>✕</button>
                </div>
              ))}
            </div>
          )}

          <button style={S.btn} onClick={() => setStep(2)}>Next: Attributes & Badges →</button>
        </>}

        {/* STEP 2 */}
        {step === 2 && <>
          <div style={S.card}>
            <div style={S.sec}>📊 Attributes</div>
            <StatSlider label="3-Point Shot"        value={stats.shooting3}  onChange={v => setStats(p=>({...p,shooting3:v}))} />
            <StatSlider label="Mid-Range Shot"      value={stats.midrange}   onChange={v => setStats(p=>({...p,midrange:v}))} />
            <StatSlider label="Ball Handle"         value={stats.ball_handle}onChange={v => setStats(p=>({...p,ball_handle:v}))} />
            <StatSlider label="Speed / Accel"       value={stats.speed}      onChange={v => setStats(p=>({...p,speed:v}))} />
            <StatSlider label="Strength"            value={stats.strength}   onChange={v => setStats(p=>({...p,strength:v}))} />
          </div>

          <div style={S.card}>
            <div style={S.sec}>🏅 Key Badges</div>
            <Sel label="Hot Zone Hunter" value={badges.hotzone}      onChange={v => setBadges(p=>({...p,hotzone:v}))}      options={BADGE_TIERS} />
            <Sel label="Green Machine"   value={badges.greenmachine} onChange={v => setBadges(p=>({...p,greenmachine:v}))} options={BADGE_TIERS} />
            <Sel label="Heat Check"      value={badges.heatcheck}    onChange={v => setBadges(p=>({...p,heatcheck:v}))}    options={BADGE_TIERS} />
          </div>

          <div style={S.card}>
            <div style={S.sec}>🎯 2KLab Timing (Optional)</div>
            <div style={{ color: "#555", fontSize: 12, marginBottom: 10 }}>
              Got your ideal timing from the 2KLab Jumpshot Recommender? Paste the ms value and we'll use your real number instead of our estimate.
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="number" inputMode="numeric" value={labTiming}
                onChange={e => setLabTiming(e.target.value)} placeholder="e.g. 142"
                style={{ flex: 1, background: "#181818", color: "#fff", border: "1px solid #2a2a2a", borderRadius: 6, padding: "9px 10px", fontSize: 13 }} />
              <span style={{ color: "#666", fontSize: 13 }}>ms</span>
              {labTiming !== "" && (
                <button onClick={() => setLabTiming("")} style={{ background: "transparent", color: "#555", border: "1px solid #222", borderRadius: 6, padding: "8px 10px", fontSize: 12, cursor: "pointer" }}>Clear</button>
              )}
            </div>
            {labTiming !== "" && (
              <div style={{ color: "#00ff88", fontSize: 11, marginTop: 6 }}>✓ Using your measured timing — overrides the estimate</div>
            )}
          </div>

          <button style={S.btn} onClick={handleGenerate}>⚡ Generate My Script</button>
          <button style={S.ghost} onClick={() => setStep(1)}>← Back</button>
        </>}
        {step === 3 && vals && <>
          <div style={S.cardRed}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 11, color: "#e8003d", fontWeight: 700, letterSpacing: 1, textTransform: "uppercase" }}>Script Ready</div>
                <div style={{ fontSize: 17, fontWeight: 900, marginTop: 3 }}>{archetype} {position}</div>
                <div style={{ fontSize: 12, color: "#383838", marginTop: 3 }}>{jumpshot} · {controller==="PS" ? "PlayStation" : "Xbox"} · NBA 2K26</div>
                <div style={{ marginTop: 6 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 4, background: vals.source === "2KLab" ? "#00ff8822" : "#88888822", color: vals.source === "2KLab" ? "#00ff88" : "#999", border: `1px solid ${vals.source === "2KLab" ? "#00ff8844" : "#444"}` }}>
                    {vals.source === "2KLab" ? "2KLAB TIMING" : "ESTIMATED"}
                  </span>
                  {calibration !== 0 && (
                    <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 4, background: "#e8003d22", color: "#e8003d", border: "1px solid #e8003d44", marginLeft: 6 }}>
                      CALIBRATED {calibration > 0 ? `+${calibration * 6}ms` : `${calibration * 6}ms`}
                    </span>
                  )}
                </div>
              </div>
              <span style={S.vip}>VIP</span>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <button style={S.tab(tab==="values")} onClick={() => setTab("values")}>Values</button>
              <button style={S.tab(tab==="code")}   onClick={() => setTab("code")}>GPC Code</button>
              <button style={S.tab(tab==="guide")}  onClick={() => setTab("guide")}>Guide</button>
            </div>

            {tab === "values" && (
              <div style={S.inner}>
                <div style={{ padding: "10px 0", borderBottom: "1px solid #161616" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ color: "#ccc", fontSize: 13 }}>Jumpshot Base</div>
                      <div style={{ color: "#383838", fontSize: 11, marginTop: 2 }}>{JUMPSHOT_DATA[jumpshot]?.req}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ color: JUMPSHOT_DATA[jumpshot]?.speed === "Very Fast" ? "#00ff88" : JUMPSHOT_DATA[jumpshot]?.speed === "Fast" ? "#88ff44" : JUMPSHOT_DATA[jumpshot]?.speed === "Slow" ? "#ff6644" : "#aaa", fontWeight: 800, fontSize: 13 }}>
                        {JUMPSHOT_DATA[jumpshot]?.speed}
                      </div>
                      <div style={{ color: "#e8003d", fontSize: 11, marginTop: 2 }}>
                        {JUMPSHOT_DATA[jumpshot]?.delay >= 0 ? `+${JUMPSHOT_DATA[jumpshot]?.delay}ms offset` : `${JUMPSHOT_DATA[jumpshot]?.delay}ms offset`}
                      </div>
                    </div>
                  </div>
                </div>
                <ValRow label="Standstill / Spot-Up" value={`${vals.Shot_Delay_Standstill}ms`} sub="Latest release — used when standing still" />
                <ValRow label="Catch-and-Shoot"      value={`${vals.Shot_Delay_Catch}ms`}      sub="Baseline — light movement at release" />
                <ValRow label="Dribble Pull-Up"      value={`${vals.Shot_Delay_PullUp}ms`}     sub="Earliest release — used while dribbling" />
                <ValRow label="Shot Humanizer"            value={vals.Shot_Humanizer}         sub="Anti-cheat variance — lower = tighter" />
                <ValRow label="Drift Range"               value={`${vals.Drift_Min} → ${vals.Drift_Max}`} sub="Stick variance on release" />
                <ValRow label="Insta Hold"                value={`${vals.Insta_Hold_ms}ms`}  sub="Catch-and-shoot hold time" />
                <ValRow label="Insta Delay"               value={`${vals.Insta_Delay_ms}ms`} sub="Secondary release window" />
                <ValRow label="Turbo Fades"               value={<OnOffBadge on={!!vals.Turbo_Fades_Active} />} sub="Drive-and-fade timing assist" />
                <ValRow label="Insta Shot Mode"           value={<OnOffBadge on={!!vals.Insta_Shot_Active} />}  sub="L3/R3 catch-and-shoot" />
                <ValRow label="Dribble Macros"            value={<OnOffBadge on={!!vals.Dribble_Macros_Active} />} sub={`L/R: ${isoLR}  ·  U/D: ${isoUD}`} />
                <ValRow label="Auto Meter Dunk"           value={<OnOffBadge on={!!vals.Meter_Dunk_Active} />}  sub="CIRCLE + R2 to trigger in-game" />
                <ValRow label="Stamina Saver"             value={<OnOffBadge on={!!vals.Stamina_Saver_Active} />} sub="Movement friction reduction" />
                <ValRow label="Quickstop Mode"            value={<span style={{ color: "#e8003d", fontWeight: 700, fontSize: 13 }}>{qs}</span>} sub="Player momentum cancel" />
                <ValRow label="RS Shot Assist"            value={<OnOffBadge on={!!vals.RS_Shooting_Active} />}  sub="Right stick shot timing" />

                {/* Calibration */}
                <div style={{ marginTop: 14, marginBottom: 8, padding: 14, background: "#100005", border: "1px solid #e8003d33", borderRadius: 8 }}>
                  <div style={{ color: "#e8003d", fontWeight: 800, fontSize: 13, marginBottom: 4 }}>🎯 Dial In Your Timing</div>
                  <div style={{ color: "#888", fontSize: 12, marginBottom: 12, lineHeight: 1.6 }}>
                    Load the script, take 10 shots in the gym, then tell it what happened. Each tap shifts the delay 6ms and regenerates instantly.
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => handleCalibrate(-1)} disabled={calibration <= -3}
                      style={{ flex: 1, background: calibration <= -3 ? "#141414" : "#1a0008", color: calibration <= -3 ? "#444" : "#e8003d", border: "1px solid #e8003d44", borderRadius: 7, padding: "12px 0", fontWeight: 700, fontSize: 13, cursor: calibration <= -3 ? "default" : "pointer" }}>
                      ⬅ Greens hitting early
                    </button>
                    <button onClick={() => handleCalibrate(1)} disabled={calibration >= 3}
                      style={{ flex: 1, background: calibration >= 3 ? "#141414" : "#1a0008", color: calibration >= 3 ? "#444" : "#e8003d", border: "1px solid #e8003d44", borderRadius: 7, padding: "12px 0", fontWeight: 700, fontSize: 13, cursor: calibration >= 3 ? "default" : "pointer" }}>
                      Greens hitting late ➡
                    </button>
                  </div>
                  {calibration !== 0 && (
                    <button onClick={() => { setCalibration(0); regenerate(0); showToast("Calibration reset"); }}
                      style={{ background: "transparent", color: "#666", border: "none", fontSize: 11, cursor: "pointer", marginTop: 8, width: "100%" }}>
                      Reset calibration
                    </button>
                  )}
                </div>
              </div>
            )}

            {tab === "code" && <>
              <div style={S.code}>{gpc}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button style={{ ...S.btn, flex: 1 }} onClick={handleCopy}>
                  {copied ? "✅ Copied!" : "📋 Copy"}
                </button>
                <button style={{ ...S.btn, flex: 1, background: "#1a0008", color: "#e8003d", border: "1px solid #e8003d44" }} onClick={handleDownload}>
                  ⬇ Download .gpc
                </button>
              </div>
              <div style={{ color: "#282828", fontSize: 11, textAlign: "center", marginTop: 8 }}>
                Download imports straight into Zen Studio — File → Open
              </div>
            </>}

            {tab === "guide" && (
              <div style={{ fontSize: 13, color: "#888", lineHeight: 1.9 }}>
                <div style={{ color: "#e8003d", fontWeight: 800, marginBottom: 12, fontSize: 14 }}>How to install</div>
                {[
                  ["1", "Copy the GPC Code from the Code tab"],
                  ["2", "Open Zen Studio on PC → New Script → paste it in → hit Compile"],
                  ["3", "Connect your Cronus Zen via USB → select a slot → click Program"],
                  ["4", "Plug your controller into the Cronus Zen"],
                  ["5", "Boot NBA 2K26 and test in the practice gym before going online"],
                  ["6", "Fine-tune Shot Delay ±5ms on the device if greens feel slightly off"],
                ].map(([n, t]) => (
                  <div key={n} style={{ display: "flex", gap: 12, marginBottom: 10, alignItems: "flex-start" }}>
                    <span style={{ background: "#e8003d", color: "#fff", borderRadius: "50%", width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, flexShrink: 0 }}>{n}</span>
                    <span>{t}</span>
                  </div>
                ))}
                <div style={{ marginTop: 14, background: "#0d0d0d", borderRadius: 8, padding: 12, borderLeft: "3px solid #e8003d" }}>
                  <div style={{ color: "#e8003d", fontWeight: 700, fontSize: 12, marginBottom: 4 }}>💡 Pro Tip</div>
                  <div style={{ color: "#666", fontSize: 12 }}>
                    All values are adjustable live on the device — hold L2 + OPTIONS to open the menu. Your build-tuned defaults load automatically but you can dial them in further from there.
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Save this build */}
          <div style={S.card}>
            <div style={S.sec}>💾 Save This Build</div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={buildName}
                onChange={e => setBuildName(e.target.value)}
                placeholder={`${archetype} ${position}`}
                style={{ flex: 1, background: "#181818", color: "#fff", border: "1px solid #2a2a2a", borderRadius: 6, padding: "9px 10px", fontSize: 13 }}
              />
              <button onClick={handleSaveBuild} style={{ background: "#e8003d", color: "#fff", border: "none", borderRadius: 6, padding: "0 18px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Save</button>
            </div>
            <div style={{ color: "#383838", fontSize: 11, marginTop: 6 }}>Saved builds load instantly from the first screen next time.</div>
            <button onClick={handleCopyShareCode}
              style={{ background: "transparent", color: "#e8003d", border: "1px solid #e8003d33", borderRadius: 7, padding: "10px 0", fontSize: 12, fontWeight: 700, cursor: "pointer", width: "100%", marginTop: 10 }}>
              🔗 Copy Build Code for Discord
            </button>
            <div style={{ color: "#383838", fontSize: 11, marginTop: 6 }}>Share your exact build — others paste it to load it instantly.</div>
          </div>

          <button style={S.ghost} onClick={() => { setStep(1); setVals(null); setGpc(""); }}>← Generate New Script</button>

          <div style={{ marginTop: 14, background: "#0a0a0a", border: "1px solid #161616", borderRadius: 8, padding: 12 }}>
            <div style={{ color: "#555", fontSize: 11, lineHeight: 1.7 }}>
              <strong style={{ color: "#777" }}>On the timing values:</strong> jumpshot offsets are tuned estimates based on each base's known release speed, normalized to 2K26's ~200ms timing range. They're a strong starting point — always test in the gym and fine-tune Shot Delay ±5ms for your own display lag. For frame-exact per-base data, cross-check with 2KLab's custom jumpshot tables.
            </div>
          </div>

          <div style={{ textAlign: "center", color: "#1e1e1e", fontSize: 11, marginTop: 14 }}>
            discord.gg/coldz · Coldz Zen VIP
          </div>
        </>}

      </div>

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", background: "#e8003d", color: "#fff", padding: "10px 20px", borderRadius: 8, fontSize: 13, fontWeight: 700, boxShadow: "0 4px 20px rgba(232,0,61,0.4)", zIndex: 100 }}>
          {toast}
        </div>
      )}
    </div>
  );
}
