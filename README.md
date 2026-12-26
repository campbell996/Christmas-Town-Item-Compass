# Christmas Town NorthStar

**Version:** 2.3.9  
**Author:** Evil_Panda_420  
**Game:** [Torn](https://www.torn.com/) — Christmas Town  
**Platforms:** Desktop userscript managers and Torn PDA

<p align="center">
  <a href="https://www.tampermonkey.net/script_installation.php#url=https://github.com/campbell996/Christmas_Town_NorthStar/raw/refs/heads/main/Christmas_Town_NorthStar.user.js">
    <img src="https://img.shields.io/badge/Download%20Here-Install%20%2F%20Update%20CTIC-00ff66?style=for-the-badge&labelColor=06111f&color=00ff66" alt="Download / Update CTIC">
  </a>
</p>
<p align="center"><strong>for pda paste this in your script configure url. https://github.com/campbell996/Christmas_Town_NorthStar/raw/refs/heads/main/Christmas_Town_NorthStar.user.js</strong></p>

Christmas Town NorthStar is a configurable Christmas Town companion that helps you locate loaded items, track event rewards, view market value estimates and work through supported minigames. Its colour-coded compass, item rings, optional directional controller and inline hints are designed to make exploring Christmas Town easier while leaving gameplay decisions and actions under your control.

NorthStar does not require an API key for its core features. An optional key enables reward-log reconciliation, fresh official market prices and the daily checklist.

## Contents

2. [Getting started](#getting-started)
3. [Compass and highlight rings](#compass-and-highlight-rings)
4. [Alert sounds](#alert-sounds)
5. [Map and controls](#map-and-controls)
6. [Touch D-pad](#touch-d-pad)
7. [Combination chest helper](#combination-chest-helper)
8. [Minigame helpers](#minigame-helpers)
9. [Daily checklist](#daily-checklist)
10. [Inventory and rewards](#inventory-and-rewards)
11. [Optional API and syncing](#optional-api-and-syncing)
12. [Market values and item artwork](#market-values-and-item-artwork)
13. [Panel appearance and Help](#panel-appearance-and-help)
14. [Saved data and privacy](#saved-data-and-privacy)
15. [Manual gameplay and network behaviour](#manual-gameplay-and-network-behaviour)
16. [Troubleshooting](#troubleshooting)
17. [Version 2.3.9](#version-239)

## Getting started

The **Your NorthStar** panel appears above the Christmas Town game.

| Control | Purpose |
| --- | --- |
| Inventory | View your earned rewards, market estimates, ornaments and optional API settings. |
| Bigger Map / Normal Map | Switch between the expanded layout and normal map layout. |
| Settings | Configure NorthStar's appearance, item detection, controls and helpers. |
| New Version available | Opens the installation link when a newer published version is detected. |

1. Move around Christmas Town using the native controls or enable the optional touch D-pad.
2. Watch the NorthStar compass for nearby loaded targets.
3. Follow the coloured arrow and identify the target by its matching highlight ring.
4. Collect items, open chests and play minigames yourself.
5. Open Inventory to review rewards.
6. Open Settings to personalise NorthStar.

Temporary chest and minigame hints appear directly below the main panel when applicable. The daily checklist also uses this area while incomplete tasks remain.

## Compass and highlight rings

### Target priority

The compass checks eligible items already loaded in the current map, including items outside the immediate viewport where their map elements are available.

NorthStar uses two target priority groups:

| First priority | Second priority |
| --- | --- |
| Mystery gifts | Gold chests |
| Gold keys | Silver chests |
| Silver keys | Bronze chests |
| Bronze keys | |
| Combination chests | |

The nearest eligible item within the first group is selected, even if an ordinary chest is closer. If no eligible first-priority target remains, NorthStar selects the nearest eligible gold, silver or bronze chest.

All enabled item rings remain visible regardless of compass priority. Disabled item categories are excluded from compass targeting. Santa, Grinch and other NPCs can be highlighted but are not compass destinations.

When a target is detected, the searching logo is replaced with an arrow pointing towards that item. The compass frame, arrow and optional target name inherit the item's configured colour. When no eligible target is detected, the NorthStar searching logo returns.

The compass stays attached to the map in normal and expanded layouts. It is not intended to reveal unloaded locations or increase Torn's item detection range.

### Default colours and alerts

| Target | Default colour | Hex | Default sound |
| --- | --- | --- | --- |
| Mystery gift | Bright green | `#05FF00` | Sparkle |
| Bronze chest | Orange | `#FB7601` | Treasure found |
| Silver chest | Silver | `#C0C0C0` | Bubble |
| Gold chest | Gold | `#FBD700` | Beacon |
| Combination chest | Pink | `#FC01AC` | Sci-fi chirp |
| Bronze key | Amber | `#F99901` | Triple chime |
| Silver key | White | `#FFFFFF` | Wood block |
| Gold key | Yellow | `#F9FF01` | Coin pickup |
| Santa | Red | `#FF0100` | Ring only |
| Grinch / Other NPCs | Blue | `#03B1FF` | Ring only |

Open **Settings → Colours** to select a different colour for any item category, Santa or Other NPCs. Grinch shares the Other NPCs colour but has its own visibility switch.

### Rings and glow

Highlight rings follow the native item or NPC as the map moves. They are projected in front of supported map scenery so trees, buildings, fences and other foreground objects do not obscure the ring around a loaded target.

- **Show rings:** Independently controls item and NPC rings.
- **Ring spacing:** Adjusts the ring's offset from 2 to 12 px; default 5 px.
- **Enable ring glow:** Toggles the coloured glow; enabled by default.
- **Ring glow intensity:** Adjusts the glow from 0% to 100%; default 100%.

The thin black inner and outer ring outlines improve contrast. Disabling glow does not remove the outline. Disabling rings does not disable the compass.

### Compass customisation

Open **Settings → Map & controls → Compass Settings**.

- **Show compass:** Enables or disables both the searching logo and target compass.
- **Show compass target name:** Shows the item name in its matching colour.
- **Compass layout:** Choose **Top-left · vertical names** or **Top-centre · side names**.
- **NorthStar icon:** Choose one of ten header/searching logos.
- **Compass icon:** Choose one of ten frames.
- **Compass arrow:** Choose one of ten arrow designs.

These three artwork selections are independent. The defaults are Antique Gold for the NorthStar logo, Precision Bezel for the compass frame and Titan Spear for the arrow.

In the top-left layout, a two-word name displays above and below the arrow; in the top-centre layout, it displays on either side. Single-word targets use the bottom or right field respectively. Unused name fields disappear, with matching closed compass edges. Turning target names off leaves a complete compass frame and centred arrow.

The frame and name fields have black interiors and transparent surroundings, with the target-coloured artwork and text. The searching logo uses the matching selected header artwork.

## Alert sounds

NorthStar plays a notification when the selected eligible compass target changes to a new item. The sound does not indicate that the item has already been collected.

To customise alerts:

1. Open **Settings → Colours**.
2. Expand an item's alert sound selector.
3. Preview sounds using the test control.
4. Select your preferred sound and repeat for other categories.

There are 24 built-in sounds, including bells, chimes, coin pickup, radar, treasure, arcade and soft notifications.

Under **Settings → Map & controls → Show item types**:

- **Alert on new target** switches target notifications on or off.
- **Sound volume** adjusts playback from 0% to 100%; default 100%.

Use **Reset alert sounds** to restore the default sound selections. Resetting colours does not reset sounds.

If sound is blocked, interact with the page, check media volume and try a sound preview. Browser audio restrictions may require a user interaction before sound plays.

## Map and controls

Open **Settings → Map & controls**. Each section is an independent dropdown, closed by default. Leaving the tab closes its subsections without changing their saved settings.

### Display & manual controls

| Setting | Description |
| --- | --- |
| Expand map layout | Expands the visible map layout, equivalent to Bigger Map. |
| Clear native map compass, shading and direction letters | Removes supported decorative compass artwork, edge shading and compass letters while retaining NorthStar's compass and rings. |
| Show ornament bonuses if visible | Displays bonus information when Torn exposes it. |
| Show daily checklist | Displays incomplete daily tasks when an accepted API key is saved. |

### D-Pad Settings

Contains Show touch D-pad, Floating D-Pad, Inline D-Pad, position locking, style, size and opacity. The dependent controls and usage instructions are hidden when Show touch D-pad is off.

### Mini-game helpers

Separately enable or disable Word Fixer, Hangman, Typocalypse, Garland Assemble and Santa Claws. This section also contains transparency options for Christmas Wreath and Snowball Shooter.

### Show item types

Enable or disable gifts, each chest type, each key type, Santa, Grinch and Other NPCs. Adjust ring visibility, spacing, alerts, volume, glow and intensity. **Reset colours** restores the default highlight colours.

### Compatibility diagnostics

Review the installed version, platform, startup status, detected page components, transport and compatibility information. Use the refresh control when checking an issue or looking for a published update.

### Compass Settings

Choose compass visibility, target-name visibility, layout, NorthStar icon, compass frame and directional arrow.

### Fresh-install defaults

All ordinary display, helper, item visibility, compass, ring, sound, glow and D-pad lock checkboxes start enabled, except **Expand map layout** and **Floating D-Pad**. Show touch D-pad defaults to off on PC and on in PDA. Inline D-Pad is the default mode. Existing saved preferences take precedence on upgrades.

## Touch D-pad

NorthStar includes an optional eight-direction controller for manual movement on PC and PDA.

1. Open **Settings → Map & controls → D-Pad Settings**.
2. Enable **Show touch D-pad**.
3. Choose either **Floating D-Pad** or **Inline D-Pad**. Only one mode can be enabled at a time.
4. Press and hold the direction you want to travel.
5. Release your finger or mouse button to stop moving.

Moving your finger or mouse outside the originally pressed button does not change or release that held direction. Release it before selecting another direction. The four diagonal directions forward the corresponding two native arrow-key states; the cardinal directions forward one. NorthStar releases the held keys together when the touch or click ends or is cancelled.

### Controller placement

**Floating D-Pad:** Move the panel by dragging its outer frame. Enable Lock D-pad position to prevent accidental repositioning; the movement buttons remain usable.

**Inline D-Pad:** The controller occupies its own space in the layout, beneath the map and before the message/reward area on PDA, or beneath the complete game board on PC. It is not draggable. Position locking only applies to the floating mode.

### Controller customisation

Ten styles are included: Rounded square, Classic circle, Octagon, Bevelled hex, Shield, Arcade square, Wide controller, Tall controller, Compact square and Large controller.

| Setting | Range | Default |
| --- | --- | --- |
| D-pad panel style | 10 designs | Rounded square |
| D-pad panel size | 60–100% | 100% |
| D-pad panel opacity | 10–100% | 100% |
| Lock D-pad position | On / Off | On |

Untick Show touch D-pad to hide the controller and its mode, lock, style, size, opacity, values and instructions. Re-enabling it restores your previous selections.

The controller does not generate key-repeat timers, follow routes or collect items for you. Use the native game controls if you have concerns about direct-input shortcuts.

## Combination chest helper

The combination chest helper appears automatically when a supported combination chest is opened. It uses the visible result of your own unlock attempts.

### How to use

1. Read NorthStar's suggested three distinct digits.
2. Set the numbers on Torn's combination chest manually.
3. Press Torn's Unlock button yourself.
4. Check the resulting row in the NorthStar helper.
5. Continue using the next suggestion or choose your own digits.

The discovery suggestions use digits 1–9 without repetition, avoiding previously attempted digits where possible. NorthStar records what you actually submitted, even if it differs from the recommendation.

| Result colour | Meaning |
| --- | --- |
| Green | Correct digit in the correct position. |
| Orange | Correct digit in the wrong position. |
| Red | Digit is not part of the combination. |

The solver considers the 504 possible combinations of three distinct digits. Once all three correct digits have been identified or the discovery phase ends, NorthStar filters possible codes according to confirmed feedback. A single remaining candidate is displayed as a code; multiple remaining candidates are possible rather than guaranteed answers.

### Refresh and check history

The **Refresh** button rereads the currently displayed native feedback, updates the appropriate existing check and recalculates the suggestions. It does not submit a code or consume an unlock attempt.

Temporarily unreadable conditions are retried while the relevant result is displayed. The helper retains known digits and colours, avoids inventing results and can suggest unused numbers after an attempt has been consumed. If Torn no longer exposes a result, recovery may not be possible.

Unfinished chest checks are stored locally with available account, map, location and chest identity information. Returning to a matching chest, or refreshing the page in the same tab, can restore those checks when its remaining-attempt count agrees.

Completed and exhausted chests are cleared from unfinished history. A newly spawned chest with all four attempts available starts a new record, even at a previously used location. If chest identity cannot be confirmed, the helper avoids merging unrelated histories.

The helper is advisory. Depending on the clues and available attempts, more than one valid code may remain.

## Minigame helpers

Enable the individual helper under **Settings → Map & controls → Mini-game helpers** and start the corresponding game normally.

### Word Fixer

Word Fixer reads the visible scrambled letters, matches the built-in dictionary and shows possible word cards beside the helper heading.

- Repeated letters and supported multiword phrases are recognised.
- The suggested cards remain stable while you click, hold and drag Torn's letters.
- The next suggestion updates when the next visible puzzle is recognised.
- An unrecognised puzzle displays Unknown word instead of retaining a previous answer.

Drag the native tiles into their correct positions yourself.

### Hangman

Hangman uses the displayed answer length, revealed letter positions and confirmed wrong guesses to filter its built-in vocabulary.

A correctly guessed letter must occur in the exact revealed positions and number of occurrences. Incorrect letters eliminate words containing them.

The inline panel shows matching word or phrase cards and up to five suggested letters with estimated percentages. The percentage indicates the proportion of remaining candidates containing that unguessed letter. It is not a guarantee of the answer.

The helper updates as correct and incorrect guesses are confirmed, and retains recognised clues during temporary layout or scrolling changes. Guess the letters manually.

### Typocalypse

Typocalypse displays one currently visible word card at a time. Additional eligible words wait in sequence.

Tap or click the word card to enter that one word into Torn's own visible textbox. The next eligible visible word takes its place in the same inline row.

Each word requires a separate deliberate action. The helper does not automatically type or submit words, and does not offer hidden or clipped words. When no suitable word is visible, the row shows a waiting state.

### Garland Assemble

The guide uses the visible board's tiles, rotations and entrance/exit positions. Follow the green-highlighted location and rotate the indicated tile yourself.

If the board or artwork cannot be recognised reliably, the guide pauses. It does not rotate or complete the puzzle for you.

### Santa Claws

Recognised cat and dog targets receive a blue highlight. After you click a target it turns green. As new targets appear, the helper updates its visible guidance.

Click the targets yourself. Unrecognised images may not be highlighted.

### Christmas Wreath and Snowball Shooter

The following appearance options reduce supported decorative obstructions:

- **Make wreath decoration transparent:** Makes the supported wreath decoration fully transparent.
- **Make Snowball Shooter visuals transparent:** Makes supported moving Santa decoration images fully transparent.

Native game elements and manual controls remain in place. These appearance options do not solve the games.

## Daily checklist

The checklist appears below Your NorthStar while eligible daily tasks are incomplete. It requires an accepted API key saved for the active Torn account and the Show daily checklist setting enabled.

The checklist tracks:

- Five distinct eligible minigames, displayed as progress out of five.
- Pick a Present.
- Spin the Wheel.
- Santa's daily gifts.

Confirmed native activity and recognised daily logs update the checklist. Completed tasks disappear. Once all tasks are complete, the panel hides until the next Torn day, based on TCT (UTC).

Use the small refresh icon on the right of the checklist if a completed task has not disappeared. It checks the current day's activity using your saved key, subject to existing scan locks and rate limits. It does not reset your reward ledger or change the selected inventory year.

**Daily checklist log diagnostics** is available inside Inventory → Optional API | Recommended.

## Inventory and rewards

Inventory is a history of rewards earned during Christmas Town, not a live copy of your current Torn item inventory. Items used, sold or transferred after collection still count as earned rewards.

### Reward tracking

NorthStar can record supported confirmations for mystery gifts, combination/gold/silver/bronze chests, keys, Santa gifts, minigame rewards, coupon exchanges and Christmas Bucks purchases. Seeing an item or its ring alone does not count as collecting it.

Reward records are reconciled by their available identifiers and quantities to avoid counting duplicate confirmations. Unsupported or ambiguous messages may be missed; optional activity-log syncing can recover supported historical rewards.

### Inventory summary

| Card | Description |
| --- | --- |
| Item spawn bonus | Known live ornament spawn bonus. |
| Walking speed bonus | Known live ornament walking bonus. |
| Reward items | Total named reward items earned in the selected event year. |
| Chests | Confirmed chest totals by supported type. |
| Keys | Confirmed key totals by supported type. |
| Market Value | Estimated combined market value of priced rewards. |
| Average Item Value | Quantity-weighted average of priced reward items. |
| Christmas Bucks spent | Recorded spending during the selected event. |
| Current Christmas Bucks | Current balance when visible in Torn. |
| Current Exchange Coupons | Current balance when visible in Torn. |

Select **Event year (TCT)** to view a historical event. Live balances and bonuses refer to the active game rather than a historical year.

### Items found

Expand **Items found** to view the item cards, which include artwork where available, names, known Torn item IDs, earned quantities, unit market prices and total estimated values.

Sort by Total value, Quantity, Market value or Name. Click a known item ID to open its Torn Item Market page.

### Ornaments

Expand **Ornaments** to view recognised owned ornaments, their images, names or IDs and any displayed item-spawn or walking-speed bonuses. Ornaments are tracked separately from market-valued reward items.

### Export Inventory HTML

Select **Export Inventory HTML** to download a read-only report of the selected event's displayed figures, item cards and ornaments. The report includes cached artwork when available, and excludes the API key section and account details.

It is a report, not an importable backup. It does not change your inventory or initiate a scan.

## Optional API and syncing

NorthStar's compass, ring highlights, D-pad and minigame help do not require an API key. Live reward tracking also works without one.

An optional accepted Torn API key allows NorthStar to reconcile your earned rewards, recover supported missing log records, refresh official market values and update the daily checklist.

### Create and save a key

1. Open **Inventory → Optional API | Recommended**.
2. Select **Create custom API key** to open Torn's key creation page.
3. Review the requested permissions: **User → Log**, restricted to Christmas Town activity (category 210), and **Torn → Items** for public item information.
4. Create the key in Torn and copy it into the NorthStar key field.
5. Select **Save Key**.

A full-access key is not required. NorthStar verifies key ownership and permissions for the active account. Never share your key in screenshots or diagnostics.

### Sync schedule

| Trigger | Behaviour |
| --- | --- |
| Open Inventory | Display saved records and cached values; no API scan is started by opening the panel. |
| Change event year | Display locally saved records for that year; no API scan is started. |
| Confirmed reward collected | Queue a recent log check covering the last 10 minutes. |
| Every six hours | Smart Rescan the current event when Christmas Town is visible and syncing is due. |
| Rescan | Manually request a Smart Rescan for the selected event year. |
| Full Rescan | Manually verify the entire selected event window. |
| Save a new accepted key | Request an initial full reconciliation. |

The Rescan button is on the right side of the Optional API header, so it can be used without expanding the dropdown. Full Rescan is inside the expanded API section.

### Smart Rescan

Once a verified event cache exists, Smart Rescan requests the gap since the last verified event coverage, with a ten-minute overlap. It combines the results with the saved cache and deduplicates official log identifiers.

This reduces repeated pagination of previously verified records. A missing or invalid cache requires a full scan. A Full Rescan is also useful for checking older corrections outside the overlap.

### Scan coverage and safety

The configured event-log window runs from **December 19 at 09:00 TCT to December 31 at 17:00 TCT**, or the current time if the event is still in progress.

Logs are requested from Torn's official Christmas Town category in pages of up to 100 records. Requests are paced, queued and rate-limited. Incomplete scans retain the existing verified history rather than replacing it with partial information.

The scheduler coalesces overlapping requests and defers work when Christmas Town is hidden. A queued, busy or cooldown status does not necessarily indicate an error; allow the active scan or rate limit to finish.

### Forget Key

Select **Forget Key** to remove the locally saved API key and stop API syncing. Your existing inventory, preferences, live reward tracking and cached official prices remain available.

## Market values and item artwork

### Official market prices

With an accepted key, NorthStar retrieves Torn's official item market values using item IDs where available, with catalog lookups when needed. Price updates have a separate cache and request schedule from reward logs.

Without a key, cached official values remain available. Items without a usable price are marked **Unpriced**, rather than assigned an estimated value.

The Market Value card sums the estimated values of priced items. The Average Item Value card uses the quantities of priced items only. These amounts are based on Torn's reported market values and are not guaranteed sale prices.

### Item artwork

NorthStar displays available Torn item artwork using known item IDs. Opening Inventory or Items found manually can load missing images from Torn's native image addresses. A separate artwork API key or artwork-specific API request is not required.

Decoded images are cached locally where supported. Reopen the Inventory or Items found dropdown if images are missing after new rewards have been reconciled. Unknown IDs or unavailable artwork may show a placeholder.

Ornament images are based on available native owned-item information.

## Panel appearance and Help

Open **Settings → Colours → Panel appearance** to configure inline panels and the floating controller/compass independently.

NorthStar includes 30 built-in presets, including Torn dark, Evergreen, Arctic blue, Midnight violet, Black and gold, Christmas lights and High contrast.

- Select **Match inline theme** to keep the floating appearance consistent.
- Select **Custom colours** to customise panel, card, button, field, border, text and accent roles as applicable.
- **Reset panel themes** restores Torn dark for inline panels and Match inline theme for the floating appearance.

Theme changes do not replace saved item highlight colours or alert sounds.

The **Help** tab contains four independent, initially collapsed topics: Compass & colours, Inventory & market values, Minigame & chest helpers, and Daily checklist. Expand the relevant topic to read its explanation. Help is informational and does not modify preferences or initiate requests.

## Saved data and privacy

NorthStar stores preferences in the local browser or PDA WebView. Reward history is separated by the authenticated Torn account. A supported local database stores reward records, with browser storage used where necessary.

Saved information includes colours, item filters, sounds, compass artwork, themes, control settings, inventory records, recognized ornaments, cached prices and unfinished chest history.

The optional API key is stored locally, unencrypted, for the active account and is sent only to Torn's official API. Avoid saving a key on a shared device. NorthStar does not provide cloud sync. Clearing site data, resetting the app or using a new device may remove local settings and history.

An accepted API key can rebuild supported event rewards on a new device through log reconciliation. Other preferences must be configured on that device.

## Manual gameplay and network behaviour

NorthStar is designed to assist manual gameplay using loaded map items, visible puzzle clues and supported feedback from your own game actions.

- You decide where to move, which items to collect, which codes to attempt and how to play each game.
- No hidden or unloaded map data is requested, and native map movement, collisions and loading behaviour remain under Torn's control.
- Combination chest suggestions use confirmed clues, not undisclosed answers.
- The D-pad forwards held directional input from your deliberate touch or mouse press. Typocalypse forwards one currently visible word per deliberate card press.
- Network activity is limited to the public NorthStar version check, optional official API reads and user-initiated loading of missing native artwork. Existing request limits, page-activity checks and backoff are enforced.

Use NorthStar in accordance with Torn's current [scripting rules](https://www.torn.com/forums.php?a=0&b=0&f=67&p=threads&t=16037108) and [API terms](https://www.torn.com/api.html). NorthStar is not an official Torn product or a claim of staff approval. Direct-input shortcuts and native artwork loading have not been independently confirmed as approved by Torn staff; use native controls and seek staff clarification if unsure.

The same userscript supports PC and PDA, but compatibility can depend on the device, browser and current game markup.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| NorthStar panel missing | Verify the installed version and that NorthStar is enabled; reload Christmas Town and interact with the active page. |
| Searching logo remains visible | Check Show compass and enabled item types. No eligible loaded target may be available. |
| Compass points past a nearer chest | This is expected when an eligible gift, key or combination chest is loaded. |
| Rings or glow missing | Check Show rings, individual item filters, glow enablement and intensity. |
| Sound unavailable | Check alert enablement, volume, page interaction and media permissions. |
| D-pad settings are missing | Open D-Pad Settings and tick Show touch D-pad to reveal the dependent controls. |
| Floating D-pad cannot be moved | Untick Lock D-pad position and drag its outer frame. Inline mode is not draggable. |
| Chest colours or suggestions are delayed | Press Refresh while the native result is still visible. Compare any suggested code with the actual result before attempting it. |
| Unfinished chest checks not restored | Verify that the same map/chest is open with the matching remaining-attempt count. Recovery needs reliable local identity or same-tab state. |
| Minigame hints missing | Enable the appropriate helper, start the game normally and keep its supported visible clue available. |
| Daily checklist not showing | Save an accepted key, enable the checklist and check whether all tasks have been completed. |
| Inventory does not update | Ensure the active account is detected, allow pending sync to finish or use Rescan. Full Rescan verifies the entire selected event. |
| Sync queued or paused | Keep Christmas Town visible and allow the current scan, browser lock, API cooldown or queued retry to finish. |
| Item price shows Unpriced | An accepted key and usable official item data are needed for a fresh price. |
| Item image is missing | Reopen Inventory or Items found to load available artwork. |
| Settings not retained | Check browser/PDA local storage and site-data settings. |

### Reporting an issue

Include the NorthStar version displayed in the panel, the platform and browser/app version, the affected feature, reproducible steps and a screenshot if appropriate.

Compatibility diagnostics are available under **Settings → Map & controls → Compatibility diagnostics**. Review diagnostic information before sharing it. Never post API keys, login details or private account information.

## Version 2.3.9

This release includes:

- Automatic hiding and restoration of dependent D-pad settings.
- Compass priority for gifts, all key types and combination chests over ordinary chests.
- Independently collapsible Map & controls and Help sections, closed by default.
- Preservation of saved preferences, native movement, highlight rings, combination chest history, minigame helpers and inventory syncing.

All 40 offline regression suites passed, including PC/PDA startup and source-compatibility fixtures. Live testing on physical devices and Torn's active event remains separate from these automated checks.

---

**Christmas Town NorthStar — developed by Evil_Panda_420**

License and copyright notices included with the distribution remain applicable.
