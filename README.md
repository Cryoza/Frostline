# Frostline

An ambient glass theme for [Spicetify](https://spicetify.app). Charcoal glass panels float over a softly blurred copy of the album you're playing, and every accent (progress bar, volume, play button, Lossless badge) takes its colour from the cover and fades smoothly between songs.

![Frostline preview](screenshots/preview.png)

## Features
- **Ambient backdrop**: the current cover, blurred behind the whole app, swapping smoothly on every song.
- **Album-coloured accents**: read straight from the cover; grey covers get soft silver, no cover gets ice blue.
- **Glass everywhere it helps, solid where it matters**: see-through panels, but menus, search suggestions and sticky headers stay solid and readable.
- **Lyrics**: no flat colour block. The full-window lyrics and cover view fills the window edge to edge over the blurred cover; the top bar is tucked away and the player fades in when you point at the bottom edge.
- **Floating player bar**, film grain, rounded glowing cover art, accent-tinted hover states.
- **Clean Windows title bar**: the minimise / maximise / close corner blends into the glass.
- **Settings panel**: profile picture > **Frostline settings** for live sliders (blur, art strength, brightness, saturation, glass darkness, corner roundness, colour fade) and feature switches, including Performance mode.
- **Page-coloured sticky bars**: when you scroll a playlist or album, the title bar and column titles take that page's colour.
- **Full width when Now Playing is hidden**: no leftover strip; the main view stretches to the edge (can be switched off).
- **Light on your GPU**: the cover is blurred once per song into a tiny image instead of live on every frame; colour fades only touch the player bar; no polling or `:has()` checks; colours are cached per album and the next song's cover is preloaded.
- **Performance mode**: one switch for weaker PCs (tiny blurred cover, no glows, shadows or fades); about 30% more frames while scrolling.

## Install

### Spicetify Marketplace
Open **Marketplace > Themes**, search **Frostline**, click **Install**.

### Windows one-liner
Requires Spicetify. In PowerShell:
```powershell
iwr -useb https://raw.githubusercontent.com/Cryoza/Frostline/main/install.ps1 | iex
```

### Manual (any OS)
1. Copy the `Frostline` folder into your Spicetify `Themes` folder
   (it sits next to the config file that `spicetify -c` prints).
2. Run:
   ```
   spicetify config current_theme Frostline color_scheme Frost
   spicetify config inject_css 1 replace_colors 1 overwrite_assets 1 inject_theme_js 1
   spicetify apply
   ```

Colour schemes: `Frost` (default) and `Midnight` (darker base).

## Uninstall
- Marketplace: click **Remove** on the theme.
- One-liner install (restores your previous theme):
  ```powershell
  iwr -useb https://raw.githubusercontent.com/Cryoza/Frostline/main/uninstall.ps1 | iex
  ```
- Manual: `spicetify config current_theme <your previous theme>` then `spicetify apply`.

If Spotify ever looks broken after an update: `spicetify backup apply`, or `spicetify restore backup apply` to reset.

## Compatibility
Built for the current Spotify desktop UI with Spicetify 2.4x. The transparent title-bar fix is Windows only. Spotify renames internal class names from time to time; if something looks off after a Spotify update, please open an issue with a screenshot.

## Credits
Inspired by the community's glass themes (Hazy, Lucid, Comfy, Bloom). The title-bar strip is based on the technique those themes use.

## License
MIT
