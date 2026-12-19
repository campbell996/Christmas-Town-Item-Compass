# Christmas Town NorthStar

**Version:** 1.6.0  
**Author:** Evil_Panda_420  
**Game:** [Torn](https://www.torn.com/) — Christmas Town  
**Platforms:** Desktop userscript managers and Torn PDA

<p align="center">
  <a href="https://www.tampermonkey.net/script_installation.php#url=https://github.com/campbell996/Christmas-Town-Item-Compass/raw/refs/heads/main/Christmas_Town_NorthStar.user.js">
    <img src="https://img.shields.io/badge/Download%20Here-Install%20%2F%20Update%20CTIC-00ff66?style=for-the-badge&labelColor=06111f&color=00ff66" alt="Download / Update CTIC">
  </a>
</p>
<p align="center"><strong>for pda paste this in your script configure url. https://github.com/campbell996/Christmas-Town-Item-Compass/raw/refs/heads/main/Christmas_Town_NorthStar.user.js</strong></p>

Christmas Town NorthStar is a configurable seasonal helper for Torn's Christmas Town event. It highlights gifts, chests, keys and NPCs, points a colour-coded compass towards the nearest detected item, plays individual item alerts, tracks confirmed rewards, estimates their market value, and provides optional puzzle hints and a movable touchscreen D-pad.

The helper is designed for manual gameplay: **you move, collect, open chests, play minigames and submit answers yourself.** The script does not extend Torn's server-provided item visibility or automatically play the event.

<img src="NorthStar_Logo.png" alt="NorthStar compass emblem" width="200">

## Contents

- [Installation](#installation)
- [Quick start](#quick-start)
- [Main panel](#main-panel)
- [Item compass and highlight rings](#item-compass-and-highlight-rings)
- [Alert sounds](#alert-sounds)
- [Inventory and rewards](#inventory-and-rewards)
- [Combination chest hints](#combination-chest-hints)
- [Minigame hints](#minigame-hints)
- [Map and controls](#map-and-controls)
- [Touch D-pad](#touch-d-pad)
- [Panel themes](#panel-themes)
- [Saving settings and backups](#saving-settings-and-backups)
- [Privacy, requests and Torn rules](#privacy-requests-and-torn-rules)
- [Troubleshooting](#troubleshooting)
- [Release notes and validation](#release-notes-and-validation)
- [Credits](#credits)

## Installation

The same file, `Christmas_Town_NorthStar.user.js`, is used on both PC and Torn PDA. No separate mobile edition, API key, account credentials or backend setup is required.

```

> The link above points at the author's repository. The repository must contain the desired release before installing or updating from that URL. Check that the installed userscript reports version 1.6.0; this README does not verify the repository's current published version.

### Desktop (Tampermonkey)

1. Install a compatible userscript manager, such as Tampermonkey, for your browser.
2. Open the raw userscript URL, or open the downloaded `.user.js` file using your script manager.
3. Review the script and its requested permissions.
4. Install it, or replace the code in your existing Christmas Town Item Compass script (now renamed Christmas Town NorthStar).
5. Ensure the script is enabled and the manager is allowed to run userscripts on Torn.
6. Log in to Torn normally and open Christmas Town.
7. Refresh the page if the panel does not appear immediately.

The metadata matches Torn's main domains so the launcher can handle internal navigation; the Christmas Town helper activates only on its applicable game route.

### Torn PDA (Android)

1. Open Torn PDA and navigate to its userscript management settings.
2. Add or import a userscript using the raw URL above (the exact menu labels depend on your PDA version).
3. Enable the script for Torn.
4. If necessary, update or replace a previously installed copy instead of creating a duplicate.
5. Open or reload the Christmas Town page.
6. Tap or interact with the active game page. PDA can report browser focus differently from desktop, so the script also uses recent trusted touch/input to recognise an active session.

PDA uses its native HTTP bridge when available for the public item price catalog, while desktop can use the userscript manager's HTTP permission. Either platform can run the core launcher without that bridge.

### Updating an existing installation

- Export an inventory backup before updating if you want an extra copy.
- Update the same installed script, retaining the existing namespace and storage keys.
- If using a GitHub-hosted import, publish the new file to the existing raw path and refresh/update it through your manager.
- Do not leave both an old and new copy enabled.
- Existing colours, themes, chosen sounds, inventory and control preferences are normally retained in local storage.

## Quick start

1. Open Christmas Town and wait for the inline **Your NorthStar** panel.
2. Walk around using Torn's normal controls.
3. Watch the arrow above the map. When a supported item is detected, the arrow changes to that item's highlight colour and points towards it.
4. Follow the arrow manually, or use the optional touch D-pad.
5. Open **Settings → Colours** to customise highlights, alert sounds and panel appearance.
6. Open **Inventory** to check your recorded rewards and their estimated values.
7. Use Torn's own controls to open any combination chest or start a minigame. Supported hints appear in the temporary inline hints bar.

## Main panel

The inline panel is titled **Your NorthStar**, with a festive NorthStar compass emblem embedded directly in the script. It sits near the top of the Christmas Town interface. It contains three primary actions:

| Control | Function |
| --- | --- |
| **Inventory** | Opens or closes your local reward ledger, price table and backup tools. |
| **Bigger Map / Normal Map** | Toggles the expanded map display. |
| **Settings** | Opens the configuration area. |

Settings has three equal-width dropdowns: **Mini-game hints**, **Map & controls**, and **Colours**. Only one settings section is open at a time. The dropdowns start closed; select one to view its options. Opening another closes the previous section.

The temporary hints panel is separate from the main panel. It is positioned between the game area and the map directory and appears only when a supported chest or minigame is detected. It is not a movable floating chest window.

## Item compass and highlight rings

### How the compass works

The script reads recognised items from all item layers already loaded in the current map's document. It compares their positions against the local player marker or the centre of the native viewport when the marker cannot be reliably identified.

- The nearest enabled, measurable item becomes the compass target.
- The arrow rotates towards that target and adopts the target's configured ring colour.
- When there is no eligible target, the arrow returns to white.
- Highlights are attached to native item elements, so they follow the item as the map moves.
- The compass is anchored to the native map container, rather than to the whole browser window.

All loaded item layers are considered, including loaded elements outside the visible viewport. The script does **not** fetch hidden objects, query unloaded map tiles or increase the distance at which Torn supplies items. If items only appear around eight steps away, that may be the game's own loading behaviour; the compass cannot point to a target it has not received.

### Supported highlights and defaults

| Target | Default colour | Compass target? |
| --- | --- | --- |
| Mystery gift | Bright green — `#05FF00` | Yes |
| Bronze chest | Orange — `#FB7601` | Yes |
| Silver chest | Dark grey — `#383838` | Yes |
| Gold chest | Gold — `#FBD700` | Yes |
| Combination chest | Pink — `#FC01AC` | Yes |
| Bronze key | Amber — `#F99901` | Yes |
| Silver key | Silver grey — `#7A7776` | Yes |
| Gold key | Yellow — `#F9FF01` | Yes |
| Santa | Red — `#FF0100` | Ring only |
| Grinch | Green — `#58E16F` | Ring only |
| Other NPCs | Blue — `#03B1FF` | Ring only |

The default colours are based on the author's supplied screenshot. NPC rings have matching spacing controls but are not compass destinations and do not have the eight item-specific alert selectors.

### Changing colours

1. Open **Settings → Colours**.
2. Find the target card under **Highlight colours**.
3. Select its colour swatch and choose your preferred colour.
4. The ring updates, and that item's compass arrow will use the new colour when targeted.

Under **Map & controls**, use **Show item types** to enable or disable individual item and NPC types. The eight item filters control both highlights and compass eligibility. NPC filters operate on their own rings.

**Ring spacing** adjusts the offset around items and NPCs (2–12 px, default 5 px). **Show compass and rings** disables the item compass and item rings together; use the separate NPC filters to hide NPC highlights.

**Reset colours** restores the eleven highlight defaults without resetting sounds, themes or inventory.

## Alert sounds

### Default sounds

| Item | Default alert |
| --- | --- |
| Mystery gift | Sparkle |
| Bronze chest | Treasure found |
| Silver chest | Bubble |
| Gold chest | Beacon |
| Combination chest | Sci-fi chirp |
| Bronze key | Triple chime |
| Silver key | Wood block |
| Gold key | Coin pickup |

A sound plays when the nearest eligible target changes to a new item. This is a new-target notification, not a guarantee that every object on the map will produce a sound or that a reward has been collected.

### Choosing a sound

1. Open **Settings → Colours**.
2. Find the desired item card.
3. Press its **Alert sound** button to expand the sound list.
4. Press the play/test button to preview a sound.
5. Press **+** to select it. The selected sound shows a tick.
6. Repeat for any other item category.

Each category has its own independent selection. Available sounds are generated by Web Audio in the script: Classic ding, Bell, Double ding, Triple chime, Sparkle, Coin pickup, Treasure found, Success, Magic twinkle, Arcade, 8-bit pickup, Power up, Radar ping, Sonar, Beacon, Soft notification, Glass tap, Wood block, Pop, Bubble, Laser, Sci-fi chirp, Attention and Mini fanfare.

Under **Map & controls**:

- **Alert on new target** toggles automatic alerts.
- **Sound volume** adjusts playback from 0–100%, with 100% as the default.

To restore the eight original selections, use **Reset alert sounds** in Colours. This is separate from Reset colours.

Browsers and mobile WebViews may block audio until you interact with the page. Tap the page first, try a preview, check the device's media volume and verify that sound is enabled. Background/inactive gameplay is not used for new target alerts.

## Inventory and rewards

The inventory is an **earned-rewards history**, not a mirror of your current Torn item inventory. A reward remains in the log even if you subsequently use, sell or give away the actual item in Torn.

### Automatic recording

While Christmas Town is active and your account can be detected, the script looks for explicit reward confirmations from supported visible game messages and responses to requests made by Torn itself. It can record:

- Mystery gift pickups and confirmed gift contents.
- Bronze, silver, gold and combination chest events and confirmed chest rewards.
- Bronze, silver and gold keys.
- Other rewards, including supported minigame prizes.
- Recognised Christmas Bucks purchases and recorded Bucks spent.

Simply seeing an item or watching it disappear is not counted as a pickup. A chest or gift event and its named contents are separate records; named chest contents are not counted as another chest.

Recording depends on the message format and response data that Torn exposes. Unsupported or ambiguous confirmations can be missed. Duplicate guards suppress repeated notifications and some repeated responses; they may also suppress legitimate repeated identical messages. There is no automatic reconstruction of rewards collected before the helper was installed or while it was inactive.

### Using the Inventory panel

Open the **Inventory** button in the main panel. You can view:

- Gifts, chests and keys recorded.
- Number of named reward items.
- Christmas Bucks spent.
- Known market value and unpriced rewards.
- An aggregated item table with item image, name/ID, amount, price per item and total value.
- Total value of priced items, total item quantity, average priced item value and number of items without prices.

Click the **Item name**, **Amount**, **Price** or **Total** table heading to sort, and click again to reverse the order. Where possible, duplicate item names are combined by the actual Torn item ID. The average price is weighted by quantity of priced items.

Gift/chest/key counts use explicit category events, not the number of named items in those containers. Therefore named reward totals and container counts can differ.

### Automatic market values (no API key)

The helper uses the public Christmas Town Helper+ spreadsheet price catalog, requested through a fixed Google Apps Script endpoint. It does not require your Torn API key.

- Checks whether prices need refreshing while the game is active and the current account is verified.
- A successful public catalog download is cached for four hours.
- Failed attempts have a 15-minute retry delay; previously cached prices remain available.
- Current prices are used to estimate the value of previously collected items.
- Items without a usable price are displayed as **Unpriced**, rather than being given an invented value.

The catalog is a third-party snapshot; the upstream data collection and freshness are not independently verified. These are estimates, not live market offers, sale proceeds or guaranteed values. Other locally cached legacy catalogs and imported account price overrides may provide fallbacks.

### Account-separated local history

The helper reads the authenticated player ID and displayed name from Torn's own page bootstrap. It automatically loads only that account's local ledger. There is no account-picker and no password/API-key collection. If identity cannot be verified, the inventory is locked.

The ledger supports up to 10,000 records per account on the current browser. Browser storage can be cleared by the device, browser settings, private browsing or app-data resets. Export backups regularly if you want to preserve your history.

### Exporting and transferring inventory

**Desktop:**

1. Open Inventory.
2. Press **Export account backup (JSON)**.
3. Save the downloaded JSON file somewhere safe.

**PDA/mobile fallback:**

1. Open Inventory.
2. Expand **Copy or paste account backup (mobile fallback)**.
3. Press **Copy backup**; if clipboard access is blocked, manually copy the selected text.
4. Keep the JSON in a trusted local file or transfer it privately to your other device.

To import, log in to the **same Torn account** on the destination browser, open Inventory, select the JSON file using **Import same-account backup**, or paste its contents into the mobile backup text area and press **Import pasted backup**.

Confirm the proposed merge. Existing records are preserved; entries with IDs already present are not added again. Imports must have the matching Torn player ID and supported JSON format. The file/text size limit is 3 MB and the entry limit is 10,000. A backup contains locally recorded rewards, account ID/name and account price overrides; it does not contain login credentials or synchronise panel settings.

The script does not perform automatic cross-device sync. Do not use or share backups belonging to other players.

### Clearing inventory

1. Go to Inventory and press **Clear Inventory**.
2. Read the **Are you sure?** confirmation.
3. Select **Yes, clear inventory** or **No, keep inventory**.

Clearing permanently removes the currently verified account's local reward history on that browser, not any real items from Torn. Your saved prices, settings and sounds are retained. Export a backup first if needed.

## Combination chest hints

The chest helper automatically appears in the temporary hints panel when a supported combination chest is open. It is always enabled; no floating window or separate chest settings tab is required.

### How to use it

1. Open a combination chest in Torn.
2. Read **Next best numbers** in the inline panel (initial suggestion is normally `1 · 5 · 9`).
3. Set Torn's three digits manually.
4. Press Torn's **Unlock** button yourself.
5. The helper records your submitted digits as a new **Check** row and waits for confirmation.
6. Once the native feedback is recognised, it updates the row's digits/colours and calculates the next suggestion.
7. Repeat while you have attempts available.

### How the decoder works

It considers 504 possible combinations of three distinct digits from 1–9. No zero or repeated digit is proposed. After a confirmed result, it narrows the remaining codes, choosing a guess that aims to minimise the worst remaining set of candidates.

| Native feedback | Interpretation |
| --- | --- |
| Green | Correct digit in the correct position |
| Orange | Digit exists, but in another position |
| Red | Digit is absent from the combination |

The check history copies the native number elements' observed visual styling where possible. The **possible** count indicates remaining consistent codes; **Code** denotes a single remaining candidate. An uncertain result is marked **Waiting for result** or **Result unconfirmed**, rather than inventing feedback.

The decoder uses the current chest's known feedback, not a secret solution from the server. It cannot guarantee success within the available attempts. If feedback is misread or inconsistent, compare it with Torn's own numbers and use your judgment. History is for the current open chest, not a permanent archive of all chest puzzles.

## Minigame hints

Open **Settings → Mini-game hints**. Enable **Read visible game details automatically** and the relevant helper. Supported hints may appear inline between the game and map list while the game is detected. The chest helper takes priority if a chest is open.

The helper reads existing visible game details and supported responses to your ordinary game requests. It never clicks or submits answers on your behalf.

| Minigame | Assistance | Status |
| --- | --- | --- |
| Word Fixer | Unscramble letters using a built-in seasonal word list | Automatic detection and manual input |
| Hangman | Filter possible words based on known letters and incorrect guesses | Automatic detection and manual input |
| Typocalypse | Display a detected word queue | Advisory; type each word yourself |
| Santa Clawz | Display labelled controls and general manual timing guidance | Limited; no guaranteed timing solution |
| Garland Assemble | Board orientation guide and 5×5 rotation suggestions when supported data is available | Advisory solver |
| Gingerbread Men | Separate preference switch | Not fully implemented |
| Present Pick / Pick your present | Separate preference switch | Not fully implemented |
| Spin The Wheel | Separate preference switch | Not fully implemented |
| Coupon Exchange | Separate preference switch | Not fully implemented |
| Gift Shop | Separate preference switch | Not fully implemented |

### Word Fixer

Start Word Fixer normally. If the scrambled word is recognised, the helper fills its own hint field and shows possible answers. Otherwise, enter the scrambled letters into **Type scrambled word** in the settings. For example, `tfgi` can suggest `gift`. If multiple matches are shown, choose the one fitting your game. Type the answer in Torn yourself.

### Hangman

Start Hangman normally. The helper attempts to recognise the known letters and wrong guesses. You can also enter a pattern manually (for example, `g_ft`) and wrong letters (for example, `B C D`) in the corresponding settings fields.

Use an underscore or question mark for each unknown letter; spaces separate words in a multi-word phrase. The answer list is based on the built-in vocabulary rather than all possible English words.

### Typocalypse

Start the minigame and look for the **Visible word queue** hint. Type the displayed words yourself in Torn. It may not detect the queue when the game's visual structure changes, and it does not auto-type or reveal future unloaded words.

### Santa Clawz

The helper offers a manual timing reminder and lists available labelled controls when it detects the game. Watch the claw and select the desired prize using Torn's native control. It is not an automated claw controller or precise predictive timer.

### Garland Assemble

Start Garland Assemble and allow the helper to read the current board. When supported 5×5 board data is available, it provides instructions such as `Row 2, column 4: rotate 1 time`. Rows and columns are numbered from 1. Follow the instructions manually using Torn's controls.

If the data-based solution is unavailable, the visible board guide may show tile symbols and orientations. Use **Recalculate visible garland** to recompute from the last supported board data. Check that instructions fit the current board; puzzle markup and game changes can prevent correct detection.

The other per-game switches are reserved preferences and are not promises of completed solvers. Minigame hints are advisory, can be incomplete and may need verification.

## Map and controls

Open **Settings → Map & controls** to access the following options.

| Setting | Purpose |
| --- | --- |
| Expand map layout | Use a larger map layout; equivalent to the main Bigger Map button. |
| Clear native map compass, shading and direction letters | Attempts to hide native compass overlay, darkened edges and N/E/S/W labels, while retaining the custom item compass. |
| Copy map appearance diagnostics | Collects map appearance information for troubleshooting. |
| Hide helper fog overlays | Hides detected helper fog overlays; does not load hidden map objects. |
| Show touch D-pad | Enables the optional movable touchscreen direction panel. |
| Lock D-pad position | Prevents dragging without disabling movement buttons. |
| D-pad panel style | Chooses one of the ten controller shapes. |
| D-pad panel size | Changes controller size between 60% and 100%. |
| D-pad panel opacity | Changes controller transparency between 10% and 100%. |
| Reduce wreath decoration opacity | Makes supported wreath decorations less visually intrusive. |
| Reduce Snowball Shooter visual clutter | Reduces supported visual clutter without playing the game. |
| Show ornament bonuses if visible | Displays ornament bonus information when Torn exposes it. |
| Show item types | Enable or disable individual item/NPC categories. |
| Ring spacing | Adjust highlight spacing around items and NPCs. |
| Show compass and rings | Enable or disable the custom item compass and item highlights. |
| Alert on new target | Enable or disable target-change alerts. |
| Sound volume | Adjust the alert sound volume. |
| Reset colours | Restore all eleven highlight colours. |
| Compatibility diagnostics | Inspect version, runtime, startup status, detected page elements, network transport and reported issues. |

Map appearance changes are visual and depend on the game markup. They do not provide additional server map data, collision bypasses or movement range.

## Touch D-pad

### Enabling and using the D-pad

1. Open **Settings → Map & controls**.
2. Tick **Show touch D-pad**.
3. Hold a direction button to move using Torn's normal directional input.
4. Release the button to stop sending that held input.
5. Tap the centre X to hide the D-pad. Enable it again from settings when needed.

The eight directions are north, north-east, east, south-east, south, south-west, west and north-west. The diagonal buttons hold two directional keys together; actual diagonal behaviour depends on Torn's handling of those keys. The script releases input when the physical press ends, is cancelled, the controller is hidden, or the page becomes inactive. It has no unattended movement timer, route-following or automatic collection.

### Moving and locking the controller

Drag the thin frame around the D-pad (rather than a direction button) to reposition it. The position is saved as a fraction of the available screen area so it can be restored and clamped to the viewport.

Enable **Lock D-pad position** to stop accidental dragging. Direction buttons still work. Untick the setting to move the panel again.

### Ten controller designs

| Style | Design |
| --- | --- |
| Rounded square | Sculpted keys and rounded frame; default. |
| Classic circle | Curved directional buttons on a round controller. |
| Octagon | Eight-sided frame and angular buttons. |
| Bevelled hex | Six-sided frame and beveled keys. |
| Shield | Tapered frame with shaped bottom buttons. |
| Arcade square | Raised-button arcade look. |
| Wide controller | Wider horizontal layout. |
| Tall controller | Taller vertical layout. |
| Compact square | Less screen coverage, tighter spacing. |
| Large controller | Larger buttons and icons. |

Choose a layout using **D-pad panel style**. Each keeps the same directional controls and uses the same arrow icon as the compass.

### Size and transparency

| Setting | Minimum | Maximum | Default |
| --- | ---: | ---: | ---: |
| D-pad panel size | 60% | 100% | 100% |
| D-pad panel opacity | 10% | 100% | 100% |

Both sliders support 1% increments and update as you drag them. Size scales the entire controller, including the frame, arrow icons and buttons. Opacity changes the entire controller without changing its controls. For example, use 75% size and 50% opacity to occupy less of the map while keeping it visible.

The 10% opacity floor intentionally avoids a completely invisible, clickable controller. A faint panel still accepts input; disable **Show touch D-pad** if you want to remove it. Positions, style, size, lock and opacity persist across reloads. Old saved sizes below 60% are automatically clamped to 60%.

## Panel themes

Open **Settings → Colours → Panel appearance**. Choose the theme of your inline panels and the floating D-pad/compass independently, or set the floating theme to **Match inline theme**.

The default is **Torn dark**. Thirty built-in presets are included:

| | | |
| --- | --- | --- |
| Torn dark | Evergreen | Crimson |
| Arctic blue | Midnight violet | Warm amber |
| Obsidian | Graphite | Steel blue |
| Deep ocean | Deep teal | Mint night |
| Pine forest | Military olive | Black and gold |
| Copper forge | Espresso | Desert night |
| Rose quartz | Burgundy | Dark plum |
| Lavender dusk | Indigo | Royal blue |
| Cyber cyan | Neon lime | Sunset ember |
| Glacier | Christmas lights | High contrast |

Choose **Custom colours** to edit individual colour roles. Inline roles are panel backgrounds, card backgrounds, button backgrounds, input backgrounds, borders, text and icons, secondary text, and accent. Floating custom themes have the corresponding relevant roles without input and secondary-text pickers.

The selected theme applies to the script's panels, including inventory and inline game hints. The floating theme applies to the D-pad and item compass frame. Theme changes do not overwrite item/NPC ring colours or the compass's target colour.

Use **Reset panel themes** to return inline panels to Torn dark and floating panels to Match inline theme. This also resets custom palette values but does not reset item highlights, alert selections or inventory. The old Classic (original) theme is no longer offered; old selections migrate to Torn dark.

## Saving settings and backups

The helper uses browser-local storage for configuration and inventory. Stored preferences include item/NPC colours and filters, sound selections and volume, ring spacing, map options, minigame switches, custom panel palettes and D-pad style/position/size/opacity.

Settings are local to the browser or PDA WebView; inventory is additionally separated by detected Torn ID. The inventory backup transfers rewards and account price overrides only, not the theme/control configuration or public catalog cache. Nothing is automatically synced to a cloud account.

Updates are designed to migrate older defaults while retaining custom settings. Older Classic ding selections were treated as previous defaults in v1.5.8; users can still choose Classic ding manually.

## Privacy, requests and Torn rules

The implementation is intended as an assistive, manually operated userscript, not a gameplay bot:

- Item scanning uses locally available active-map DOM elements only.
- Movement requires physical user input; no automatic walking, routing, collection, chest opening, answer submission or minigame play.
- The script may passively observe supported native game fetch responses while the relevant page is active. It does not issue additional gameplay requests or modify the returned game data.
- The price catalog request is a fixed public URL hosted on Google Apps Script. No Torn identity, password, API key or reward history is included by the script in that request. Standard network metadata may still be visible to the provider.
- Desktop userscript HTTP permission and PDA HTTP transport are used for the catalog; the browser fallback omits credentials.
- Item thumbnail images use Torn-hosted item image paths.
- The current account ID/name is read locally to scope inventory; backups remain under the user's control.
- The script checks active-page/focus state and avoids target alerts and active gameplay processing while the relevant page is inactive. PDA uses recent trusted interaction as an active-session signal.

**This is not an official Torn product or a guarantee of staff approval.** Torn can change its scripting rules, game implementation or event mechanics. Review the current Torn rules and staff guidance before using the script; disable any feature if it is not permitted. No API key is needed for the existing feature set.

## Troubleshooting

| Problem | What to try |
| --- | --- |
| Main panel missing | Verify that the userscript is installed, enabled, on the correct version and allowed to run on Torn. Remove duplicate copies, then reload Christmas Town. The game page must be recognised by the launcher. |
| PDA shows nothing | Check the raw import URL and installed version; update/reimport the same script if necessary. Open Christmas Town and tap the active game page. If the launcher reports a startup failure, share that exact message with the author. |
| Compass white or absent | Ensure the item compass is enabled, at least one relevant category is enabled, and the map is active. White means no eligible target if the compass is visible. Move manually until Torn loads a target. |
| Compass does not find distant items | The script cannot detect items that Torn has not loaded into the local map. No additional scan radius can override server visibility. |
| Alerts silent | Enable Alert on new target, raise Sound volume, interact with the page to unlock audio, and try the sound preview. Check media volume and app/browser audio restrictions. |
| NPC rings missing | Check Santa, Grinch and Other NPCs filters individually. NPC detection depends on native labels and marker appearance. |
| Native map overlay still visible | Enable Clear native map compass, shading and direction letters. Use **Copy map appearance diagnostics** to report unexpected overlays. |
| Inventory locked | Reload the logged-in Torn Christmas Town page. The helper must detect the local player ID from Torn's own bootstrap; it cannot accept a manually selected inventory. |
| Inventory missing rewards | Check that the game was active and identity detected when the reward was received. Unsupported messages and responses can be missed; merely seeing an item is not a reward. |
| Prices show Unpriced or update unavailable | Wait for automatic refresh while active. A failed request is retried after the backoff; existing cache may still be used. The third-party service can be unavailable or incomplete. |
| Backup rejected | Use valid JSON exported by the helper for the exact same Torn ID, within the file/entry limits. Do not edit the player ID to force import. |
| No chest or minigame hints | Open the supported game normally. For minigames, enable automatic reading and the specific helper. Check native feedback and manual input where supported. |
| D-pad cannot be dragged | Untick Lock D-pad position and drag the outer frame rather than a direction button. |
| D-pad is too small/faint | Increase the size or opacity in Map & controls. If needed, hide and re-enable it via Show touch D-pad. |
| Settings not saved | Check local storage availability and whether the browser or PDA clears website data. Private browsing and app storage resets can remove preferences and rewards. |

### Reporting an issue

Include:

- Installed version (1.6.0).
- PC browser and script manager, or PDA version and Android device.
- What you expected and what actually happened.
- Steps to reproduce, screenshots where appropriate and the helper's compatibility diagnostics.
- For rendering bugs, the map appearance diagnostics.

Avoid sharing sensitive information, account backups, tokens, or login details. Review diagnostics before posting publicly.

## Release notes and validation

### v1.6.0

- Rebranded as Christmas Town NorthStar with the inline header **Your NorthStar**.
- Original NorthStar compass emblem embedded locally in the script; no logo network requests.
- Existing settings and account-separated reward history preserved.
- The old repository/update URL is retained for compatibility; publish the new script to that existing URL if you want existing installations to update. The new package filename is Christmas_Town_NorthStar.user.js.

### v1.5.9

- D-pad opacity slider (10–100%) directly below size.
- D-pad minimum size increased to 60%; existing smaller preferences migrated.
- Size and opacity stored locally; all ten layouts retain movement, position locking and dragging.

### Recent features retained

- v1.5.8: screenshot-matched alert defaults, reset sounds and D-pad size controls.
- v1.5.7: 30 themes, Torn dark default, redesigned D-pad styles and eleven default highlight colours.
- Earlier versions: inline settings and temporary hints, PDA loading improvements, account-separated inventory, automatic price catalog, chest decoder, map options and minigame assistance.

### Validation status

For v1.6.0, the JavaScript syntax, PDA source compatibility checks, eleven simulated desktop/PDA startup and feature scenarios, catalog and chest regression tests, and release ZIP integrity checks passed. Simulated cases do not replace real gameplay testing. Live visual rendering and audio playback on actual PDA devices, and the current live event's reward and puzzle markup, still require user testing.

## Credits

- **Evil_Panda_420** — Christmas Town NorthStar.
- **Christmas Town Helper+** — Hardy and zstorm; credited reference for the adapted Garland Assemble solver (the source comments identify Helper+ 3.1.5 and its MIT licence) and public price catalog used by the inventory.
- **Torn** — original game, Christmas Town event and native game interface.

This is an independent tool and is not affiliated with or endorsed by Torn. Third-party code and assets retain their respective rights and terms; this README does not declare a new software licence for the complete project.
