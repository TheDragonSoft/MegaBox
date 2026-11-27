import { useState } from "react";
import {
  Cpu,
  FolderOpen,
  Gamepad2,
  HardDrive,
  KeyRound,
  Lock,
  Monitor,
  Power,
  Settings,
  Shield,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { PowerAction, SecretKey } from "../bindings";
import { api } from "../ipc/client";
import { type SettingsSection, useMegaBoxStore } from "../store/useMegaBoxStore";

const SIDEBAR_GROUPS: ReadonlyArray<
  ReadonlyArray<{ id: SettingsSection; label: string; icon: typeof Settings }>
> = [
  [
    { id: "system", label: "System", icon: Settings },
    { id: "library", label: "Storage & Paths", icon: HardDrive },
  ],
  [
    { id: "display", label: "Display", icon: Monitor },
    { id: "power", label: "Power", icon: Power },
    { id: "audio", label: "Audio", icon: Volume2 },
    { id: "controller", label: "Controller", icon: Gamepad2 },
  ],
  [
    { id: "emulators", label: "Emulators", icon: Cpu },
    { id: "scrapers", label: "Scrapers & Keys", icon: KeyRound },
    { id: "kiosk", label: "Kiosk & Security", icon: Shield },
  ],
];

/**
 * Exact 1:1 recreation of Steam Big Picture Settings (`Screenshot 143535.png`)
 * and Controller Diagram (`Screenshot 143600.png`).
 */
export function SettingsView() {
  const bootstrap = useMegaBoxStore((s) => s.bootstrap);
  const section = useMegaBoxStore((s) => s.settingsSection);
  const scrapers = useMegaBoxStore((s) => s.scrapers);
  const emulators = useMegaBoxStore((s) => s.emulators);
  const volume = useMegaBoxStore((s) => s.volume);
  const monitors = useMegaBoxStore((s) => s.monitors);
  const connectedControllerName = useMegaBoxStore((s) => s.connectedControllerName);

  const setSettingsSection = useMegaBoxStore((s) => s.setSettingsSection);
  const saveConfig = useMegaBoxStore((s) => s.saveConfig);
  const saveScraperSecret = useMegaBoxStore((s) => s.saveScraperSecret);
  const clearScraperSecret = useMegaBoxStore((s) => s.clearScraperSecret);
  const saveEmulator = useMegaBoxStore((s) => s.saveEmulator);
  const setVolume = useMegaBoxStore((s) => s.setVolume);
  const setMonitorFullscreen = useMegaBoxStore((s) => s.setMonitorFullscreen);
  const runPowerAction = useMegaBoxStore((s) => s.runPowerAction);
  const openPinModal = useMegaBoxStore((s) => s.openPinModal);
  const kioskLock = useMegaBoxStore((s) => s.kioskLock);

  const [mediaRoot, setMediaRoot] = useState(bootstrap?.config.media_root ?? "");
  const [steamOverride, setSteamOverride] = useState(bootstrap?.config.steam_root_override ?? "");
  const [secretInputs, setSecretInputs] = useState<Partial<Record<SecretKey, string>>>({});
  const [pendingPower, setPendingPower] = useState<PowerAction | null>(null);

  if (!bootstrap) return null;
  const volPercent = Math.round((volume.level ?? 0.75) * 100);

  const browseFolder = async (setter: (v: string) => void) => {
    const picked = await api.pickFile("folder");
    if (picked) setter(picked);
  };

  return (
    <div
      data-testid="settings-view"
      data-focus-scope="modal"
      className="fixed inset-x-0 top-[44px] bottom-[40px] z-30 flex bg-[#11151b]"
    >
      {/* Left 20% SteamOS Settings Sidebar (`143535`) */}
      <aside className="w-[20%] min-w-[230px] max-w-[310px] bg-[#23272e] py-5 overflow-y-auto mb-no-scrollbar">
        {SIDEBAR_GROUPS.map((group, gIdx) => (
          <div key={gIdx}>
            {gIdx > 0 && <div className="mx-5 my-2.5 border-t border-white/10" />}
            {group.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-focusable="true"
                  data-focus-default={active ? "true" : undefined}
                  data-active={active ? "true" : undefined}
                  data-testid={`settings-nav-${item.id}`}
                  onClick={() => setSettingsSection(item.id)}
                  className="sbp-sidebar-item w-full px-5 py-3 flex items-center gap-3.5 text-[14.5px] text-[#c4cbd4] hover:text-white cursor-pointer"
                >
                  <Icon className="w-[17px] h-[17px] shrink-0 text-[#b0b8c3]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </aside>

      {/* Right 80% Settings Pane */}
      <div className="flex-1 overflow-y-auto mb-no-scrollbar px-12 py-8">
        <div className="max-w-4xl space-y-5">
          {section === "system" && (
            <>
              <h1 className="text-[24px] font-bold text-white">System</h1>

              <div className="text-[13px] font-semibold text-[#c4cbd4] pt-1">MegaBox Runtime</div>
              <div className="space-y-2">
                <div className="sbp-setting-row px-5 py-3.5 flex items-center justify-between text-[14px]">
                  <span className="text-white">Version</span>
                  <span className="text-[#9aa3ae]">MegaBox v{bootstrap.version} (Open Source)</span>
                </div>
                <div className="sbp-setting-row px-5 py-3.5 flex items-center justify-between text-[14px]">
                  <span className="text-white">Install Mode</span>
                  <span className="text-[#9aa3ae]">
                    {bootstrap.paths.portable ? "Portable (portable.txt)" : "Standard Install"}
                  </span>
                </div>
                <div className="sbp-setting-row px-5 py-3.5 flex items-center justify-between text-[14px]">
                  <span className="text-white">Data Directory</span>
                  <span className="text-[#9aa3ae] text-xs font-mono">{bootstrap.paths.data_dir}</span>
                </div>
              </div>

              <div className="text-[13px] font-semibold text-[#c4cbd4] pt-2">Windows Startup</div>
              <div className="space-y-2">
                <div className="sbp-setting-row px-5 py-3.5 flex items-center justify-between">
                  <span className="text-[14px] text-white">Launch MegaBox on Windows Startup</span>
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={() =>
                      void saveConfig({ launch_on_startup: !bootstrap.config.launch_on_startup })
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                      bootstrap.config.launch_on_startup ? "bg-[#1a9fff]" : "bg-[#3b424d]"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        bootstrap.config.launch_on_startup ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="sbp-setting-row px-5 py-3.5 flex items-center justify-between">
                  <span className="text-[14px] text-white">Enable Guide-Button Refocus Chord</span>
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={() =>
                      void saveConfig({
                        guide_chord_enabled: !bootstrap.config.guide_chord_enabled,
                      })
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                      bootstrap.config.guide_chord_enabled ? "bg-[#1a9fff]" : "bg-[#3b424d]"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        bootstrap.config.guide_chord_enabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </>
          )}

          {section === "library" && (
            <>
              <h1 className="text-[24px] font-bold text-white">Storage &amp; Paths</h1>
              <div className="space-y-3">
                <div className="sbp-setting-row p-5 space-y-2.5">
                  <div className="text-[14px] font-semibold text-white">Custom Artwork / Media Root</div>
                  <div className="flex gap-2">
                    <input
                      value={mediaRoot}
                      onChange={(e) => setMediaRoot(e.target.value)}
                      placeholder={bootstrap.paths.default_media_root}
                      className="flex-1 px-3.5 py-2 bg-[#2a303a] rounded-[2px] text-sm text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => void browseFolder(setMediaRoot)}
                      className="sbp-setting-btn px-4 py-2 text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>Browse</span>
                    </button>
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => void saveConfig({ media_root: mediaRoot.trim() || null })}
                      className="sbp-setting-btn px-4 py-2 text-[13px] font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>

                <div className="sbp-setting-row p-5 space-y-2.5">
                  <div className="text-[14px] font-semibold text-white">
                    Steam Folder Override (auto-detected via Windows Registry)
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={steamOverride}
                      onChange={(e) => setSteamOverride(e.target.value)}
                      placeholder="C:\\Program Files (x86)\\Steam"
                      className="flex-1 px-3.5 py-2 bg-[#2a303a] rounded-[2px] text-sm text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => void browseFolder(setSteamOverride)}
                      className="sbp-setting-btn px-4 py-2 text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-4 h-4" />
                      <span>Browse</span>
                    </button>
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() =>
                        void saveConfig({ steam_root_override: steamOverride.trim() || null })
                      }
                      className="sbp-setting-btn px-4 py-2 text-[13px] font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {section === "display" && (
            <>
              <h1 className="text-[24px] font-bold text-white">Display</h1>
              <div className="text-[13px] text-[#9aa3ae]">
                Move MegaBox fullscreen onto any connected TV or monitor.
              </div>
              <div className="space-y-2">
                {monitors.map((m, idx) => (
                  <div
                    key={m.id}
                    className="sbp-setting-row px-5 py-3.5 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-[14px] font-medium text-white">{m.name}</div>
                      <div className="text-[12px] text-[#8d96a3]">
                        {m.width} × {m.height} {m.primary ? "· Primary Display" : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => void setMonitorFullscreen(idx, true)}
                      className="sbp-setting-btn px-4 py-2 text-[13px] font-medium cursor-pointer"
                    >
                      Use Fullscreen
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {section === "power" && (
            <>
              <h1 className="text-[24px] font-bold text-white">Power</h1>
              {pendingPower ? (
                <div
                  data-testid="settings-power-confirm"
                  className="sbp-setting-row p-5 border border-rose-400/40 space-y-4"
                >
                  <div className="text-[15px] font-semibold text-white">
                    Confirm action: {pendingPower.replace("_", " ").toUpperCase()}?
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => {
                        const act = pendingPower;
                        setPendingPower(null);
                        void runPowerAction(act);
                      }}
                      className="sbp-white-focus px-6 py-2.5 rounded-[2px] bg-rose-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => setPendingPower(null)}
                      className="sbp-setting-btn px-6 py-2.5 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {(
                    [
                      { id: "exit_app", label: "Exit MegaBox", desc: "Return to Windows desktop" },
                      { id: "sleep", label: "Sleep", desc: "Put this PC into low-power sleep" },
                      { id: "restart", label: "Restart", desc: "Reboot Windows" },
                      { id: "shutdown", label: "Shut Down", desc: "Power off this PC" },
                    ] as const
                  ).map((p) => (
                    <div
                      key={p.id}
                      className="sbp-setting-row px-5 py-3.5 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-[14px] font-medium text-white">{p.label}</div>
                        <div className="text-[12px] text-[#8d96a3]">{p.desc}</div>
                      </div>
                      <button
                        type="button"
                        data-focusable="true"
                        onClick={() => setPendingPower(p.id)}
                        className="sbp-setting-btn px-5 py-2 text-[13px] font-medium cursor-pointer"
                      >
                        {p.label}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {section === "audio" && (
            <>
              <h1 className="text-[24px] font-bold text-white">Audio</h1>
              <div className="sbp-setting-row p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-medium text-white">
                    Master Output Volume {volume.supported ? "(Windows WASAPI)" : "(Preview)"}
                  </span>
                  <span className="text-[14px] font-semibold text-white">
                    {volume.muted ? "Muted" : `${volPercent}%`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={() => void setVolume(volume.level ?? 0.75, !volume.muted)}
                    className="sbp-setting-btn p-2.5 cursor-pointer"
                  >
                    {volume.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    data-focusable="true"
                    min={0}
                    max={100}
                    step={5}
                    value={volPercent}
                    onChange={(e) => void setVolume(Number(e.target.value) / 100, false)}
                    className="w-full accent-[#1a9fff] cursor-pointer"
                  />
                </div>
              </div>
            </>
          )}

          {section === "controller" && (
            <>
              <h1 className="text-[24px] font-bold text-white">Controller</h1>
              <p className="text-[13px] text-[#b8bec7]">
                {connectedControllerName
                  ? `Detected controller: ${connectedControllerName}`
                  : "Plug in or pair any Xbox, PlayStation DualSense/DS4, or Nintendo Switch Pro controller and press any button to activate 10-foot navigation."}
              </p>
              {/* Clean line-art gamepad illustration inspired by 143600 */}
              <div className="sbp-setting-row py-10 flex flex-col items-center justify-center gap-4">
                <svg
                  viewBox="0 0 320 200"
                  className="w-[260px] h-auto text-white"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M88 44 C118 44, 130 56, 160 56 C190 56, 202 44, 232 44 C264 44, 286 78, 294 128 C300 162, 284 182, 260 180 C240 178, 224 148, 204 142 L116 142 C96 148, 80 178, 60 180 C36 182, 20 162, 26 128 C34 78, 56 44, 88 44 Z" />
                  <path d="M84 78 v26 M71 91 h26" />
                  <circle cx="222" cy="78" r="7" />
                  <circle cx="240" cy="94" r="7" />
                  <circle cx="222" cy="110" r="7" />
                  <circle cx="204" cy="94" r="7" />
                  <circle cx="122" cy="118" r="14" />
                  <circle cx="196" cy="118" r="14" />
                  <circle cx="160" cy="86" r="9" />
                </svg>
                <div className="text-xs text-[#9aa3ae]">
                  Dual-layer input: Native Windows XInput + 60fps WebView2 HTML5 Gamepad API
                </div>
              </div>
            </>
          )}

          {section === "emulators" && (
            <>
              <h1 className="text-[24px] font-bold text-white">Emulators</h1>
              <div className="space-y-2.5">
                {emulators.map((emu) => (
                  <div
                    key={emu.id}
                    className="sbp-setting-row px-5 py-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-white">{emu.name}</div>
                      <div className="text-[12px] text-[#8d96a3] truncate">
                        {emu.executable_path ?? "Executable not configured"}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={async () => {
                        const picked = await api.pickFile("executable");
                        if (picked) {
                          await saveEmulator({ ...emu, executable_path: picked });
                        }
                      }}
                      className="sbp-setting-btn px-4 py-2 text-[13px] font-medium shrink-0 cursor-pointer"
                    >
                      Locate .exe
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {section === "scrapers" && (
            <>
              <h1 className="text-[24px] font-bold text-white">Scrapers &amp; API Keys</h1>
              <p className="text-[13px] text-[#9aa3ae]">
                Zero embedded API keys. Optional credentials are stored securely in Windows
                Credential Manager.
              </p>
              <div className="space-y-3">
                {scrapers.map((prov) => (
                  <div key={prov.id} className="sbp-setting-row p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-semibold text-white">{prov.name}</span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-[2px] ${
                          prov.status.state === "ready"
                            ? "bg-[#59bf40]/20 text-[#7ae061]"
                            : "bg-white/10 text-[#9aa3ae]"
                        }`}
                      >
                        {prov.status.state === "ready" ? "Ready" : "Not Configured"}
                      </span>
                    </div>
                    {prov.required_keys.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {prov.required_keys.map((sk) => (
                          <div key={sk} className="flex gap-2">
                            <input
                              type="password"
                              placeholder={sk}
                              value={secretInputs[sk] ?? ""}
                              onChange={(e) =>
                                setSecretInputs((prev) => ({ ...prev, [sk]: e.target.value }))
                              }
                              className="flex-1 px-3 py-1.5 bg-[#2a303a] rounded-[2px] text-xs text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const val = secretInputs[sk] ?? "";
                                if (val.trim()) {
                                  void saveScraperSecret(sk, val.trim());
                                  setSecretInputs((prev) => ({ ...prev, [sk]: "" }));
                                }
                              }}
                              className="sbp-setting-btn px-3 py-1.5 text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => void clearScraperSecret(sk)}
                              className="sbp-setting-btn px-2.5 py-1.5 text-xs cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}

          {section === "kiosk" && (
            <>
              <h1 className="text-[24px] font-bold text-white">Kiosk &amp; Security</h1>
              <div className="sbp-setting-row px-5 py-4 flex items-center justify-between">
                <div>
                  <div className="text-[14px] font-semibold text-white">Kiosk PIN Lock</div>
                  <div className="text-[12px] text-[#8d96a3]">
                    Protect Settings, game edits, and shutdown behind a 4-symbol Argon2id PIN.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={() =>
                      openPinModal({ mode: "set", reason: "Configure 4-symbol Kiosk PIN" })
                    }
                    className="sbp-setting-btn px-4 py-2 text-[13px] font-medium inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>{bootstrap.kiosk.pin_configured ? "Change PIN" : "Set PIN"}</span>
                  </button>
                  {bootstrap.kiosk.pin_configured && !bootstrap.kiosk.locked && (
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => void kioskLock()}
                      className="sbp-setting-btn px-4 py-2 text-[13px] font-medium cursor-pointer"
                    >
                      Lock Now
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
