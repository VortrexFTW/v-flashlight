# v-flashlight — File & Symbol Index

Total JS lines: 806 across 2 files.

## Source Files

| File | Side | Lines | Symbols / Map |
| --- | --- | ---: | --- |
| `client.js` | client | 723 | Flashlight beams for peds, turned on and off with the server exports (see server.js). |
| `server.js` | server | 83 | Server half of v-flashlight. Turns ped flashlights on and off for everybody with exports. |

## Symbol & Line-Range Maps

### client.js

- Side: `client` | Lines: 723
- Top globals: `config` (L22), `lights` (L145), `lightSizes` (L146), `beams` (L147), `spots` (L148), `looks` (L149), `blindTarget` (L150), `blindAmount` (L151), `blindColour` (L152), `lastSentLook` (L153), `lastSentLookTime` (L154), `flashlightPeds` (L155), `yUp` (L156), `lightsSupported` (L159)
- Events: `OnProcess` (L163), `OnProcess` (L496), `OnDrawnHUD` (L505), `OnElementDestroy` (L554), `OnRenderEffects` (L584)
- Net handlers: `v.flashlight.look` (L564)
- Exports: `setEnabled` (L703), `isEnabled` (L719)

#### Functions

| Function | Lines |
| --- | --- |
| `getBlindStrength(position, direction, size)` | L446-L490 |
