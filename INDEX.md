# v-flashlight — File & Symbol Index

Total JS lines: 974 across 2 files.

## Source Files

| File | Side | Lines | Symbols / Map |
| --- | --- | ---: | --- |
| `client.js` | client | 891 | Flashlight beams for peds, turned on and off with the server exports (see server.js). |
| `server.js` | server | 83 | Server half of v-flashlight. Turns ped flashlights on and off for everybody with exports. |

## Symbol & Line-Range Maps

### client.js

- Side: `client` | Lines: 891
- Top globals: `config` (L22), `lights` (L150), `lightSizes` (L151), `beams` (L152), `spots` (L153), `looks` (L154), `blindTarget` (L155), `blindAmount` (L156), `blindColour` (L157), `lastSentLook` (L158), `lastSentLookTime` (L159), `sentLookCount` (L160), `sendLookStatus` (L161), `receivedLooks` (L162), `beamSources` (L163), `flashlightPeds` (L164), `yUp` (L165), `lightsSupported` (L168)
- Events: `OnProcess` (L172), `OnProcess` (L476), `OnProcess` (L566), `OnDrawnHUD` (L575), `OnElementDestroy` (L624), `OnRenderEffects` (L663)
- Net handlers: `v.flashlight.look` (L634)
- Exports: `setEnabled` (L846), `isEnabled` (L862), `setDebugEnabled` (L869), `getBeams` (L880)

#### Functions

| Function | Lines |
| --- | --- |
| `getCameraPosition()` | L414-L423 |
| `getFlashlightPosition(ped)` | L428-L450 |
| `getLocalLook(position, cameraPosition)` | L455-L469 |
| `getBlindStrength(position, direction, size)` | L516-L560 |
| `formatPitch(y)` | L773-L775 |
| `getDebugText()` | L779-L808 |
