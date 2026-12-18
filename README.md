# v-flashlight
## Flashlight beams for peds, turned on and off with exports

**Note: Only works in games with `game.createLight` (Mafia Connected for now). On other games it does nothing, so it's safe to run on any server.**

### Instructions
* Put the `v-flashlight` resource into your server `resources` folder
* Add the `v-flashlight` resource to your server config and start the server
* Turn a ped's flashlight on from another server script with `findResourceByName("v-flashlight").exports.setPedFlashlight(ped, true);`
* Turn it off with `findResourceByName("v-flashlight").exports.setPedFlashlight(ped, false);`

### Usage
* The state can be `true` for the default colour, or an ARGB colour number to use a different colour for that ped
* An optional third argument picks the beam size: `setPedFlashlight(ped, true, "large")`. The sizes are `small` (default) and `large`
* The beam points wherever the player's camera is looking, and that direction is synced to nearby players while their flashlight is on. Other peds use their aim while aiming, or the way they're facing.

### Exports (server)
* `setPedFlashlight(ped, state, size)` = turn a ped's flashlight on or off for everybody
* `isPedFlashlightEnabled(ped)` = whether a ped's flashlight is on

### Exports (client)
* `setEnabled(state)` = turn all flashlights on or off for this client
* `isEnabled()` = whether flashlights are enabled for this client

### Config
*Configuration is in the `config` object at the top of `client.js`.*
* enabled = (Bool) whether flashlights are shown at all
* dataKey = (String) the element data name used to sync flashlights (has to match the one in `server.js`)
* sizeKey = (String) the element data name used to sync the beam size (has to match the one in `server.js`)
* defaultSize = (String) the size used when none is set
* sizes = (Object) the beam sizes by name. Each has its own power, farRange, innerCone, beamLength, beamStartRadius, beamEndRadius, spotRange, spotAngle and spotMinRadius
* colour = (Number) default ARGB light colour
* power = (Number, per size) light strength
* nearRange, farRange = (Number, farRange is per size) light range
* innerCone, outerCone = (Number, innerCone is per size) beam cone angles, in degrees
* beamEnabled = (Bool) whether the see-through beam is drawn in the air (the light itself only shows on surfaces)
* beamLength, beamStartRadius, beamEndRadius, beamAlpha, beamLayers, beamSegments, beamMaxDistance = (Number) size, strength and detail of the visible beam
* spotEnabled = (Bool) whether a see-through spot is drawn where the beam hits something (the light alone jumps on big flat walls)
* spotRange, spotAngle, spotMinRadius, spotMaxStretch, spotAlpha, spotRings, spotSegments, spotOffset, spotProbeDistance = (Number) reach, size, strength and detail of the spot
* boneName = (String) the bone the beam starts from (falls back to the neck, then the ped position raised by `fallbackHeight`)
* forwardOffset = (Number) moves the beam start forward so it doesn't light up the ped itself
* followCamera = (Bool) whether players' beams follow their camera. If false, nothing extra is sent over the network
* lookDistance, lookSendInterval, lookSendAngle, lookResendInterval, lookTimeout, lookSmoothing = (Number) how the camera look is aimed, sent and smoothed
* useAimPose = (Bool) whether the beam follows the ped's aim. If false (or not aiming), it uses the ped's heading tilted by `headingPitch` degrees
* maxDistance = (Number) peds further than this from the camera don't get a light
