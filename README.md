# Christmas Town NorthStar

**Version:** 1.7.67  
**Author:** Evil_Panda_420  
**Game:** [Torn](https://www.torn.com/) — Christmas Town  
**Platforms:** Desktop userscript managers and Torn PDA

<p align="center">
  <a href="https://www.tampermonkey.net/script_installation.php#url=https://github.com/campbell996/Christmas_Town_NorthStar/raw/refs/heads/main/Christmas_Town_NorthStar.user.js">
    <img src="https://img.shields.io/badge/Download%20Here-Install%20%2F%20Update%20CTIC-00ff66?style=for-the-badge&labelColor=06111f&color=00ff66" alt="Download / Update CTIC">
  </a>
</p>
<p align="center"><strong>for pda paste this in your script configure url. https://github.com/campbell996/Christmas_Town_NorthStar/raw/refs/heads/main/Christmas_Town_NorthStar.user.js</strong></p>

Christmas Town NorthStar is a configurable seasonal helper for Torn's Christmas Town event. It highlights gifts, chests, keys and NPCs, points a colour-coded compass towards the nearest detected item, plays individual item alerts, tracks confirmed rewards, estimates their market value, and provides optional puzzle hints and a movable touchscreen D-pad.

The helper is designed for manual gameplay: **you move, collect, open chests, play minigames and submit answers yourself.** The script does not extend Torn's server-provided item visibility or automatically play the event.

<img src="NorthStar_Logo.png" alt="NorthStar compass emblem" width="200">

## Contents

- [Quick start](#quick-start)
- [Main panel](#main-panel)
- [Item compass and highlight rings](#item-compass-and-highlight-rings)
- [Alert sounds](#alert-sounds)
- [Inventory and rewards](#inventory-and-rewards)
- [Combination chest hints](#combination-chest-hints)
- [Minigame hints](#minigame-hints)
- [Map and controls](#map-and-controls)
- [Touch D-pad](#touch-d-pad)
- [Touch D-pad](#touch-d-pad)
- [Panel themes](#panel-themes)
- [Saving settings](#saving-settings)
- [Privacy, requests and Torn rules](#privacy-requests-and-torn-rules)
- [Troubleshooting](#troubleshooting)
- [Release notes and validation](#release-notes-and-validation)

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
| **Inventory** | Opens or closes your local reward ledger, price cards and automatic log sync. |
| **Bigger Map / Normal Map** | Toggles the expanded map display. |
| **Settings** | Opens the configuration area. |

Settings has two equal-width dropdowns: **Map & controls** and **Colours**. Only one settings section is open at a time. The dropdowns start closed; select one to view its options. Opening another closes the previous section.

The temporary hints panel is separate from the main panel. It is positioned directly below the main Your NorthStar panel, above the map and appears only when a supported chest or minigame is detected. It is not a movable floating chest window.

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

The default colours are based on the author's supplied screenshot. NPC rings use the same border, glow, spacing and measured map item-tile footprint, centered on the native NPC marker or its rendered sprite. If no item tiles are loaded, they use a 30px tile fallback. NPC rings are not compass destinations and do not have the eight item-specific alert selectors.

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

The inventory is an **earned-rewards history**, not a mirror of your current Torn item inventory. The tracked amount does not automatically change when you subsequently use, sell or give away the actual item in Torn. All earned quantities are shown; there are no individual removal or undo controls.

### Automatic recording

While Christmas Town is active and your account can be detected, the script looks for explicit reward confirmations from supported visible game messages and responses to requests made by Torn itself. It can record:

- Mystery gift pickups and confirmed gift contents.
- Bronze, silver, gold and combination chest events and confirmed chest rewards.
- Bronze, silver and gold keys.
- Other rewards, including supported Santa gifts, Spin The Wheel, Present Pick and other minigame prizes.
- Recognised coupon exchanges, including multi-item awards.
- Recognised Christmas Bucks purchases and recorded Bucks spent.

Simply seeing an item or watching it disappear is not counted as a pickup. A chest or gift event and its named contents are separate records; named chest contents are not counted as another chest.

Recording depends on the message format and response data that Torn exposes. Unsupported or ambiguous confirmations can be missed. The recorder reconciles mirrored response arrays and notification evidence by item ID and quantity. Unique request/server IDs prevent repeated responses from adding duplicate records, while distinct confirmed requests can add the same item again. A short confirmation queue and 30-second evidence window deduplicate visible announcements. Ambiguous or unsupported formats may be missed, especially repeated identical text-only rewards. Historical recovery is optional through Automatic log sync.

### Using the Inventory panel

Open the **Inventory** button in the main panel. You can view:

- Chests and keys summary counts; gift contents remain included in reward item totals.
- Number of named reward items.
- Live item spawn and walking speed bonus cards above Reward items, Chests and Keys.
- Known market value, Average priced item value, Christmas Bucks spent, current held Christmas Bucks and current held Exchange Coupons. Current balances are read from visible owned items under the native map, not calculated from rewards. If not explicitly displayed, the card shows Not shown.
- Select an event year to view that calendar year’s locally recorded rewards. Live balances and bonuses always refer to the active game.
- An aggregated grid of three item cards per row on desktop and PDA, with 76 × 76 images, item names and Torn item IDs, quantity, unit price and total value.
- No duplicate summary cards below the item grid. The main Reward items count and valuation summary remain.

Choose **Total value**, **Quantity**, **Market value** or **Name** in the Sort dropdown. Where possible, duplicate item names are combined by the actual Torn item ID. The average price is weighted by quantity of priced items.

Gift/chest/key counts use explicit category events, not the number of named items in those containers. Therefore named reward totals and container counts can differ.

### Owned ornaments

Open Inventory and expand **Ornaments**. Each owned ornament has its own card, with the native image, name (or ID if the name is not available), and its reported item-spawn or walking-speed bonus. The summary shows the owned count and known bonus totals. The helper reads the native Christmas Town inventory response and visible owned-items container only; it never opens the shop, requests hidden inventory data, or counts ornaments as market-valued rewards. No API key is required. The last known snapshot is saved separately for each account and updated when Torn supplies the inventory. An empty native inventory clears the snapshot. Incomplete DOM-only results are labelled as known bonuses; missing values are not guessed.

### Refreshing inventory

Whenever Inventory is opened, NorthStar reloads the current account's records, ornament snapshot, cached prices and totals, reads visible ornaments, and immediately checks whether API log/price refreshes are due. Existing API request intervals, active-page requirements and backoff remain in force. Reopening does not force additional API traffic.

Individual item removal and undo were removed in v1.7.14. Previously reduced quantities are displayed at their original earned amounts; actual Torn items are unaffected. The destructive Clear Inventory control was removed in v1.7.37.


### Optional API | Recommended

All ordinary manual helpers and live reward capture work without a key. Fresh prices, log reconciliation and the daily checklist require an optional saved key. The **Optional API | Recommended** dropdown is always in Inventory, starts open and remembers its last open/closed state across sessions.

1. Use **Create custom API key** to open Torn's official key creation page, requesting user log access restricted to Christmas town (category 210) and public item data. Review the permissions and copy the key manually. Newly saved keys must have both user → log and torn → items. The button explicitly requests both permissions; no full-access key is required. Existing log-only keys can still reconcile rewards, but official prices require a replacement key with item access.
2. Paste your own key and click **Save Key**. Once verified for the logged-in player, it is saved locally and automatic reconciliation starts when the Christmas Town page is active. No scan, preview, apply or cancel click is required.
3. After saving a key, log reconciliation runs only when Inventory is opened or Christmas Town is loaded/refreshed. There is no scheduled log scan or fixed interval. Confirmed pickups still update local inventory and market values immediately. Existing in-flight checks are combined; actual API rate-limit cooldowns are retained. The scan requests category 210 (Christmas Town), explicitly recognising chest open (legacy), coupon exchange, coupon receive, find item, find key, hat, items, money, ornament, pot deposit item, purchase item, purchase ornament, and reward (legacy). Only confirmed incoming market items contribute to item totals. Currency, coupons received, keys, hats, ornaments and pot deposits are recognised without being credited as market items. Requests are limited to 60 log pages with a two-second delay between pages. Rate-limit errors trigger at least 30 minutes of backoff. Choose an event year from 2004 through the current TCT year; selecting a year also starts an on-demand scan with a saved key. Each year retains the configured December 19 at 09:00 through December 31 at 17:00 inclusive window (capped at the current time). Access depends on Torn’s historical log availability. A historical scan returning no logs does not erase saved history.
4. Complete verified logs replace unconfirmed named item entries in the scanned interval and deduplicate by log ID. Earlier and later entries are retained. Obsolete local quantity reductions are ignored; confirmed earned quantities are shown in full. Incomplete or ambiguous results leave the inventory unchanged.
5. **Forget Key** disables log sync and removes the saved key locally. Live tracking continues. A rejected saved key stops automatic sync.

Supported reward types include gift finds, chests, coupon and Bucks exchanges, Santa, Spin the Wheel and Present Pick. Unsupported log formats may prevent a reconciliation. Historical container counts may be incomplete. The key is saved unencrypted in Torn-origin browser storage and sent in the Authorization header only to api.torn.com. There is no cloud sync or transfer. Do not save a key on a shared device.

### Automatic market values (key optional)

The two market price modes are mutually exclusive:

- **Saved API key:** Official Torn item data only. The script requests the actual collected item IDs in batches of up to 25 from the official Torn v2 endpoint torn/{ids}/items, reads value.market_price and caches it for 15 minutes. If necessary it uses the full official v2 catalog to resolve names or missing IDs, followed by the official legacy Torn items endpoint and its market_value field. Prices are independent of the activity-log scan, and opening Inventory on an actively viewed Christmas Town page permits the official price update. PDA without reliable focus requires a trusted touch. Rate-limit errors stop the fallback and respect the cooldown. The full catalog also resolves name-only inventory entries. Saving an accepted key starts the price refresh immediately when active; prices can refresh independently of the log scan. Older partial-price caches are automatically refreshed once after upgrading. No free-catalog requests or cached free-catalog prices are used. If official lookups fail, only previously cached official values are retained; otherwise items are unpriced.
- **No saved API key:** No network price lookup. Previously cached official Torn market values may be shown; missing values are marked Unpriced. Unverified third-party price catalogs and legacy manual prices are no longer used.

Each item card shows its unit market value and combined value. Click or tap a known item ID beside its name to open that item in a new Torn Item Market tab. Unknown IDs are not guessed. Torn PDA uses its native new-tab handling; its tabs feature must be enabled if required. The price status shows the number of priced catalog entries and the successful official API source when available; the summary is recalculated when prices change. Official values are Torn's reported market values, not guaranteed sale proceeds. Unavailable prices are marked **Unpriced**.

### Account-separated local history

The helper reads the authenticated player ID and displayed name from Torn's own page bootstrap. It automatically loads only that account's local ledger. There is no account-picker and no password/API-key collection. If identity cannot be verified, the inventory is locked.

The ledger supports up to 10,000 records per account on the current browser. Where available, IndexedDB stores rewards independently of the small localStorage preferences area. Browser storage can be cleared by the device, browser settings, private browsing or app-data resets. There is no inventory import or restore tool; HTML export is a read-only report. Current-event logs can be reconstructed with an accepted key on each device.

### Export Inventory HTML

Open Inventory and click **Export Inventory HTML** at the bottom. This downloads a read-only HTML snapshot of the selected event year's displayed totals, bonus cards, live currency balances, market values, item cards and ornaments, with the current panel theme and layout. Both reward and ornament dropdowns open in the report so all cards are included; the original dropdown preferences are unchanged.

The complete **Optional API | Recommended** section (including account identity, key field, sync status and log diagnostics) is excluded. Live operational controls and transient notices are also excluded; the year and sort selection are displayed without live editing. No API call, upload or inventory change is made. Item and ornament images are embedded only when previously decoded native artwork is available. Otherwise a placeholder is shown. The report makes no remote image requests. Item Market links remain clickable.

On PC the browser downloads the HTML file. Torn PDA uses its native download/share handling where enabled. The export is not an inventory backup for re-import and does not affect saved rewards.

## Combination chest hints

The chest helper automatically appears in the temporary hints panel when a supported combination chest is open. It is always enabled; no floating window or separate chest settings tab is required.

### How to use it

1. Open a combination chest in Torn.
2. Read **Try** in the inline panel. The opening sequence is always `1 · 2 · 3`, then `4 · 5 · 6`, then `7 · 8 · 9`, unless the chest has already opened.
3. Set Torn's three digits manually.
4. Press Torn's **Unlock** button yourself.
5. The helper records your submitted digits as a new **Check** row and waits for confirmation.
6. Once the native feedback is recognised, it updates the row's digits/colours and calculates the next suggestion.
7. Repeat while you have attempts available.

### How the decoder works

It considers 504 possible combinations of three distinct digits from 1–9. No zero or repeated digit is proposed. After each confirmed result, it narrows the remaining codes. After the three opening checks it recommends a code consistent with every confirmed colour. If multiple possible codes remain, it recommends an untried candidate that best separates the remaining possibilities; it does not claim the answer is guaranteed.

| Native feedback | Interpretation |
| --- | --- |
| Green | Correct digit in the correct position |
| Orange | Digit exists, but in another position |
| Red | Digit is absent from the combination |

The check history copies the native number elements' observed visual styling where possible. The **possible** count indicates remaining consistent codes; **Code** denotes a single remaining candidate. An uncertain result is marked **Waiting for result** or **Result unconfirmed**, rather than inventing feedback.

The decoder uses the current chest's known feedback, not a secret solution from the server. It cannot guarantee success within the available attempts. If feedback is misread or inconsistent, compare it with Torn's own numbers and use your judgment. History is for the current open chest, not a permanent archive of all chest puzzles.

## Minigame hints

Open **Settings → Map & controls → Mini-game helpers**. All five helpers are enabled by default and each can be switched on or off independently. Existing individual preferences are retained. Supported hints may appear inline directly below Your NorthStar, above the map while the game is detected. The chest helper takes priority if a chest is open.

The helper reads existing visible game details and supported responses to your ordinary game requests. It does not automatically play games. Typocalypse is the sole manual word-entry shortcut: each trusted click enters one currently visible word into the native input field, and Torn handles its ordinary input event.

| Minigame | Assistance | Status |
| --- | --- | --- |
| Word Fixer | Unscramble letters using a built-in seasonal word list | Automatic detection |
| Hangman | Filter possible words based on known letters and incorrect guesses | Automatic detection |
| Typocalypse | Individual tappable cards for visible words | One word entered per deliberate click or tap |
| Santa Claws | Green outlines around visible cat and dog targets | Advisory image recognition |
| Garland Assemble | Board orientation guide and 5×5 rotation suggestions when supported data is available | Advisory solver |

### Word Fixer

Start Word Fixer normally. If the scrambled word is recognised, the helper shows possible answers automatically. For example, `tfgi` can suggest `gift`. Each possible answer appears on its own high-contrast card in the temporary hints panel. If multiple matches are shown, choose the one fitting your game. Type the answer in Torn yourself.

### Hangman

Start Hangman normally. The helper attempts to recognise the known letters and wrong guesses.

Each matching word or phrase has its own high-contrast card. The answer list is based on the built-in vocabulary rather than all possible English words.

### Typocalypse

Start Typocalypse and look for individual word buttons in the temporary hints panel. Buttons are created only from text whose rendered glyph rectangles fit inside the visible screen, game board and clipping containers. Click or tap a button to insert that one word into Torn’s own visible textbox. The helper rechecks the word at click time and emits only an ordinary input event; it never generates a submit action, keyboard shortcut or queue. Torn controls any native input response. No buttons are shown for words hidden or clipped off-screen. Buttons are hidden on focus loss; the clipboard is not modified.

### Santa Claws

Start the game and manually click the blue-outlined cats and dogs; clicked images turn green. The helper reads visible image labels and a supported legacy PNG fingerprint set; unfamiliar artwork may not be correctly recognised. The outline-only guide replaces the inline hints panel and updates as images change. No clicks are performed automatically.

### Garland Assemble

Start Garland Assemble and follow the green row and target square on Torn’s game board. The helper now derives tile shapes, actual rendered rotations and endpoints only from the visible board. If Torn changes its artwork or markup or a tile/endpoint cannot be reliably identified, guidance pauses rather than reading concealed response data or guessing. Manually rotate each highlighted square; no automatic rotations or submissions.

Minigame hints are advisory, can be incomplete and may need verification.

Under **Settings → Map & controls → Mini-game helpers**, the two optional appearance settings are also available:

- **Reduce wreath decoration opacity:** Makes supported wreath decoration images less visually intrusive.
- **Reduce Snowball Shooter visual opacity:** Makes supported Snowball Shooter character images less opaque without playing the game.


## Map and controls

Open **Settings → Map & controls** to access the following options.

| Setting | Purpose |
| --- | --- |
| Expand map layout | Use a larger map layout; equivalent to the main Bigger Map button. |
| Clear native map compass, shading and direction letters | Attempts to hide native compass overlay, darkened edges and N/E/S/W labels, while retaining the custom item compass. |
| Show touch D-pad | Enables the optional movable touchscreen direction panel. |
| Lock D-pad position | Prevents dragging without disabling movement buttons. |
| D-pad panel style | Chooses one of the ten controller shapes. |
| D-pad panel size | Changes controller size between 60% and 100%. |
| D-pad panel opacity | Changes controller transparency between 10% and 100%. |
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

1. Open **Settings → Map & controls → D-Pad Settings**.
2. Tick **Show touch D-pad**.
3. Hold a cardinal direction button for Torn’s native keyboard input. Tap a diagonal button once to request diagonal movement on the visible native map.
4. Release a held cardinal direction to stop that input. Tap again for another diagonal action.
5. Untick **Show touch D-pad** in Map & controls to hide it. All ten designs now have an empty centre.

All ten layouts provide north, north-east, east, south-east, south, south-west, west and north-west. Cardinal buttons hold a single native directional key while pressed. Diagonal buttons send one native map click toward the adjacent tile per physical tap, with no repeat, two-key shortcut or automatic fallback. If the map target is obscured, off-screen or cannot be located, no action is sent. Move the D-pad away from the map if it obstructs the target. Input releases upon physical release, cancellation, blur, page hide or idle suspension. There is no unattended movement timer, route-following or automatic collection.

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

## Saving settings

The helper uses browser-local storage for configuration and inventory. Stored preferences include item/NPC colours and filters, sound selections and volume, ring spacing, map options, minigame switches, custom panel palettes and D-pad style/position/size/opacity.

Settings are local to the browser or PDA WebView; inventory is additionally separated by detected Torn ID. The log dropdown preference is also remembered locally. Nothing is automatically synced to a cloud account.

Updates are designed to migrate older defaults while retaining custom settings. Older Classic ding selections were treated as previous defaults in v1.5.8; users can still choose Classic ding manually.

## Privacy, requests and Torn rules

The implementation is intended for manual gameplay, with conservative safeguards aligned with Torn's published scripting rules and the 4 February 2026 clarification:

- Game DOM scans, item alerts, native response observation, and puzzle guidance require an actively viewed Christmas Town page. Desktop requires foreground focus; PDA may use a recent trusted interaction when WebView focus is unavailable. Blur, hidden pages and 60 seconds without interaction suspend new sampling. Existing visual state is retained; moving Typocalypse buttons are hidden until active again. Resume by interacting with the page.
- No hidden or unloaded map requests. Only decorative compass artwork identifiable by name is removed; unknown overlays and any fog/mask/visibility effects are retained. No CAPTCHA handling, additional game-state requests or response modification.
- Minigame answers are derived from visible board clues. Typocalypse enters one fully visible word per trusted click, never automatically submits; Garland pauses if visible orientation or endpoints are ambiguous. Combination chest attempts and all tile/image clicks remain manual.
- The D-pad forwards one native input for each physical press: one held cardinal key or a single visible-map diagonal click, with release on blur/cancellation and no automated repeats or additional gameplay requests.
- Only optional official Torn API GET requests are initiated by the script. No third-party spreadsheet traffic, remote export images, hidden item fetching or new native asset requests. Inventory images reuse already decoded native artwork if available; otherwise placeholders appear.
- A local rolling budget limits NorthStar requests to 30 per minute per browser storage context, counting fallback attempts. Torn API rate-limit responses cause a shared local 30-minute cooldown. Torn's 100 requests/minute limit applies across all keys and devices; other scripts/devices are not controlled by this budget.
- Your optional key is saved locally, unencrypted, and sent only to api.torn.com. Inventory stays on the device; HTML exports exclude credentials and account identification.

Official references: [Torn scripting rules](https://www.torn.com/forums.php?a=0&b=0&f=67&p=threads&t=16037108), [staff clarification](https://www.torn.com/forums.php?a=0&b=0&f=1&p=threads&t=16534470), and [Torn API terms](https://www.torn.com/api.html).

**This is not official Torn approval.** The direct-input shortcuts and live game behavior still warrant staff confirmation. If uncertain, disable the D-pad/Typocalypse shortcut or use native controls. The same userscript supports PC and PDA; live device testing is still required.


## Troubleshooting

| Problem | What to try |
| --- | --- |
| Main panel missing | Verify that the userscript is installed, enabled, on the correct version and allowed to run on Torn. Remove duplicate copies, then reload Christmas Town. The game page must be recognised by the launcher. |
| PDA shows nothing | Check the raw import URL and installed version; update/reimport the same script if necessary. Open Christmas Town and tap the active game page. If the launcher reports a startup failure, share that exact message with the author. |
| Compass white or absent | Ensure the item compass is enabled, at least one relevant category is enabled, and the map is active. White means no eligible target if the compass is visible. Move manually until Torn loads a target. |
| Compass does not find distant items | The script cannot detect items that Torn has not loaded into the local map. No additional scan radius can override server visibility. |
| Alerts silent | Enable Alert on new target, raise Sound volume, interact with the page to unlock audio, and try the sound preview. Check media volume and app/browser audio restrictions. |
| NPC rings missing | Check Santa, Grinch and Other NPCs filters individually. NPC detection depends on native labels and marker appearance. |
| Native map overlay still visible | Enable Clear native map compass, shading and direction letters. Share a screenshot and compatibility diagnostics if unexpected overlays remain. |
| Inventory locked | Reload the logged-in Torn Christmas Town page. The helper must detect the local player ID from Torn's own bootstrap; it cannot accept a manually selected inventory. |
| Inventory missing rewards | Check that the game was active and identity detected when the reward was received. Unsupported messages and responses can be missed; merely seeing an item is not a reward. |
| Prices show Unpriced or update unavailable | Wait for automatic refresh while active. A failed request is retried after the backoff; existing cache may still be used. An optional key is needed for fresh values or incomplete. |
| No chest or minigame hints | Open the supported game normally. For minigames, enable automatic reading and the specific helper. Check native feedback and manual input where supported. |
| D-pad cannot be dragged | Untick Lock D-pad position and drag the outer frame rather than a direction button. |
| D-pad is too small/faint | Increase the size or opacity in Map & controls. If needed, hide and re-enable it via Show touch D-pad. |
| Settings not saved | Check local storage availability and whether the browser or PDA clears website data. Private browsing and app storage resets can remove preferences and rewards. |

### Reporting an issue

Include:

- Installed version (1.7.50).
- PC browser and script manager, or PDA version and Android device.
- What you expected and what actually happened.
- Steps to reproduce, screenshots where appropriate and the helper's compatibility diagnostics.

Avoid sharing sensitive information, API keys, tokens, or login details. Review diagnostics before posting publicly.

## Release notes and validation

### v1.7.50 — Manual eight-direction D-pad

- Restored all four diagonal buttons using a single native visible-map click per trusted physical press. No paired arrow keys, automatic repeats or retries. Existing cardinal controls and layouts are unchanged.
- Native diagonal movement is documented in the [Torn Christmas Town wiki](https://wiki.torn.com/wiki/Christmas_Town). The map-click bridge is not staff-certified or live-device verified; if the native map does not accept a tap, no alternative action is generated.

### v1.7.49 — Typocalypse tooltip fix

- Removed word-button tooltip attributes to prevent the persistent “Enter this word once” popup after tapping or clicking a word. The visible button label and panel instructions remain. All v1.7.48 visible-word and trusted-input safeguards are unchanged.

### v1.7.48 — Scripting safeguards

- Foreground/recent interaction gate, idle timeout, blur invalidation, frozen map and puzzle updates.
- Typocalypse buttons require visible glyph bounds and a currently visible word; one trusted click enters one word without scripted submit.
- Garland derives its board only from identifiable visible artwork and stops on ambiguity. Decorative map changes no longer guess at unidentified fog or overlays.
- Manual native D-pad input safeguards; retained themes, drag/lock/size/opacity.
- Removed unverified external price requests, retained keyless tracking and cached official values, added local API request budget and rate-limit cooldown.
- Inventory and export artwork use decoded native pixels or placeholders, not new external image requests.
- All existing event-year, inventory, reward, API-key and daily checklist data formats preserved.
- Prior release entries below describe their historical behavior, not current defaults.

### v1.7.47

- Today's checklist consumes confirmed category-210 API log rows directly before inventory decoding, with expanded native game/NPC labels, nested and alternate activity fields, escaped/markup-wrapped labels and explicit reward claim messages. Item names alone cannot mark a task complete.
- Includes the three reported real Torn reward messages as regression fixtures. No assumption that the API necessarily exposes the same human-readable text; actual structured field values still require a live scan.
- When the Inventory is displaying an older event year, a separate current-day TCT log query runs within the same authenticated scan lease and API pacing. Current-year scans reuse the existing request; no new scheduled polling. Previous days do not mark today's tasks.
- Inventory → Optional API | Recommended → **Daily checklist log diagnostics** shows the checked date, recognized tasks and bounded structured activity labels. Copy this diagnostic if an activity is still missed. It excludes free-form user message text and credentials. Review before sharing.
- The saved-key-only visibility and default enabled preference remain. Existing inventory, prices and helper features remain unchanged.

### v1.7.46

- **Map & controls → Show daily checklist (saved API key required)** is still enabled by default. The temporary checklist is only displayed when the active Torn account has its own saved API key and there are incomplete tasks. Saving a key immediately refreshes checklist visibility; forgetting the key hides it immediately. Other tabs are refreshed during the existing local visual scan.
- Disabling the setting or removing the API key leaves daily progress intact. No additional API polling is introduced, and other keyless NorthStar features are unchanged.

### v1.7.45

- **Map & controls → Show daily checklist** defaults to enabled and persists across reloads. Disabling hides the checklist without clearing completed tasks or disrupting other hints. Re-enabling displays the remaining tasks and requests the normal on-demand log sync if an accepted API key is saved.
- Pick a Present, Spin the Wheel and Santa gifts are reconciled directly from the authenticated current-day Christmas Town activity logs. Recognises activity-field variants, explicit reward titles, equivalent claim text and currency-only rewards. Excludes failed attempts, purchases, unrelated categories and Santa Claws. Recognised rewards are applied on each successfully validated log page even if the later inventory rebuild fails.
- Uses the existing saved-key log scan on page load and Inventory opening (select the current event year). No periodic API requests; historical logs cannot complete today's tasks. Keyless live detection remains available.

### v1.7.44

- Added a temporary **Daily checklist** below Your NorthStar: finish five distinct eligible mini-games, Pick a Present, Spin the Wheel and visit Santa for the daily gifts.
- Confirmed rewards remove their tasks automatically. Repeating a mini-game does not increase progress. When all four requirements are met, the checklist hides without affecting chest or mini-game hints. The next UTC/TCT calendar day restores the checklist during the existing local visual scan.
- Progress persists locally per Torn account, including after reloads. With an optional saved API key, existing current-day log reconciliation recovers completed tasks; selecting a historical event year never changes today's checklist. No new API requests or scheduled log scans are introduced.
- Keyless tracking uses explicit reward confirmations and passive successful native game responses while NorthStar is running. Completions from before installation or on another device may require the optional log sync; ambiguous evidence is not counted. Unknown coupon minigame IDs are kept distinct without guessing their names.
- Retains the NPC ring alignment fix from v1.7.43. Automated checklist fixtures cover rollover, completion, repeats, historical filtering, persistence and account separation. Actual live reward formats and rendering still require PC/PDA play testing.

### v1.7.43

- Replaced NPC pseudo-element highlights with dedicated, non-interactive rings around Santa, Grinch and other NPCs. Rings share item ring border, glow and spacing, sizing from current map item tile dimensions (30px fallback when no items are loaded).
- Full-size native NPC tiles center the ring in their own footprint; compact markers center on the rendered sprite instead of the marker's corner. Rings follow the native marker without modifying game positions or sending actions.
- Preserves individual filters and colours, and the master Show compass and rings toggle also hides NPC highlights. Existing rings are removed when a marker ceases to represent an NPC.
- Fixture tests cover full-size, compact and offset sprite markers, tile sizing, spacing changes, colour updates, filter/master toggles and stale markers. Live Torn rendering still needs verification.

### v1.7.42

- Grouped Show touch D-pad, Lock D-pad position, style, size and opacity under a dedicated **D-Pad Settings** heading in Map & controls, including current slider values and the existing manual-use note. Ornament bonuses remain with display controls. Existing preferences, layout styles and behaviour are unchanged.

### v1.7.41

- Removed Copy map appearance diagnostics and Hide helper fog overlays from Map & controls. Retired the old fog-hiding preference and CSS so an enabled legacy setting cannot continue hiding overlays. General compatibility diagnostics and native compass shading controls remain.
- Moved Reduce wreath decoration opacity and Reduce Snowball Shooter visual opacity to the Mini-game helpers section. Renamed the Snowball Shooter option; both retain their existing saved values and appearance effects.

### v1.7.40

- Built from the selected v1.7.38 baseline; does not include the discarded v1.7.39 coupon reminder.
- Centered all summary card labels, totals and chest/key details. Four rows: two bonus cards; three reward/chest/key cards; two equal-width market value cards; three currency/coupon cards. Bonus and market rows share the same grid spacing and column widths. Responsive sizing preserves the four-row order, including on PDA, with text wrapping on narrow screens.
- HTML inventory export uses the same card layout and theme. No changes to tracking, prices or API sync.

### v1.7.38

- Corrected Christmas Bucks spent: Torn's **Christmas town purchase ornament** logs were previously skipped. Successful gift-shop ornament purchases now count their confirmed Bucks cost without adding a market-valued item.
- Recognises explicit cost aliases on purchase logs and successful live purchase responses, plus explicit completed purchase messages. Live spending is deduplicated separately from item grants; earned Bucks and current balances are not spending.
- Reopening Inventory or reloading Christmas Town with a saved API key reconciles the selected event year, including previous ornament purchases. A missing or conflicting ornament log cost stops reconciliation instead of guessing. Historical data outside the selected scan window is retained.
- Log breakdown and item diagnostics include confirmed Bucks spent (including transactions with zero market item units).
- Simulated PC/PDA scans verify an 85-Buck ornament purchase without affecting item totals, repeated scans, and separate year totals. No additional requests or key permissions.

### v1.7.37

- Replaced the destructive Clear Inventory button and confirmation with **Export Inventory HTML**.
- Downloads a local, themed inventory snapshot of the selected year, including all item and ornament cards even when their dropdowns are closed. Excludes the complete Optional API section and transient controls/notices. No additional API calls or inventory writes.
- Uses the browser Blob download path shared by PC and Torn PDA; images retain safe Torn HTTPS URLs.

### v1.7.36

- Renamed the inventory market summary cards to **Market Value** and **Average Item Value**. Values and the priced-item-only average calculation are unchanged.
- Added gold, silver and bronze key counts beneath the Keys total using the same card layout as Chests.
- Explicit live key finds and official Christmas Town key-find logs count separately from market-valued items. An identifiable named colour is used; ambiguous or numeric colour fields are shown as Unknown instead of guessing an undocumented mapping. A complete scan with key-find logs reconciles that event window without duplicating local key markers or changing other years. Scans without key-find records leave the existing key markers alone.
- Tests cover known and unknown key colours, key log duplication, year separation and card totals.

### v1.7.35

- Renamed the inventory API dropdown to **Optional API | Recommended**, without a version suffix. Existing status, account details, settings and behavior are unchanged.

### v1.7.34

- Moved the Optional API sync & official item values dropdown to the top of Inventory, with the detected account identity inside.
- Removed the reward-inventory introduction heading and paragraph. Event year, bonus cards, totals and price status remain outside the dropdown.
- Items found now uses the same expandable layout as Ornaments. It starts collapsed on first use, remembers its open/closed state between sessions, and keeps sorting and item cards inside.
- Existing storage, tracking, API sync, item price and helper behavior are unchanged.

### v1.7.33

- Split visual rendering eligibility from input/session eligibility. A visible Christmas Town tab or window remains decorated when keyboard focus moves elsewhere: item and NPC rings, compass, combination chest panel, minigame answers, Santa Clawz and Garland board highlights.
- A hidden/suspended tab retains the last valid visual state without further DOM scanning; visibility restoration refreshes the overlays. The browser controls whether hidden/minimized pages are physically visible. Leaving Christmas Town still hides the helper.
- Kept focused/trusted interaction checks for manual controls and reward handling. Target sounds remain silent during unfocused rendering, and no extra log scans or API requests are initiated by visual restoration.
- Verified simulated focus loss, silent target changes, hidden-state persistence, refocus and route cleanup.

### v1.7.32

- Fixes large historical scans whose logs are fully read but cannot be saved because browser localStorage is full. Inventory now uses a dedicated browser-local IndexedDB database, with atomic account-scoped transactions. Existing object or compact local ledger records are migrated before their old storage slot is replaced by a small marker. Old script versions cannot read migrated inventories; do not downgrade. WebViews without IndexedDB retain the older localStorage fallback; if IndexedDB exists but cannot be opened, the script reports the failure and does not overwrite history.
- A selected year's scan accepts only records inside that year's Dec 19 09:00 to Dec 31 17:00 TCT window (or now if ongoing). Records and totals for all other years remain separate and unchanged, even if the API returns mixed-year results. Live values, currencies and bonuses still show the current game. No scheduled log requests were added.
- Santa Clawz unclicked target images have blue highlights; each changes to green on a trusted user click, not on automatic game actions. Replaced images, new games and disabled hints reset them. Green reflects a click, not confirmation from Torn that a score was awarded.
- Tests simulate a full localStorage, migration, 434 historical units with 76 current units retained, reopening and concurrent transactions, abort handling and account isolation. Real authenticated PC and PDA testing remains necessary.

### v1.7.31

- A started log scan waits when Christmas Town becomes hidden and resumes the same scan when visible again. It does not send new requests while hidden or introduce scheduled scans. Ownership is renewed only if the same scan still holds the browser lock.
- Fixed a potential save failure when browser storage is full: verbose scan diagnostics are not written before the rebuilt ledger, and only disposable NorthStar diagnostics and price caches may be reduced or discarded to make room. As a last resort the ledger uses a lossless compact row format; this version reads both formats. Older versions cannot read compact rows, so do not downgrade without rebuilding from logs.
- Distinguishes a complete log read from a successful inventory commit, identifies storage write errors and preserves old verified rewards on failure. If quota recovery is insufficient, the error explicitly reports storage quota rather than silently claiming success.
- Added tests for background suspension, lease renewal, lost ownership/account/key/route cancellation and 71-to-76 reward storage recovery. No actual Torn device storage was accessed.

### v1.7.30

- Chests card counts one event per confirmed reward transaction, even if the chest contains multiple items. Displays combination, gold, silver and bronze counts, plus unclassified chest events where Torn confirms the opening but does not identify its tier.
- Reads current Christmas Bucks and Exchange Coupons from the owned item strip using nested icon/quantity layouts and image-name variants, with an account-scoped fallback to the latest native inventory response. No new network requests or API key are needed for balances.
- Existing item totals and event-year filtering remain unchanged; the held currency balances always refer to the current game state. Missing/conflicting data is not invented. Live PC/PDA verification remains necessary.

### v1.7.29

- Removed the separate minigame settings dropdown; five independent, default-on toggles are in Map & controls. Existing per-game choices persist.
- Santa Claws now highlights visible target images in green, without a temporary text hint panel. Live artwork classification needs verification.
- Removed the centre close button from all ten eight-direction D-pad layouts. Hide the pad using its settings checkbox.

### v1.7.28

- Removed third-party script branding from user-visible text and source comments.
- Preserved the existing no-key price catalog and its third-party disclosure. Existing MIT-licensed Garland logic retains author and license attribution.

### v1.7.27

- Fixed opening sequence: 123, then 456, then 789, unless the chest opens earlier.
- After those checks, only actual possible answers are recommended using confirmed red (absent), orange (present in another position), and green (correct position) feedback.
- While a check is pending, the helper waits for feedback. Unconfirmed checks do not eliminate candidates, and a non-unique result is shown as a possible code rather than a guaranteed answer.
- Exhaustive local tests cover all 504 distinct three-digit codes.

### v1.7.26

- Corrected combination chest digit selection: clipped off-window wheel digits are excluded, and selected values are read in visible left-to-right order. Explicit digits from a user-initiated native submission correct a stale DOM reading.
- Recognises native feedback on each individual wheel, including coloured wrapper backgrounds and gradients; copies observed colours and updates candidates immediately. Unconfirmed results do not narrow the code list.
- Ignores duplicate rapid capture of the same pending check. No additional native game requests or automatic unlocks.
- Added a regression fixture covering manual attempts 123, 456, 789, off-window digits, feedback on wrappers, and the correction of an incorrect DOM reading. Live Torn testing remains required.

### v1.7.25

- Live Item spawn bonus and Walking speed bonus cards sit above Reward items, Chests and Keys.
- Replaces Items without a value with current Christmas Bucks and adds current held Exchange Coupons. Bucks spent remains. The visible native item container is the source; contradictory or missing quantities display Not shown.
- Select a historical event year to filter reward totals, prices and scan diagnostics to that year. The per-account year selection survives browser restarts. The existing December 19–31 window remains, with current time cap and no future years. Other years’ records survive reconciliation and clearing. If Torn returns no historical logs, saved history is retained.
- Simulated PC/PDA tests verify a 2025 scan retains 2026 rewards, actual zero balances display correctly, currency shop previews are ignored, and switching years does not change the current held balances.

### v1.7.24

- Item-by-item log diagnostics display item names with quantities and item IDs, plus alphabetical totals for easy comparison against Torn's own records.
- Names use the existing cached catalog and update automatically when prices/catalog data arrive. Old stored diagnostic entries work without changing stored data or requesting additional API calls.
- Numeric source fields, privacy filtering, and reward totals are unchanged. Unknown names fall back to the item ID until the catalog is available.

### v1.7.23

- Removed the scheduled log scan, focus-triggered log scans, and the normal 15-minute log cooldown.
- Checks logs when Inventory opens or the Christmas Town page loads/refreshed on PC or PDA, with one startup check even if the map mounts later. Saving an API key still starts an explicit check.
- Confirmed pickups continue to update local inventory immediately and refresh prices; no activity-log request is triggered by a pickup alone.
- Actual Torn rate-limit backoff, account ownership verification, scan leases, pagination, diagnostics and duplicate prevention remain unchanged. No automatic retry after a failed scan; reopen Inventory or reload once the reported cooldown has expired.

### v1.7.22

- Item quantity aliases that conflict on the same grant now stop reconciliation rather than silently picking a larger value.
- Inventory > Optional API sync > Last log scan breakdown > Item-by-item log diagnostics shows each counted reward, its timestamp, numeric source fields and decoded quantities. Copy it using the diagnostic button or select the text manually. No keys or unrelated log text are included. No extra requests are made; the detailed audit is generated at the next due scan.
- A 64-versus-61 discrepancy cannot be attributed to a particular grant without the item-level logs. No blanket subtraction or same-second deduplication is applied.

### v1.7.21

- Recovers the reported interrupted zero-page log scan once without waiting for the old cooldown; real API rate-limit cooldowns remain enforced.
- Starts the normal 15-minute interval when a log request is dispatched, rather than when key verification starts. Preflight-only failures retry after a minute.
- Renews the scan lease at each checkpoint; records the last phase and number of requests dispatched. Releases the lock even if an inventory UI update fails.
- Full userscript runtime regression uses the configured December window and interrupted schedule on both simulated desktop GM HTTP and PDA HTTP: the fixture moves from 49 to 56 rewards through the real log decoder and reconciliation. Actual account totals require a successful live scan.

### v1.7.20

- Recovers older saved log schedules that contain a stale verified time and a future retry time without a recorded attempt. This one-time migration preserves active leases, genuine API rate limits, verified inventory and saved keys. Due scans use the official log API.
- Price rate limits no longer overwrite the log-specific next-scan time; shared rate cooldowns are explicitly labelled.
- Displays the running version in the Inventory API section. The old Typocalypse error string is absent; if it appears, an earlier installed copy is still running. Retains the v1.7.19 native board reader and highlight-only Garland guidance.

### v1.7.19

- Searches the rendered native Typocalypse game/board/gift structure directly, even when it sits outside the previously detected minigame widget. Handles animated gift wrappers and hyphenated labels; reads only the native displayed queue. A deliberate click inserts one word into the native textbox without submitting.
- Garland Assemble displays only green row and target-square highlights. Removed the temporary inline text panel, settings result text, and recalculation button; its settings toggle remains.

### v1.7.18

- Garland Assemble uses a brighter, thicker green row and target-square highlight with contrasting dark edges and a glow.

- Confirmed pickups immediately update local totals and queue a coalesced check for due prices and logs. Opening Inventory reloads rewards, prices and ornaments and checks due network updates on both PC and PDA.
- Visible Christmas Town no longer requires keyboard focus for official sync. In-flight final responses can complete without focus; hidden pages do not begin further log requests.
- Records each scan attempt and failure, persists partial scan diagnostics, releases interrupted page leases, and bases the 15-minute cooldown on scan start rather than extending it after every attempt. Torn cache bypass timestamp is included on log requests.
- Official values refresh when 15 minutes old; a new item type can request missing official values shortly after a successful price lookup. Failed requests retain backoff; the full free public catalog retains its four-hour cache. No automatic cloud/device sharing; each device periodically reconciles against the same official logs when its optional key is saved.

### v1.7.17

- Restores the earlier working Typocalypse gift/word selectors across the full active minigame, rather than restricting detection to gift divs inside the board.
- Retains individual word buttons, with one deliberate click entering one currently visible word into the native text field (including a field alongside the board). No automatic submit or extra requests.
- Includes the v1.7.16 Garland guide fix.

### v1.7.16

- Fixes stalled Garland Assemble highlights by starting from the native loaded puzzle rotations instead of waiting for CSS orientation on every square.
- Counts real native tile clicks/taps, updates the green row/square and advances as the suggested turns are completed. Counts are estimates if Torn ignores a click; the game remains entirely manual.
- Retains the same userscript for PC and PDA; no new requests or automatic game actions.

### v1.7.15

- Recognises additional explicit quantity fields, nested item objects, JSON-encoded item lists and empty-primary-list fallbacks. No assumptions about missing or invalid quantities.
- Prevents item-purchase, coupon-exchange and chest reward logs with only cost fields from being silently treated as complete zero-item rewards. Ambiguous records pause reconciliation without replacing recorded rewards.
- Adds a local **Last log scan breakdown** to the optional API section: scan bounds in TCT, unique log count, item units and counts per log type, plus unrecognised types and diagnostic field names (not raw log contents or credentials).
- Allows due log scans even when a market-price update is busy, and supports a visible open Inventory on PDA without requiring continual interaction.
- Shows when logs were last confirmed through and when the next scheduled retry is due; a failed sync status is retained during the cooldown.
- Retains the current-year event window, prior 15-minute sync interval and no explicit download/update metadata.
- Includes a synthetic 49 + 7 = 56 quantity regression. The reported live discrepancy has not yet been verified against the user's actual log records.

### v1.7.14

- Explicitly recognises all thirteen requested Christmas Town log titles in category 210 and separates non-item/outgoing activity from item rewards.
- Adds the owned Ornaments dropdown with native images, individual bonus information, known totals, account-specific snapshot and saved expansion preference.
- Refreshes inventory, prices, totals and ornaments on every open and checks whether the optional API refresh is due without bypassing request cooldowns.
- Removes individual Remove/Undo controls and restores full original earned reward quantities; retains the separate Clear Inventory confirmation.
- Includes synthetic log classification, ornament snapshot, refresh-on-open and removal migration checks. Live log schemas and Torn ornament UI remain to be verified.

### v1.7.13

- Moves temporary chest and minigame hints directly below Your NorthStar on desktop and PDA.
- Displays separate high-contrast Word Fixer and Hangman answer cards.
- Adds a separate Typocalypse button per visible word with one manually initiated native textbox entry per tap.
- Adds green Garland Assemble row and tile outlines and advances the guide when the current tile orientation is verified.
- Preserves v1.7.12 inventory, market values, optional API, settings and map features.
- Includes simulated hint-card, trusted-click, and tile-rotation checks. Live game markup and PDA behaviour remain to be verified.

### v1.7.12

- Uses the same visible-inventory eligibility rule for both official and public prices. Opening Inventory on PDA no longer requires browser focus or a separately recorded touch.
- Public catalog transport supports the native PDA HTTP bridge, Google Content Service redirects to the approved Google host, GM HTTP and browser fetch. Valid JSON objects and JSON text are supported.
- Desktop official API requests use Torn’s supported key query parameter, with an alternate official transport on connection failure. PDA retains its native header-authenticated request and retries missing-header cases using Torn’s key query parameter. API keys never go to the public catalog provider.
- Separate caches remain exclusive to their price mode; forgetting a saved key immediately schedules a public refresh. Previous retry/cache versions are migrated, and both price modes display diagnostic errors and counts.
- Full startup and four-mode price regression checks use synthetic market values, not live authenticated responses.

### v1.7.11

- Fixes a reproducible blocked price update: pending activity-log leases and earlier failed price attempts could prevent the official catalog from ever being requested, leaving zero priced items. Price requests are now independent of log scanning.
- Requests the actual collected item IDs from the official Torn v2 endpoint in bounded batches; uses the full official catalog and legacy official endpoint only as necessary.
- Price failures remain visible between key saves and browser sessions, with retry timing. The upgrade refreshes the previous cache/attempt schema without clearing inventory or saved keys.
- End-to-end simulated PC/PDA inventory tests cover the 14 item IDs in the reported screenshots and reproduce the old blocked state. Live API prices are not embedded in the fixtures.

### v1.7.10

- Clickable item IDs open the corresponding Torn Item Market search in a new tab on PC and PDA.
- Official v2 prices can fall back to the official v1 item catalog; missing known item IDs are supplemented with official values, and the free catalog remains disabled with a saved key.
- Bounded HTTP requests, updated cache schema, in-memory price retention if storing the refreshed catalog fails, and clearer source/count diagnostics.
- Inventory quantities and other existing features are unchanged.

### v1.7.9

- Displays the actual Torn item ID beside each item name; unresolved IDs are marked unknown rather than guessed.

### v1.7.8

- Fixes missing official prices by parsing the documented Torn API v2 value.market_price field.
- Downloads the full official item catalog with one call, resolves name-only rewards, and refreshes prices before log decoding.
- Refreshes immediately on accepted keys and on active startup; old partial caches and old price-retry metadata no longer prevent the initial corrected lookup.
- Shows sanitized official API error details without falling back to free prices.

### v1.7.7

- Rewrites the optional API section to clearly explain keyless reward tracking, official price mode, permissions, automatic reconciliation and local key privacy.

### v1.7.6

- Exclusive official-price mode for saved keys; public requests and public cached values are disabled in that mode.
- Custom key link requests user log access limited to Christmas Town and torn/items; new key saves validate both.
- Official prices can refresh independently of log reconciliation, preserving keyless live tracking.

### v1.7.5

- Removes inventory import/export and manual recount controls.
- Always-visible log-sync dropdown, open by default, remembers its state.
- Accepted saved keys enable periodic verified reconciliation and optional official item valuations, with keyless live tracking retained.

### v1.7.4

- Places Christmas Bucks spent between Average priced item value and Items without a value.
- Resizes the complete summary using full-width responsive rows, equal-width cards within each row, and a two-column layout on narrow panels.
- Seven standard cards, with an eighth Existing test entries card only if test records exist. No extra placeholder card.

### v1.7.3

- Moves Average priced item value and Items without a value beside Known market value as a dedicated three-card row in the top inventory summary.
- Removes the vacated lower summary area and consolidates the conditional duplicate unpriced rewards count.

### v1.7.2

- Removes the duplicate Total value (priced items) and Number of items cards from the Items found section.
- Keeps main inventory totals, individual values and all other features.

### v1.7.1

- Confirmed refresh uses exact logged quantities and replaces duplicate/unconfirmed local entries in the scan period, resetting local item reductions in that period.
- Deduplicates by log ID and item ID, rejects conflicting copies, and preserves independent genuine finds.
- Removes the standalone Gifts summary card and places Reward items before Chests; individual gift item rewards remain tracked.
- Adds opt-in Save Key and Forget Key controls. Keys are verified before saving, scoped to the detected account, and restored on the same browser/device across sessions. No key needed for ordinary features.

### v1.7.0

- Recognises the confirmed gift, Santa, wheel, present pick, chest, coupon exchange and Christmas Bucks purchase message formats, plus structured item rewards.
- Filters numeric ornament counts from stored/imported inventory and live recording; cash and event currencies are not item cards.
- Fully completed confirmed log scans replace all named item entries within the scan interval (including zero-item results), removing unmatched records while retaining later pickups and older history.
- Keeps prior deductions only up to verified item totals. Unknown reward formats or incomplete scans abort without replacing inventory.

### v1.6.9

- Adds a direct, user-clicked custom API key creation button inside Inventory → Refresh item finds.
- Requests the minimum User Log permission with Christmas Town category 210 through Torn's official key-creation link.
- Uses native new-tab navigation, keeps manual key entry and existing account/permission checks, and requires no API key for normal features.

### v1.6.8

- Independent NorthStar repository and matching NorthStar userscript filename for both update URLs.
- One userscript for PC and PDA; no legacy repository publishing copy.
- Retains settings, inventory storage, and all existing features.

### v1.6.7

- Shows the actual running version beside Your NorthStar on PC and PDA.
- Uses a release-specific runtime key.
- Previously included a transitional publishing copy, superseded by the independent v1.6.8 repository.
- No changes to inventory, puzzle, API, or movement behaviour.

### v1.6.6

- Restricted log refresh to the current TCT calendar year, automatically determined at scan start. No historical year selector or previous-year fallback.

### v1.6.5

- Optional log refresh ends at the current TCT second for an ongoing event, or December 31 at 17:00:00 TCT for a completed event. Removed the previous two-minute delay.

### v1.6.4

- Moved the optional API recount cutoff to December 31 at 17:00:00 TCT, inclusive, preserving the December 19 09:00:00 TCT start.

### v1.6.3

- Restricted optional API recount to December 19 at 09:00:00 through December 31 at 16:00:00 TCT, inclusive, for the selected event year. Updated the default event year and exact UTC boundary tests. No changes to ordinary keyless features.

### v1.6.2

- Three-column inventory cards with larger images and visible remove/undo controls.
- Stronger automatic reward confirmation and duplicate suppression.
- Optional official API event recount limited to December 15–January 1 TCT, matching the current player and preserving deductions.

### v1.6.1

- Per-item decrease controls with validation and immediate net quantity/value updates.
- Account-separated 24-hour undo list, including items reduced to zero.
- Automatic rewards still increase tracked quantities; no manual add control.
- Same-account backups keep removal state; clear inventory also clears pending undo records.

### v1.6.0

- Rebranded as Christmas Town NorthStar with the inline header **Your NorthStar**.
- Original NorthStar compass emblem embedded locally in the script; no logo network requests.
- Existing settings and account-separated reward history preserved.
- Rebranded filename is Christmas_Town_NorthStar.user.js. The repository configuration was subsequently replaced in v1.6.8.

### v1.5.9

- D-pad opacity slider (10–100%) directly below size.
- D-pad minimum size increased to 60%; existing smaller preferences migrated.
- Size and opacity stored locally; all ten layouts retain movement, position locking and dragging.

### Recent features retained

- v1.5.8: screenshot-matched alert defaults, reset sounds and D-pad size controls.
- v1.5.7: 30 themes, Torn dark default, redesigned D-pad styles and eleven default highlight colours.
- Earlier versions: inline settings and temporary hints, PDA loading improvements, account-separated inventory, automatic price catalog, chest decoder, map options and minigame assistance.

### Validation status

For v1.7.48 and earlier, JavaScript syntax, PDA source compatibility, simulated desktop/PDA startup, reward decoding, saved-key and automatic log sync fixtures are included. The API payload examples are simulated; live authenticated logs, actual device rendering and market price responses still need live testing.
