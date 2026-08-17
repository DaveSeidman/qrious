# QRious

QRious is a QR-code maze: the player traces a path through a real QR code, and the code only becomes scannable when the correct route is completed.

The maze carves two-module-wide corridors through a real version 7 QR code. The user enters from the left and traces a route to one of three exits on the right. All three finder eyes and the center alignment marker are visible from the start, and the maze route avoids the center marker instead of restyling it. Pale corridor and edge-guide blocks make the walls and pathways legible while staying visually light enough to read as white. Drawn path modules are full-size voxels in their canonical positions: dark QR modules use a dark red foreground over 75% opacity, and canonical light modules get a bright under-50% opacity highlight so the player's path remains readable without becoming QR data.

Only the gold-starred exit wins. Twenty-four ordinary data modules are withheld until that final exit is reached, so all finder eyes and alignment markers remain visible while incomplete and decoy routes stay undecodable. The solved image is intentionally imperfect and relies on QR error correction level H; it is not swapped for a clean QR after completion.

## Run

```bash
npm install
npm run dev
```

## Set The URL

The encoded URL is defined in `src/qr/fixedExperiment.js`:

```js
export const PAYLOAD = 'https://example.com'
```

After changing it, run:

```bash
npm run verify
npm run build
```

The maze is generated around the QR matrix, so a new URL can change whether a route decodes cleanly or too early. If verification fails, try changing the default `seed` or `maskPattern` in `createFixedExperiment` until `npm run verify` passes.

## Verify

```bash
npm run verify
```

The verification uses `jsQR` on the exact matrices displayed by the app:

- canonical QR: decodes to the configured payload;
- base maze with all finder eyes visible: does not decode;
- solved maze with drawn path voxels: decodes to the configured payload;
- every proper prefix of the winning route remains undecodable;
- both decoy-exit routes remain undecodable;
- 52 solved modules intentionally differ from the canonical QR, demonstrating the use of level-H error correction.

The correct left-to-right route is a deliberately circuitous 169 steps. Pressing `C` completes the route for development testing.

Decoder verification rasterizes the same full-size dark-red voxels and bright light-module highlights that the SVG displays. The visible base state does not decode; the visible solved state decodes to the configured payload.

Pointer movement is route-interpolated with a five-cell bridge limit: skipped browser pointer events are bridged across the maze graph, nearby movement snaps only within the active corridor, and dragging backward can remove several accepted cells at once. Switching direction at a junction automatically rewinds to the shared corner before entering the new branch, even when no pointer event lands exactly on that corner. A persistent bullseye marks the last accepted drag position until the maze is solved.

After pointer-up or pointer cancellation, drawing can resume from the cursor or any previously accepted point on the current stroke. Resuming from an earlier point truncates the later branch so the user can choose a different route.
