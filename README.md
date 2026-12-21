# Christmas Town NorthStar

**Version:** 1.7.47  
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

## Contents

- [Quick start](#quick-start)
- [Main panel](#main-panel)
- [Item compass and highlight rings](#item-compass-and-highlight-rings)
- [Alert sounds](#alert-sounds)
- [Inventory and rewards](#inventory-and-rewards)
- [Combination chest hints](#combination-chest-hints)
- [Minigame hints](#minigame-hints)
- [Daily checklist](#daily-checklist)
- [Map and controls](#map-and-controls)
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
6. Open **Inventory** to check recorded rewards and their estimated values. Expand **Optional API | Recommended** if you want to reconcile earned rewards with your Torn activity logs, obtain official item values and enable the Daily checklist.
7. Use Torn's own controls to open any combination chest or start a minigame. Supported hints appear in the temporary inline hints bar.

## Main panel

The inline panel is titled **Your NorthStar**, with a festive NorthStar compass emblem embedded directly in the script. It sits near the top of the Christmas Town interface. It contains three primary actions:

| Control | Function |
| --- | --- |
| **Inventory** | Opens or closes your local reward ledger, price cards and automatic log sync. |
| **Bigger Map / Normal Map** | Toggles the expanded map display. |
| **Settings** | Opens the configuration area. |

Settings has two equal-width dropdowns: **Map & controls** and **Colours**. Only one settings section is open at a time. The dropdowns start closed; select one to view its options. Opening another closes the previous section.

The temporary hints panel is separate from the main panel. It is positioned directly below the main Your NorthStar panel, above the map and can display the Daily checklist and supported chest or minigame hints. The checklist requires a saved API key and incomplete tasks; puzzle hints appear only when applicable. It is not a movable floating chest window.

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

**Ring spacing** adjusts the offset around items and NPCs (2–12 px, default 5 px). **Show compass and rings** disables the custom compass and all item and NPC rings together. Use the individual NPC filters if you only want to hide particular NPC types.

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
- **Market Value**, **Average Item Value**, **Christmas Bucks spent**, **Current Christmas Bucks** and **Current Exchange Coupons**. Current balances are read from visible owned items under the native map, not calculated from rewards. If not explicitly displayed, the card shows Not shown.
- Select an event year to view that calendar year’s locally recorded rewards. Live balances and bonuses always refer to the active game.
- Expand **Items found** for an aggregated grid of three item cards per row on desktop and PDA, with 76 × 76 images, item names and Torn item IDs, quantity, unit price and total value.
- The **Items found** and **Ornaments** dropdowns initially start closed and remember their open/closed preferences. The top cards are centred in four rows: two bonuses, three reward/chest/key cards, two market-value cards and three currency/coupon cards. Chests and Keys include breakdowns by type; an unknown type is shown rather than guessed.

Choose **Total value**, **Quantity**, **Market value** or **Name** in the Sort dropdown. Where possible, duplicate item names are combined by the actual Torn item ID. The average price is weighted by quantity of priced items.

Gift/chest/key counts use explicit category events, not the number of named items in those containers. Therefore named reward totals and container counts can differ.

### Owned ornaments

Open Inventory and expand **Ornaments**. Each owned ornament has its own card, with the native image, name (or ID if the name is not available), and its reported item-spawn or walking-speed bonus. The summary shows the owned count and known bonus totals. The helper reads the native Christmas Town inventory response and visible owned-items container only; it never opens the shop, requests hidden inventory data, or counts ornaments as market-valued rewards. No API key is required. The last known snapshot is saved separately for each account and updated when Torn supplies the inventory. An empty native inventory clears the snapshot. Incomplete DOM-only results are labelled as known bonuses; missing values are not guessed.

### Refreshing inventory

Whenever Inventory is opened, NorthStar reloads the current account's records, ornament snapshot, cached prices and totals, reads visible ornaments, and immediately checks whether API log/price refreshes are due. Existing API request intervals, active-page requirements and backoff remain in force. Reopening Inventory with an accepted key starts an on-demand log check; simultaneous checks are combined and genuine rate-limit cooldowns remain in force. Prices use their own cache and retry rules.

Individual item removal and undo were removed in v1.7.14. Previously reduced quantities are displayed at their original earned amounts; actual Torn items are unaffected. The destructive Clear Inventory control was removed in v1.7.37.


### Optional API | Recommended

Ordinary compass, controls, puzzle hints, live reward capture and public price estimates work without a key. The Daily checklist is visible only with a saved key. The **Optional API | Recommended** dropdown is always in Inventory, starts open and remembers its last open/closed state across sessions.

1. Use **Create custom API key** to open Torn's official key creation page, requesting user log access restricted to Christmas town (category 210) and public item data. Review the permissions and copy the key manually. Newly saved keys must have both user → log and torn → items. The button explicitly requests both permissions; no full-access key is required. Existing log-only keys can still reconcile rewards, but official prices require a replacement key with item access.
2. Paste your own key and click **Save Key**. Once verified for the logged-in player, it is saved locally and automatic reconciliation starts when the Christmas Town page is active. No scan, preview, apply or cancel click is required.
3. After saving a key, log reconciliation runs only when Inventory is opened or Christmas Town is loaded/refreshed. There is no scheduled log scan or fixed interval. Confirmed pickups still update local inventory and market values immediately. Existing in-flight checks are combined; actual API rate-limit cooldowns are retained. The scan requests category 210 (Christmas Town), explicitly recognising chest open (legacy), coupon exchange, coupon receive, find item, find key, hat, items, money, ornament, pot deposit item, purchase item, purchase ornament, and reward (legacy). Only confirmed incoming market items contribute to item totals. Currency, coupons received, keys, hats, ornaments and pot deposits are recognised without being credited as market items. Requests are limited to 60 log pages with a two-second delay between pages. Rate-limit errors trigger at least 30 minutes of backoff. Choose an event year from 2004 through the current TCT year; selecting a year also starts an on-demand scan with a saved key. Each year retains the configured December 19 at 09:00 through December 31 at 17:00 inclusive window (capped at the current time). Access depends on Torn’s historical log availability. A historical scan returning no logs does not erase saved history.
4. Complete verified logs replace unconfirmed named item entries in the scanned interval and deduplicate by log ID. Earlier and later entries are retained. Obsolete local quantity reductions are ignored; confirmed earned quantities are shown in full. Incomplete or ambiguous results leave the inventory unchanged.
5. **Forget Key** disables log sync and removes the saved key locally. Live tracking continues. A rejected saved key stops automatic sync.

Supported reward types include gift finds, chests, coupon and Bucks exchanges, Santa, Spin the Wheel and Present Pick. Unsupported log formats may prevent a reconciliation. Historical container counts may be incomplete. The key is saved unencrypted in Torn-origin browser storage and sent only to api.torn.com using an Authorization header or query authentication depending on the supported transport. There is no cloud sync or transfer. Do not save a key on a shared device.

### Automatic market values (key optional)

The two market price modes are mutually exclusive:

- **Saved API key:** Official Torn item data only. The script requests the actual collected item IDs in batches of up to 25 from the official Torn v2 endpoint torn/{ids}/items, reads value.market_price and caches it for 15 minutes. If necessary it uses the full official v2 catalog to resolve names or missing IDs, followed by the official legacy Torn items endpoint and its market_value field. Prices are independent of the activity-log scan, and opening Inventory on a visible Christmas Town page permits the official price update even if the browser or PDA has not reported focus. Rate-limit errors stop the fallback and respect the cooldown. The full catalog also resolves name-only inventory entries. Saving an accepted key starts the price refresh immediately when active; prices can refresh independently of the log scan. Older partial-price caches are automatically refreshed once after upgrading. No free-catalog requests or cached free-catalog prices are used. If official lookups fail, only previously cached official values are retained; otherwise items are unpriced.
- **No saved API key:** The public third-party spreadsheet catalog is used automatically through its fixed Google Apps Script endpoint. It does not receive player IDs, reward history or keys. Successful price downloads are cached for four hours, with a 15-minute retry delay. Previously cached official prices are not used.

Each item card shows its unit market value and combined value. Click or tap a known item ID beside its name to open that item in a new Torn Item Market tab. Unknown IDs are not guessed. Torn PDA uses its native new-tab handling; its tabs feature must be enabled if required. The price status shows the number of priced catalog entries and the successful official API source when available; the summary is recalculated when prices change. The public catalog is a third-party snapshot whose upstream collection and freshness are not independently verified. Official values are Torn's reported market values, not guaranteed sale proceeds. Unavailable prices are marked **Unpriced**.

### Account-separated local history

The helper reads the authenticated player ID and displayed name from Torn's own page bootstrap. It automatically loads only that account's local ledger. There is no account-picker or password collection. A user-supplied optional API key is stored separately for that verified account. If identity cannot be verified, the inventory is locked.

The ledger supports up to 10,000 records per account on the current browser. Where available, IndexedDB stores rewards independently of the small localStorage preferences area. Browser storage can be cleared by the device, browser settings, private browsing or app-data resets. There is no inventory import or restore tool; HTML export is a read-only report. Current-event logs can be reconstructed with an accepted key on each device.

### Export Inventory HTML

Open Inventory and click **Export Inventory HTML** at the bottom. This downloads a read-only HTML snapshot of the selected event year's displayed totals, bonus cards, live currency balances, market values, item cards and ornaments, with the current panel theme and layout. Both reward and ornament dropdowns open in the report so all cards are included; the original dropdown preferences are unchanged.

The complete **Optional API | Recommended** section (including account identity, key field, sync status and log diagnostics) is excluded. Live operational controls and transient notices are also excluded; the year and sort selection are displayed without live editing. No API call, upload or inventory change is made. Item and ornament images use Torn image URLs and may need an internet connection when viewing the report. Item Market links remain clickable.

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
| Santa Claws | Blue outlines around pending cat and dog targets; green after a manual click | Advisory image recognition |
| Garland Assemble | Board orientation guide and 5×5 rotation suggestions when supported data is available | Advisory solver |

### Word Fixer

Start Word Fixer normally. If the scrambled word is recognised, the helper shows possible answers automatically. For example, `tfgi` can suggest `gift`. Each possible answer appears on its own high-contrast card in the temporary hints panel. If multiple matches are shown, choose the one fitting your game. Type the answer in Torn yourself.

### Hangman

Start Hangman normally. The helper attempts to recognise the known letters and wrong guesses.

Each matching word or phrase has its own high-contrast card. The answer list is based on the built-in vocabulary rather than all possible English words.

### Typocalypse

Start Typocalypse and look for the individual word buttons in the temporary hints panel. Click or tap a word to insert it directly into Torn's own text field. Each intentional click enters exactly one currently visible word and sends one ordinary input event to Torn; no queued typing, timed submissions, keyboard simulation, or additional gameplay requests. If the game or a unique textbox cannot be identified, the shortcut does nothing. The clipboard is not modified.

### Santa Claws

Start the game and manually click the blue-outlined cats and dogs. Each clicked target turns green; this indicates a trusted click, not a guarantee that Torn accepted the answer. The helper reads visible image labels and a supported legacy PNG fingerprint set; unfamiliar artwork may not be correctly recognised. The outline-only guide replaces the inline hints panel and updates as images change. No clicks are performed automatically.

### Garland Assemble

Start Garland Assemble and follow the green row and target square directly on Torn’s game board. The helper automatically advances when you have manually rotated the current square the suggested number of times. The inline hint panel, text instructions and settings recalculation control are removed; the green highlights toggle is in Map & controls. If Torn ignores a manual click, the tracked orientation can become out of step. No rotations are performed automatically.

Minigame hints are advisory, can be incomplete and may need verification.

Under **Settings → Map & controls → Mini-game helpers**, the two optional appearance settings are also available:

- **Reduce wreath decoration opacity:** Makes supported wreath decoration images less visually intrusive.
- **Reduce Snowball Shooter visual opacity:** Reduces opacity of supported Snowball Shooter character images without playing the game.


## Daily checklist

NorthStar displays a temporary daily checklist directly below **Your NorthStar**, alongside the applicable puzzle hints. It is intended to help you remember your daily activities, not to complete them automatically.

Enable or disable it in **Settings → Map & controls → Show daily checklist (saved API key required)**. The setting is enabled by default and is remembered locally, but the panel only appears when the active Torn account has its own saved API key and at least one task remains incomplete.

| Daily task | Completion evidence |
| --- | --- |
| Minigames (0/5 to 5/5) | Five distinct eligible minigame completions; repeated games do not increase the count. |
| Pick a Present | Confirmed present reward. |
| Spin the Wheel | Confirmed Christmas Wheel reward. |
| Santa gifts | Confirmed Santa visit reward, not Santa Claws. |

Confirmed tasks disappear individually. When all four requirements are complete, the checklist hides itself without hiding active chest or minigame hints. Progress persists for the current account and resets on the next **TCT/UTC calendar day** (00:00 TCT), not midnight in your local timezone. Hiding the checklist or forgetting the key does not erase existing progress.

### Log recovery and diagnostics

With an accepted key, the helper uses confirmed category-210 Christmas Town activity logs to identify today's completed activities, including rewards received before opening NorthStar. Current-year inventory checks reuse the existing log request. When you view an older event year, a separate current-day check uses the same authenticated scan and API pacing. This does not change historical inventory totals or introduce scheduled log polling.

If a task is still shown after you collected the reward:

1. Verify the installed version is **1.7.47**, the correct account is detected, and an accepted API key is saved.
2. Reopen Inventory or reload Christmas Town to trigger a log check. Allow the scan to finish.
3. Open **Inventory → Optional API | Recommended → Daily checklist log diagnostics**.
4. Select **Copy daily log diagnostics**, review the copied activity labels and send them to the author if a confirmed reward was not recognised. The diagnostic excludes free-form message text and credentials; do not share your key.

The current release recognises alternate structured activity labels and confirmed reward message formats. The actual live API response may differ from the displayed Torn activity message; unrecognised evidence is not guessed. The three reported real reward messages have been added to regression fixtures, but the user's live API data still needs testing.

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
| Show daily checklist (saved API key required) | Enabled by default; show only incomplete daily activities when the active account has a saved key. |
| Show item types | Enable or disable individual item/NPC categories. |
| Ring spacing | Adjust highlight spacing around items and NPCs. |
| Show compass and rings | Enable or disable the custom compass and all item and NPC highlights. |
| Alert on new target | Enable or disable target-change alerts. |
| Sound volume | Adjust the alert sound volume. |
| Reset colours | Restore all eleven highlight colours. |
| Compatibility diagnostics | Inspect version, runtime, startup status, detected page elements, network transport and reported issues. |

Map appearance changes are visual and depend on the game markup. They do not provide additional server map data, collision bypasses or movement range.

## Touch D-pad

### Enabling and using the D-pad

1. Open **Settings → Map & controls → D-Pad Settings**.
2. Tick **Show touch D-pad**.
3. Hold a direction button to move using Torn's normal directional input.
4. Release the button to stop sending that held input.
5. Untick **Show touch D-pad** in Map & controls to hide it. All ten designs now have an empty centre.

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

## Saving settings

The helper uses browser-local storage for configuration and inventory. Stored preferences include item/NPC colours and filters, sound selections and volume, ring spacing, map options, minigame switches, custom panel palettes and D-pad style/position/size/opacity.

Settings are local to the browser or PDA WebView. Reward history, saved API keys, selected year, ornament snapshots and daily progress are scoped to the detected Torn account. Inventory uses a dedicated local IndexedDB database where available, with a browser-storage fallback. The log, item and ornament dropdown preferences are remembered locally. Nothing is automatically synced to a cloud account. HTML export is a report, not a restorable backup.

Updates are designed to migrate older defaults while retaining custom settings. Older Classic ding selections were treated as previous defaults in v1.5.8; users can still choose Classic ding manually.

## Privacy, requests and Torn rules

The implementation is intended as an assistive, manually operated userscript, not a gameplay bot:

- Item scanning uses locally available active-map DOM elements only.
- Movement requires physical user input; no automatic walking, routing, collection, chest opening, unattended answer submission or minigame play. Typocalypse’s manually clicked word entry performs one native input event per click; no separate submit or automated queue.
- The script may passively observe supported native game fetch responses while the relevant page is active. It does not issue additional gameplay requests or modify the returned game data.
- Without a saved API key, the price catalog request is a fixed public URL hosted on Google Apps Script. No Torn identity, password, API key or reward history is included by the script in that request. Standard network metadata may still be visible to the provider.
- Desktop userscript HTTP permission and PDA HTTP transport are used for catalog and official API requests; the browser fallback omits browser credentials. With a saved key, official item prices and category-210 user logs are requested from Torn only. The key is stored locally unencrypted, never sent to the public catalog provider, and omitted from HTML exports and diagnostics.
- Item thumbnail images use Torn-hosted item image paths.
- The current account ID/name is read locally to scope inventory; inventory remains local.
- The script keeps read-only visuals on visible unfocused Christmas Town pages and preserves their last state while hidden. It checks active-page/focus state for target alerts and active gameplay processing. PDA uses recent trusted interaction as an active-session signal.

**This is not an official Torn product or a guarantee of staff approval.** Torn can change its scripting rules, game implementation or event mechanics. Review the current Torn rules and staff guidance before using the script; disable any feature if it is not permitted. No API key is needed for ordinary features. The Daily checklist, optional automatic log reconciliation and official item valuations require a saved Torn API key.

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
| Prices show Unpriced or update unavailable | Wait for automatic refresh while active. A failed request is retried after the backoff; existing cache may still be used. The third-party service can be unavailable or incomplete. |
| Daily checklist missing | In Map & controls, enable Show daily checklist (saved API key required). Verify a key is saved; the checklist is also hidden if all daily tasks are complete. |
| Completed daily tasks still shown | Reopen Inventory or reload the page, allow the current-day log check to finish, then use Daily checklist log diagnostics in Optional API to report unmatched activities. |
| Log reconciliation incomplete | See Last log scan breakdown and Item-by-item log diagnostics. Incomplete scans preserve your existing history; respect rate-limit cooldowns. |
| No chest or minigame hints | Open the supported game normally. For minigames, enable the specific helper in Map & controls. Check native feedback and manual input where supported. |
| D-pad cannot be dragged | Untick Lock D-pad position and drag the outer frame rather than a direction button. |
| D-pad is too small/faint | Increase the size or opacity in Map & controls. If needed, hide and re-enable it via Show touch D-pad. |
| Settings not saved | Check local storage availability and whether the browser or PDA clears website data. Private browsing and app storage resets can remove preferences and rewards. |

### Reporting an issue

Include:

- Installed version (1.7.47).
- PC browser and script manager, or PDA version and Android device.
- What you expected and what actually happened.
- Steps to reproduce, screenshots where appropriate and the helper's compatibility diagnostics.

For missing daily tasks, include the Daily checklist log diagnostics; for missing inventory rewards, include Item-by-item log diagnostics. Avoid sharing sensitive information, API keys, tokens, or login details. Review diagnostics before posting publicly.

## Release notes and validation

### v1.7.47 — current release

- Current-day daily log matching runs before inventory decoding and recognises additional structured activity formats and confirmed reward messages.
- Today's checklist is checked even when a historical inventory year is selected. Current-year requests are reused; there is no scheduled polling.
- Added **Daily checklist log diagnostics** to the Optional API section.
- Exact supplied Santa, Christmas Wheel and Pick a Present messages are covered by regression tests. Live authenticated API field formats still need validation.

### Recent improvements

| Version | Changes |
| --- | --- |
| 1.7.46 | Checklist only appears with a saved API key; clear setting label, defaults on. |
| 1.7.45 | Added checklist preference and reward-log recovery. |
| 1.7.44 | Added daily checklist, automatic task removal and midnight TCT reset. |
| 1.7.43 | NPC rings resized and centred on the actual NPC tile or rendered sprite. |
| 1.7.42 | Dedicated D-Pad Settings section. |
| 1.7.41 | Simplified Map & controls; relocated minigame opacity options. |
| 1.7.40 | Centred inventory summary cards and four-row layout, including HTML reports. |
| 1.7.38 | Confirmed gift-shop ornament purchases count towards Christmas Bucks spent. |
| 1.7.37 | Export Inventory HTML replaces Clear Inventory. |
| 1.7.36 | Renamed Market Value and Average Item Value cards; added key counts by colour. |
| 1.7.35 and earlier | Historical inventory years, IndexedDB reward storage, official API prices, on-demand log sync, improved puzzle helpers, retained background visuals and PC/PDA compatibility. |


Torn owns the original game and its native game interface. NorthStar is independent and is not affiliated with or endorsed by Torn. Third-party code and assets retain their respective rights and terms.
