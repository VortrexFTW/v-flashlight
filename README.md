# v-flashlight
## Flashlight beams for peds, turned on and off with element data

**Note: Only works in games with `game.createLight` (Mafia Connected for now). On other games it does nothing, so it's safe to run on any server.**

### Instructions
* Put the `v-flashlight` resource into your server `resources` folder
* Add the `v-flashlight` resource to your server config and start the server
* Turn a ped's flashlight on by setting the `v.flashlight` element data on it with sync enabled, e.g. `ped.setData("v.flashlight", true, true);`
* Turn it off by removing the data, e.g. `ped.removeData("v.flashlight");`

### Usage
* The data value can be `true` for the default colour, or an ARGB colour number to use a different colour for that ped
* The beam follows the ped's aim pose (already synced by the game), or the way the ped is facing when it isn't aiming. Nothing extra is sent over the network.

### Exports (client)
* `setEnabled(state)` = turn all flashlights on or off for this client
* `isEnabled()` = whether flashlights are enabled for this client

### Config
*Configuration is in the `config` object at the top of `client.js`.*
* enabled = (Bool) whether flashlights are shown at all
* dataKey = (String) the element data name that turns a ped's flashlight on
* colour = (Number) default ARGB light colour
* power, nearRange, farRange = (Number) light strength and range
* innerCone, outerCone = (Number) beam cone angles, in degrees
* boneName = (String) the bone the beam starts from (falls back to the neck, then the ped position raised by `fallbackHeight`)
* forwardOffset = (Number) moves the beam start forward so it doesn't light up the ped itself
* useAimPose = (Bool) whether the beam follows the ped's aim. If false (or not aiming), it uses the ped's heading tilted by `headingPitch` degrees
* maxDistance = (Number) peds further than this from the camera don't get a light
