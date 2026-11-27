//! Zero-key automatic artwork & metadata enrichment for EVERY game in MegaBox:
//! 1. Official Steam Store Search + AppDetails + Steam CDN (`library_600x900`, `header`, `library_hero`, `logo`)
//! 2. GOG Public Catalog API (`coverVertical`, `coverHorizontal`, `screenshots`) for non-Steam PC titles
//! 3. Open-source Libretro Thumbnails (`Named_Boxarts`, `Named_Snaps`, `Named_Titles`) for emulated ROMs
//!
//! Every downloaded image is verified (`HTTP 200`, `image/*`, `>= 512` bytes) and cached locally inside
//! `<media_root>/<Platform>/<AssetFolder>/` so MegaBox works offline afterward with zero API keys.

use crate::config::resolve_media_file;
use crate::model::{Game, LaunchSource, LaunchTarget, MediaAsset, MediaAssetKind, ScrapedMetadata};
use crate::scrapers::MAX_IMAGE_BYTES;
use serde::Deserialize;
use std::collections::BTreeMap;
use std::path::Path;

const MIN_IMAGE_BYTES: usize = 512;

#[derive(Debug, Default)]
pub struct AutoEnrichResult {
    pub metadata: Option<ScrapedMetadata>,
    pub downloaded_assets: Vec<(MediaAssetKind, String, String)>,
}

/// Returns true if a game is missing core artwork slots (`BoxFront`, `Header`, `Hero`) or basic description.
pub fn game_needs_enrichment(game: &Game, media: &BTreeMap<String, MediaAsset>) -> bool {
    let has_valid_file = |kind: MediaAssetKind| -> bool {
        media
            .get(kind.as_str())
            .map(|a| Path::new(&a.path).is_file())
            .unwrap_or(false)
    };
    !has_valid_file(MediaAssetKind::BoxFront)
        || !has_valid_file(MediaAssetKind::Header)
        || !has_valid_file(MediaAssetKind::Hero)
        || (game.description.is_none() && game.developer.is_none())
}

/// Automatically resolves and downloads missing artwork & metadata for one game using zero-key public sources.
pub async fn auto_enrich_game(
    http: &reqwest::Client,
    game: &Game,
    targets: &[LaunchTarget],
    platform_name: &str,
    media_root: &Path,
    existing_media: &BTreeMap<String, MediaAsset>,
) -> AutoEnrichResult {
    let mut result = AutoEnrichResult::default();
    let mut have: BTreeMap<MediaAssetKind, bool> = BTreeMap::new();

    for kind in [
        MediaAssetKind::BoxFront,
        MediaAssetKind::Header,
        MediaAssetKind::Hero,
        MediaAssetKind::ClearLogo,
    ] {
        let locked_or_present = existing_media
            .get(kind.as_str())
            .map(|a| a.locked || Path::new(&a.path).is_file())
            .unwrap_or(false);
        have.insert(kind, locked_or_present);
    }

    let is_pc = game.platform_id.eq_ignore_ascii_case("windows");

    // 1. Direct Steam AppID (if Steam target) OR Steam public store search (PC & cross-platform titles)
    let known_steam_id = targets.iter().find_map(|t| match &t.source {
        LaunchSource::Steam { app_id, .. } => Some(app_id.clone()),
        _ => None,
    });

    let steam_app_id = match known_steam_id {
        Some(id) => Some(id),
        None if is_pc => search_steam_app_id(http, &game.title).await,
        None => None,
    };

    if let Some(ref app_id) = steam_app_id {
        let app_details = fetch_steam_app_details(http, app_id).await;
        if let Some(ref det) = app_details {
            if let Some(meta) = det.to_scraped_metadata() {
                result.metadata = Some(meta);
            }
        }

        let base =
            format!("https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/{app_id}");
        let fallback_header = app_details.as_ref().and_then(|d| d.header_image.clone());
        let fallback_shot = app_details
            .as_ref()
            .and_then(|d| d.first_screenshot.clone());

        if !*have.get(&MediaAssetKind::BoxFront).unwrap_or(&false) {
            let mut urls = vec![
                format!("{base}/library_600x900_2x.jpg"),
                format!("{base}/library_600x900.jpg"),
            ];
            if let Some(ref h) = fallback_header {
                urls.push(h.clone());
            }
            if let Some(path) = try_download_first_image(
                http,
                media_root,
                platform_name,
                &game.id,
                MediaAssetKind::BoxFront,
                &urls,
            )
            .await
            {
                have.insert(MediaAssetKind::BoxFront, true);
                result.downloaded_assets.push((
                    MediaAssetKind::BoxFront,
                    path,
                    "steam_auto".to_owned(),
                ));
            }
        }

        if !*have.get(&MediaAssetKind::Header).unwrap_or(&false) {
            let mut urls = Vec::new();
            if let Some(ref h) = fallback_header {
                urls.push(h.clone());
            }
            urls.push(format!("{base}/header.jpg"));
            if let Some(path) = try_download_first_image(
                http,
                media_root,
                platform_name,
                &game.id,
                MediaAssetKind::Header,
                &urls,
            )
            .await
            {
                have.insert(MediaAssetKind::Header, true);
                result.downloaded_assets.push((
                    MediaAssetKind::Header,
                    path,
                    "steam_auto".to_owned(),
                ));
            }
        }

        if !*have.get(&MediaAssetKind::Hero).unwrap_or(&false) {
            let mut urls = vec![
                format!("{base}/library_hero_2x.jpg"),
                format!("{base}/library_hero.jpg"),
            ];
            if let Some(ref s) = fallback_shot {
                urls.push(s.clone());
            }
            if let Some(ref h) = fallback_header {
                urls.push(h.clone());
            }
            if let Some(path) = try_download_first_image(
                http,
                media_root,
                platform_name,
                &game.id,
                MediaAssetKind::Hero,
                &urls,
            )
            .await
            {
                have.insert(MediaAssetKind::Hero, true);
                result.downloaded_assets.push((
                    MediaAssetKind::Hero,
                    path,
                    "steam_auto".to_owned(),
                ));
            }
        }

        if !*have.get(&MediaAssetKind::ClearLogo).unwrap_or(&false) {
            let urls = vec![format!("{base}/logo_2x.png"), format!("{base}/logo.png")];
            if let Some(path) = try_download_first_image(
                http,
                media_root,
                platform_name,
                &game.id,
                MediaAssetKind::ClearLogo,
                &urls,
            )
            .await
            {
                have.insert(MediaAssetKind::ClearLogo, true);
                result.downloaded_assets.push((
                    MediaAssetKind::ClearLogo,
                    path,
                    "steam_auto".to_owned(),
                ));
            }
        }
    }

    // 2. GOG Public Catalog fallback (catches non-Steam / DRM-free PC games with vertical cover + screenshots)
    let still_missing_core = !*have.get(&MediaAssetKind::BoxFront).unwrap_or(&false)
        || !*have.get(&MediaAssetKind::Header).unwrap_or(&false)
        || !*have.get(&MediaAssetKind::Hero).unwrap_or(&false);

    if is_pc && still_missing_core {
        if let Some(gog) = search_gog_catalog(http, &game.title).await {
            if result.metadata.is_none() {
                result.metadata = gog.to_scraped_metadata();
            }
            if !*have.get(&MediaAssetKind::BoxFront).unwrap_or(&false) {
                if let Some(ref url) = gog.cover_vertical {
                    if let Some(path) = try_download_first_image(
                        http,
                        media_root,
                        platform_name,
                        &game.id,
                        MediaAssetKind::BoxFront,
                        std::slice::from_ref(url),
                    )
                    .await
                    {
                        have.insert(MediaAssetKind::BoxFront, true);
                        result.downloaded_assets.push((
                            MediaAssetKind::BoxFront,
                            path,
                            "gog_auto".to_owned(),
                        ));
                    }
                }
            }
            if !*have.get(&MediaAssetKind::Header).unwrap_or(&false) {
                if let Some(ref url) = gog.cover_horizontal {
                    if let Some(path) = try_download_first_image(
                        http,
                        media_root,
                        platform_name,
                        &game.id,
                        MediaAssetKind::Header,
                        std::slice::from_ref(url),
                    )
                    .await
                    {
                        have.insert(MediaAssetKind::Header, true);
                        result.downloaded_assets.push((
                            MediaAssetKind::Header,
                            path,
                            "gog_auto".to_owned(),
                        ));
                    }
                }
            }
            if !*have.get(&MediaAssetKind::Hero).unwrap_or(&false) {
                let mut urls = Vec::new();
                if let Some(ref s) = gog.hero_screenshot {
                    urls.push(s.clone());
                }
                if let Some(ref h) = gog.cover_horizontal {
                    urls.push(h.clone());
                }
                if let Some(path) = try_download_first_image(
                    http,
                    media_root,
                    platform_name,
                    &game.id,
                    MediaAssetKind::Hero,
                    &urls,
                )
                .await
                {
                    have.insert(MediaAssetKind::Hero, true);
                    result.downloaded_assets.push((
                        MediaAssetKind::Hero,
                        path,
                        "gog_auto".to_owned(),
                    ));
                }
            }
        }
    }

    // 3. Open-source Libretro Thumbnails for emulated console / arcade ROMs
    if !is_pc {
        if let Some(repo) = libretro_repo_for_platform(&game.platform_id) {
            let candidate_names = build_libretro_candidate_names(&game.title, targets);

            if !*have.get(&MediaAssetKind::BoxFront).unwrap_or(&false) {
                let urls: Vec<String> = candidate_names
                    .iter()
                    .map(|name| libretro_raw_url(repo, "Named_Boxarts", name))
                    .collect();
                if let Some(path) = try_download_first_image(
                    http,
                    media_root,
                    platform_name,
                    &game.id,
                    MediaAssetKind::BoxFront,
                    &urls,
                )
                .await
                {
                    have.insert(MediaAssetKind::BoxFront, true);
                    result.downloaded_assets.push((
                        MediaAssetKind::BoxFront,
                        path,
                        "libretro_auto".to_owned(),
                    ));
                }
            }

            if !*have.get(&MediaAssetKind::Header).unwrap_or(&false) {
                let mut urls: Vec<String> = candidate_names
                    .iter()
                    .map(|name| libretro_raw_url(repo, "Named_Titles", name))
                    .collect();
                urls.extend(
                    candidate_names
                        .iter()
                        .map(|name| libretro_raw_url(repo, "Named_Snaps", name)),
                );
                if let Some(path) = try_download_first_image(
                    http,
                    media_root,
                    platform_name,
                    &game.id,
                    MediaAssetKind::Header,
                    &urls,
                )
                .await
                {
                    have.insert(MediaAssetKind::Header, true);
                    result.downloaded_assets.push((
                        MediaAssetKind::Header,
                        path,
                        "libretro_auto".to_owned(),
                    ));
                }
            }

            if !*have.get(&MediaAssetKind::Hero).unwrap_or(&false) {
                let urls: Vec<String> = candidate_names
                    .iter()
                    .map(|name| libretro_raw_url(repo, "Named_Snaps", name))
                    .collect();
                if let Some(path) = try_download_first_image(
                    http,
                    media_root,
                    platform_name,
                    &game.id,
                    MediaAssetKind::Hero,
                    &urls,
                )
                .await
                {
                    have.insert(MediaAssetKind::Hero, true);
                    result.downloaded_assets.push((
                        MediaAssetKind::Hero,
                        path,
                        "libretro_auto".to_owned(),
                    ));
                }
            }
        }
    }

    result
}

// ---------- Steam Store Search & AppDetails ----------

#[derive(Debug, Deserialize)]
struct SteamSearchResponse {
    #[serde(default)]
    items: Vec<SteamSearchItem>,
}

#[derive(Debug, Deserialize)]
struct SteamSearchItem {
    id: u64,
    name: String,
    #[serde(rename = "type", default)]
    kind: String,
}

async fn search_steam_app_id(http: &reqwest::Client, title: &str) -> Option<String> {
    let encoded = percent_encode_query(title);
    let url =
        format!("https://store.steampowered.com/api/storesearch/?term={encoded}&l=english&cc=US");
    let resp = http.get(&url).send().await.ok()?.error_for_status().ok()?;
    let parsed: SteamSearchResponse = resp.json().await.ok()?;

    parsed
        .items
        .into_iter()
        .filter(|it| it.kind.is_empty() || it.kind.eq_ignore_ascii_case("app"))
        .map(|it| {
            let score = title_match_score(title, &it.name);
            (it, score)
        })
        .filter(|(_, score)| *score >= 0.65)
        .max_by(|(a, sa), (b, sb)| {
            sa.total_cmp(sb)
                .then_with(|| b.name.len().cmp(&a.name.len()))
        })
        .map(|(it, _)| it.id.to_string())
}

struct SteamAppMeta {
    developers: Vec<String>,
    publishers: Vec<String>,
    release_year: Option<u16>,
    short_description: Option<String>,
    genres: Vec<String>,
    header_image: Option<String>,
    first_screenshot: Option<String>,
}

impl SteamAppMeta {
    fn to_scraped_metadata(&self) -> Option<ScrapedMetadata> {
        let meta = ScrapedMetadata {
            title: None,
            release_year: self.release_year,
            developer: self.developers.first().cloned(),
            publisher: self.publishers.first().cloned(),
            description: self.short_description.clone(),
            genres: if self.genres.is_empty() {
                None
            } else {
                Some(self.genres.clone())
            },
            max_players: None,
        };
        if meta.release_year.is_none()
            && meta.developer.is_none()
            && meta.publisher.is_none()
            && meta.description.is_none()
            && meta.genres.is_none()
        {
            None
        } else {
            Some(meta)
        }
    }
}

async fn fetch_steam_app_details(http: &reqwest::Client, app_id: &str) -> Option<SteamAppMeta> {
    let url = format!("https://store.steampowered.com/api/appdetails?appids={app_id}&l=english");
    let resp = http.get(&url).send().await.ok()?.error_for_status().ok()?;
    let root: serde_json::Value = resp.json().await.ok()?;
    let entry = root.get(app_id)?;
    if !entry
        .get("success")
        .and_then(|v| v.as_bool())
        .unwrap_or(false)
    {
        return None;
    }
    let data = entry.get("data")?;

    let developers = data
        .get("developers")
        .and_then(|v| v.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|x| x.as_str().map(str::trim).filter(|s| !s.is_empty()))
                .map(str::to_owned)
                .collect()
        })
        .unwrap_or_default();

    let publishers = data
        .get("publishers")
        .and_then(|v| v.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|x| x.as_str().map(str::trim).filter(|s| !s.is_empty()))
                .map(str::to_owned)
                .collect()
        })
        .unwrap_or_default();

    let release_year = data
        .get("release_date")
        .and_then(|r| r.get("date"))
        .and_then(|d| d.as_str())
        .and_then(parse_release_year);

    let short_description = data
        .get("short_description")
        .and_then(|v| v.as_str())
        .map(strip_html_entities)
        .filter(|s| !s.is_empty());

    let genres = data
        .get("genres")
        .and_then(|v| v.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|g| g.get("description").and_then(|d| d.as_str()))
                .map(|s| s.trim().to_owned())
                .filter(|s| !s.is_empty())
                .collect()
        })
        .unwrap_or_default();

    let header_image = data
        .get("header_image")
        .and_then(|v| v.as_str())
        .filter(|s| s.starts_with("http"))
        .map(str::to_owned);

    let first_screenshot = data
        .get("screenshots")
        .and_then(|v| v.as_array())
        .and_then(|arr| arr.first())
        .and_then(|s| s.get("path_full"))
        .and_then(|v| v.as_str())
        .filter(|s| s.starts_with("http"))
        .map(str::to_owned);

    Some(SteamAppMeta {
        developers,
        publishers,
        release_year,
        short_description,
        genres,
        header_image,
        first_screenshot,
    })
}

// ---------- GOG Public Catalog ----------

struct GogHit {
    cover_vertical: Option<String>,
    cover_horizontal: Option<String>,
    hero_screenshot: Option<String>,
    developer: Option<String>,
    publisher: Option<String>,
    release_year: Option<u16>,
}

impl GogHit {
    fn to_scraped_metadata(&self) -> Option<ScrapedMetadata> {
        if self.developer.is_none() && self.publisher.is_none() && self.release_year.is_none() {
            return None;
        }
        Some(ScrapedMetadata {
            title: None,
            release_year: self.release_year,
            developer: self.developer.clone(),
            publisher: self.publisher.clone(),
            description: None,
            genres: None,
            max_players: None,
        })
    }
}

async fn search_gog_catalog(http: &reqwest::Client, title: &str) -> Option<GogHit> {
    let encoded = percent_encode_query(title);
    let url = format!("https://catalog.gog.com/v1/catalog?limit=5&query=like:{encoded}");
    let resp = http.get(&url).send().await.ok()?.error_for_status().ok()?;
    let root: serde_json::Value = resp.json().await.ok()?;
    let products = root.get("products")?.as_array()?;

    let best = products
        .iter()
        .filter_map(|p| {
            let name = p.get("title")?.as_str()?;
            let score = title_match_score(title, name);
            if score >= 0.65 {
                Some((p, score, name.len()))
            } else {
                None
            }
        })
        .max_by(|a, b| a.1.total_cmp(&b.1).then_with(|| b.2.cmp(&a.2)))?
        .0;

    let cover_vertical = best
        .get("coverVertical")
        .and_then(|v| v.as_str())
        .filter(|s| s.starts_with("http"))
        .map(str::to_owned);
    let cover_horizontal = best
        .get("coverHorizontal")
        .and_then(|v| v.as_str())
        .filter(|s| s.starts_with("http"))
        .map(str::to_owned);
    let hero_screenshot = best
        .get("screenshots")
        .and_then(|v| v.as_array())
        .and_then(|arr| arr.first())
        .and_then(|v| v.as_str())
        .map(|raw| raw.replace("{formatter}", "1600"))
        .filter(|s| s.starts_with("http"));
    let developer = best
        .get("developers")
        .and_then(|v| v.as_array())
        .and_then(|arr| arr.first())
        .and_then(|v| v.as_str())
        .map(str::to_owned);
    let publisher = best
        .get("publishers")
        .and_then(|v| v.as_array())
        .and_then(|arr| arr.first())
        .and_then(|v| v.as_str())
        .map(str::to_owned);
    let release_year = best
        .get("releaseDate")
        .and_then(|v| v.as_str())
        .and_then(parse_release_year);

    Some(GogHit {
        cover_vertical,
        cover_horizontal,
        hero_screenshot,
        developer,
        publisher,
        release_year,
    })
}

// ---------- Libretro Open-Source Console Thumbnails ----------

pub fn libretro_repo_for_platform(platform_id: &str) -> Option<&'static str> {
    match platform_id.to_ascii_lowercase().as_str() {
        "nes" => Some("Nintendo_-_Nintendo_Entertainment_System"),
        "snes" => Some("Nintendo_-_Super_Nintendo_Entertainment_System"),
        "n64" => Some("Nintendo_-_Nintendo_64"),
        "gamecube" => Some("Nintendo_-_GameCube"),
        "wii" => Some("Nintendo_-_Wii"),
        "gba" => Some("Nintendo_-_Game_Boy_Advance"),
        "nds" => Some("Nintendo_-_Nintendo_DS"),
        "genesis" => Some("Sega_-_Mega_Drive_-_Genesis"),
        "dreamcast" => Some("Sega_-_Dreamcast"),
        "ps1" => Some("Sony_-_PlayStation"),
        "ps2" => Some("Sony_-_PlayStation_2"),
        "psp" => Some("Sony_-_PlayStation_Portable"),
        "arcade" => Some("MAME"),
        _ => None,
    }
}

pub fn sanitize_libretro_name(raw: &str) -> String {
    raw.chars()
        .map(|c| match c {
            '&' | '*' | '/' | ':' | '`' | '<' | '>' | '?' | '\\' | '|' | '"' => '_',
            _ => c,
        })
        .collect::<String>()
        .trim()
        .to_owned()
}

fn build_libretro_candidate_names(title: &str, targets: &[LaunchTarget]) -> Vec<String> {
    let mut names = Vec::new();
    let mut push_unique = |s: String| {
        let cleaned = sanitize_libretro_name(&s);
        if !cleaned.is_empty() && !names.contains(&cleaned) {
            names.push(cleaned);
        }
    };

    // Exact ROM filename stem first (often already has No-Intro / Redump region tag like `(USA)`)
    for t in targets {
        if let LaunchSource::Emulator { rom_path, .. } = &t.source {
            if let Some(stem) = Path::new(rom_path).file_stem().and_then(|s| s.to_str()) {
                push_unique(stem.to_owned());
            }
        }
    }
    push_unique(format!("{title} (USA)"));
    push_unique(format!("{title} (World)"));
    push_unique(format!("{title} (Europe)"));
    push_unique(format!("{title} (Japan)"));
    push_unique(title.to_owned());
    names
}

fn libretro_raw_url(repo: &str, category: &str, name: &str) -> String {
    let encoded = percent_encode_path_segment(&format!("{name}.png"));
    format!(
        "https://raw.githubusercontent.com/libretro-thumbnails/{repo}/master/{category}/{encoded}"
    )
}

// ---------- Safe Image Downloader ----------

async fn try_download_first_image(
    http: &reqwest::Client,
    media_root: &Path,
    platform_name: &str,
    game_id: &str,
    kind: MediaAssetKind,
    urls: &[String],
) -> Option<String> {
    for url in urls {
        let Ok(resp) = http.get(url).send().await else {
            continue;
        };
        if !resp.status().is_success() {
            continue;
        }
        let content_type = resp
            .headers()
            .get(reqwest::header::CONTENT_TYPE)
            .and_then(|v| v.to_str().ok())
            .unwrap_or("")
            .to_ascii_lowercase();
        let ext = if content_type.contains("png") || url.to_ascii_lowercase().contains(".png") {
            "png"
        } else if content_type.contains("webp") || url.to_ascii_lowercase().contains(".webp") {
            "webp"
        } else if content_type.contains("jpeg")
            || content_type.contains("jpg")
            || url.to_ascii_lowercase().contains(".jpg")
        {
            "jpg"
        } else if !content_type.starts_with("image/") {
            continue;
        } else {
            "jpg"
        };

        if let Some(len) = resp.content_length() {
            if (len as usize) > MAX_IMAGE_BYTES || (len as usize) < MIN_IMAGE_BYTES {
                continue;
            }
        }
        let Ok(bytes) = resp.bytes().await else {
            continue;
        };
        if bytes.len() < MIN_IMAGE_BYTES || bytes.len() > MAX_IMAGE_BYTES {
            continue;
        }

        let dest = resolve_media_file(media_root, platform_name, kind, game_id, ext);
        if let Some(parent) = dest.parent() {
            if tokio::fs::create_dir_all(parent).await.is_err() {
                continue;
            }
        }
        let tmp = dest.with_extension(format!("{ext}.tmp"));
        if tokio::fs::write(&tmp, &bytes).await.is_ok()
            && tokio::fs::rename(&tmp, &dest).await.is_ok()
        {
            return Some(dest.to_string_lossy().into_owned());
        }
    }
    None
}

// ---------- Pure String & Match Helpers ----------

pub fn normalize_match_key(raw: &str) -> String {
    raw.chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() {
                c.to_ascii_lowercase()
            } else {
                ' '
            }
        })
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

/// Computes a conservative `[0.0, 1.0]` similarity score between a game's local title and a store candidate.
pub fn title_match_score(wanted: &str, candidate: &str) -> f64 {
    let a = normalize_match_key(wanted);
    let b = normalize_match_key(candidate);
    if a.is_empty() || b.is_empty() {
        return 0.0;
    }
    if a == b {
        return 1.0;
    }
    let a_tokens: Vec<&str> = a.split_whitespace().collect();
    let b_tokens: Vec<&str> = b.split_whitespace().collect();
    let overlap = a_tokens.iter().filter(|tok| b_tokens.contains(tok)).count();
    if overlap == 0 {
        return 0.0;
    }
    let precision = overlap as f64 / b_tokens.len() as f64;
    let recall = overlap as f64 / a_tokens.len() as f64;
    let f1 = 2.0 * precision * recall / (precision + recall);
    // Slightly penalize DLC/Soundtrack/Demo hits when user title does not ask for them
    let noisy = ["soundtrack", "ost", "demo", "dlc", "artbook", "pack"];
    let noise_penalty = if noisy
        .iter()
        .any(|w| b_tokens.contains(w) && !a_tokens.contains(w))
    {
        0.25
    } else {
        0.0
    };
    (f1 - noise_penalty).max(0.0)
}

pub fn parse_release_year(raw: &str) -> Option<u16> {
    let bytes = raw.as_bytes();
    for win in bytes.windows(4) {
        if win.iter().all(u8::is_ascii_digit) {
            if let Ok(s) = std::str::from_utf8(win) {
                if let Ok(y) = s.parse::<u16>() {
                    if (1970..=2100).contains(&y) {
                        return Some(y);
                    }
                }
            }
        }
    }
    None
}

fn strip_html_entities(raw: &str) -> String {
    raw.replace("&amp;", "&")
        .replace("&quot;", "\"")
        .replace("&apos;", "'")
        .replace("&#39;", "'")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .trim()
        .to_owned()
}

fn percent_encode_query(input: &str) -> String {
    let mut out = String::with_capacity(input.len() * 2);
    for &b in input.as_bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            b' ' => out.push('+'),
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

fn percent_encode_path_segment(input: &str) -> String {
    let mut out = String::with_capacity(input.len() * 2);
    for &b in input.as_bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' | b'(' | b')' => {
                out.push(b as char);
            }
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn title_matching_prefers_exact_game_over_soundtrack_or_dlc() {
        assert_eq!(title_match_score("Hollow Knight", "Hollow Knight"), 1.0);
        assert!(
            title_match_score("Hollow Knight", "Hollow Knight")
                > title_match_score("Hollow Knight", "Hollow Knight - Official Soundtrack")
        );
        assert!(title_match_score("The Witcher 3: Wild Hunt", "The Witcher 3: Wild Hunt") > 0.95);
        assert!(title_match_score("Hades", "Completely Different Game") < 0.2);
    }

    #[test]
    fn parses_release_years_and_maps_libretro_systems() {
        assert_eq!(parse_release_year("24 Feb, 2017"), Some(2017));
        assert_eq!(parse_release_year("2012.01.16"), Some(2012));
        assert_eq!(parse_release_year("Coming Soon"), None);
        assert_eq!(
            libretro_repo_for_platform("snes"),
            Some("Nintendo_-_Super_Nintendo_Entertainment_System")
        );
        assert_eq!(
            sanitize_libretro_name("Zelda: A Link to the Past"),
            "Zelda_ A Link to the Past"
        );
    }
}
