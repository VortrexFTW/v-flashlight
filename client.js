/**
 * @file client.js — Flashlight beams for peds, turned on and off with the server exports (see server.js).
 * @side client
 */

"use strict";

// ===========================================================================

// Flashlight beams for peds, turned on and off with the server exports (see server.js).
//
// A ped's flashlight is on while it has the element data in config.dataKey (true, or a colour number to
// override config.colour). The setPedFlashlight server export sets and removes it.
// The beam points wherever the player's camera is looking. Each player with their flashlight on sends that direction
// to the players near them (see server.js). Peds without one use their aim pose while aiming, or their heading.
//
// Only works in games with game.createLight (MafiaC for now). Everywhere else it does nothing, so the
// resource can run on any server.

// ===========================================================================

let config = {
	enabled: true,
	dataKey: "v.flashlight",
	sizeKey: "v.flashlight.size",

	// Beam sizes, picked with the third argument of the setPedFlashlight server export. Add more by name if needed.
	// power, farRange and innerCone are for the light, the rest is described with the visible beam and spot below.
	defaultSize: "small", // Used when no size (or an unknown one) is set
	sizes: {
		small: {
			power: 1.5,
			farRange: 30.0,
			innerCone: 5.0,
			beamLength: 8.0,
			beamStartRadius: 0.04,
			beamEndRadius: 1.6,
			spotRange: 30.0, // No spot on things further than this. It fades out towards it
			spotAngle: 11.0, // Degrees from the middle of the beam to the edge of the spot
			spotMinRadius: 0.15,
			blindStrength: 0.75, // How white the screen gets when this is pointed right at you, up close (0-1)
			blindRange: 20.0, // Can't blind anyone further than this. It gets weaker towards it
		},
		large: {
			power: 2.0,
			farRange: 45.0,
			innerCone: 8.0,
			beamLength: 13.0,
			beamStartRadius: 0.07,
			beamEndRadius: 3.4,
			spotRange: 45.0,
			spotAngle: 15.0,
			spotMinRadius: 0.25,
			blindStrength: 0.97,
			blindRange: 35.0,
		},
	},

	// Light (see LIGHT_* defines). Cone angles are in degrees.
	// Lighting is per vertex, so on big flat walls it jumps when a corner enters or leaves the cone. The low power and wide
	// outer cone keep that gentle, and the spot below is what shows where the beam hits.
	lightType: (typeof LIGHT_SPOT != "undefined") ? LIGHT_SPOT : 2,
	colour: 0xFFFFF4E0, // ARGB, warm white
	nearRange: 0.0,
	outerCone: 90.0,

	// Visible beam. The light above only shows on surfaces it hits, so this draws a see-through cone in the air as well.
	// It's made of beamLayers cones inside each other, which makes the middle brighter than the edges.
	beamEnabled: true,
	beamAlpha: 14, // Of each layer at the flashlight (0-255). Fades to nothing at the far end
	beamLayers: 3,
	beamSegments: 12, // Sides of each cone
	beamMaxDistance: 50.0, // Beams further than this from the camera aren't drawn

	// Spot drawn where the beam hits something. It's a see-through disc that's brightest in the middle.
	spotEnabled: true,
	spotMaxStretch: 4.0, // How many times longer the spot can get when the beam hits at a shallow angle
	spotAlpha: 110, // In the middle, close up (0-255)
	spotRings: 4, // More is a smoother fade from the middle to the edge
	spotSegments: 24, // Sides of the disc
	spotOffset: 0.03, // Lifts it off the surface so they don't flicker through each other
	spotProbeDistance: 0.05, // How far apart the surface is tested to get its angle

	// Blinding. The local player's whole screen goes bright while another ped's flashlight is pointed at their ped, whichever way
	// their camera is looking. How strong and how far is set per size above (blindStrength and blindRange), and the beam is as
	// wide as the size's spotAngle. Walls block it, peds and vehicles don't.
	blindEnabled: true,
	blindBodyRadius: 0.4, // The beam counts as right on the ped when it passes this close to their neck
	blindDistanceFalloff: 2.0, // Higher stays strong for longer, then drops off faster near blindRange
	blindAngleFalloff: 2.0, // Same, from the middle of the beam to its edge
	blindWhiteness: 0.6, // 0 is the flashlight's own colour, 1 is pure white
	blindFadeIn: 14.0, // How fast the screen gets bright (higher is faster)
	blindFadeOut: 2.5, // How fast the player's eyes recover (higher is faster)

	// Where the beam starts. The bone is tried first, then the neck, then the ped position raised by fallbackHeight.
	boneName: "r_hand",
	fallbackHeight: 1.2,
	forwardOffset: 0.25, // Moves the start this far along the beam, so it doesn't light up the ped itself

	// Camera look. The local player's beam points at what's lookDistance in front of the camera, so it lines up with the
	// middle of the screen. Other players get the direction every lookSendInterval milliseconds if it turned at least
	// lookSendAngle degrees, or every lookResendInterval anyway (for players who just came near).
	followCamera: true,
	lookDistance: 20.0,
	lookSendInterval: 100,
	lookSendAngle: 1.0,
	lookResendInterval: 1000,
	lookTimeout: 3000, // Other players' beams go back to their heading after this long without an update
	lookSmoothing: 12.0, // How fast other players' beams catch up to the last update (higher is faster)

	// Direction without a camera look. The aim pose is the world position the ped is looking at. It's synced by the game mod, so it costs no
	// extra network use. The game only keeps it up to date while the ped is aiming, an old one can be anywhere on the map.
	// So when the ped isn't aiming (or the pose is closer than poseMinDistance, or more than poseMaxAngle degrees away from
	// where the ped is facing) the beam points the way the ped is facing, tilted by headingPitch degrees.
	useAimPose: true,
	poseMinDistance: 0.5,
	poseMaxAngle: 60.0,
	headingPitch: -10.0,

	// Writes the camera look sync to the client's log, for finding out why a beam points the wrong way (also the setDebugEnabled export).
	// Shows what this client sends, what it gets from other players, and what each beam's direction comes from.
	debugEnabled: true,
	debugLogInterval: 100, // How often (ms). Nothing is written while no flashlight is on nearby

	maxDistance: 100.0, // Peds further than this from the camera don't get a light
	scanInterval: 250, // How often (ms) to look for peds with a flashlight on, instead of checking every ped every frame
	yUpGames: [10, 11, 12, 13], // Game IDs that use Y as the up axis (Mafia), the others use Z (GTA)
	powerScale: 1.0, // Multiplies the power of every size

	// Per game ID, replaces the settings above in that game. Any setting can go in here.
	gameSettings: {
		// Mafia 1 (1930s): dimmer, yellower light, like the weak incandescent bulbs of the time
		10: {
			colour: 0xFFFFD58A, // ARGB, warm yellow
			powerScale: 0.75,
			beamAlpha: 11,
			spotAlpha: 85,
		},
	},
};

// IMPORTANT: Applies the current game's own settings over the defaults. Without this, gameSettings does nothing and Mafia 1 gets the
// bright white modern beam.
if (typeof config.gameSettings[game.game] == "object") {
	Object.assign(config, config.gameSettings[game.game]);
}

// ===========================================================================

let lights = {}; // Ped ID -> light
let lightSizes = {}; // Ped ID -> the config.sizes entry its light was last set up with
let beams = {}; // Ped ID -> { position, direction, colour, size } of the visible beam
let spots = {}; // Ped ID -> { position, direction, normal, distance, colour, size } of where the beam hits
let looks = {}; // Ped ID -> { target, current, time } of other players' camera looks
let blindTarget = 0.0; // How blinded the local player should be this frame (0-1)
let blindAmount = 0.0; // How blinded they are now. Fades towards blindTarget
let blindColour = 0xFFFFFF; // RGB of the flashlight that blinds them the most
let lastSentLook = null;
let lastSentLookTime = 0;
let sentLookCount = 0; // For the debug log, same for the ones below
let sendLookStatus = "flashlight off"; // Why the local player's look is or isn't being sent
let receivedLooks = {}; // Ped ID -> { count, time, y, status } of the looks that came in, only kept while debugEnabled is on
let beamSources = {}; // Ped ID -> { source, y } of what each beam's direction came from this frame
let flashlightPeds = []; // Peds that had a flashlight on at the last scan
let yUp = (config.yUpGames.indexOf(game.game) != -1);
// IMPORTANT: Only Mafia Connected can create lights. Without this check, the resource fails with errors every frame on GTA
// Connected.
let lightsSupported = (typeof game.createLight == "function");

// ===========================================================================

addEventHandler("OnProcess", function (event, deltaTime) {
	beams = {};
	spots = {};
	beamSources = {};
	blindTarget = 0.0;
	if (!config.enabled || !lightsSupported || localPlayer == null) {
		return;
	}

	// Nothing to light and no lights left to remove
	// IMPORTANT: Skips all the work when nobody nearby has a flashlight on. Without this, players pay for the calculations below
	// every frame for nothing.
	if (flashlightPeds.length == 0) {
		let hasLights = false;
		for (let pedId in lights) {
			hasLights = true;
			break;
		}

		if (!hasLights) {
			return;
		}
	}

	let cameraPosition = getCameraPosition();
	let peds = flashlightPeds;
	let strongestBlind = 0.0;

	let seenPedIds = {};
	peds.forEach(ped => {
		let value = ped.getData(config.dataKey);
		if (value == null || value === false || value === 0) {
			return;
		}

		let size = config.sizes[ped.getData(config.sizeKey)] || config.sizes[config.defaultSize];

		let position = getFlashlightPosition(ped);

		if (position.distance(cameraPosition) > config.maxDistance) {
			return;
		}

		let direction = null;
		let source = "heading (fallback)";
		if (config.followCamera && ped.id == localPlayer.id) {
			direction = getLocalLook(position, cameraPosition);
			if (direction != null) {
				source = "own camera";
			}
		} else if (looks[ped.id] != null) {
			let look = looks[ped.id];
			if (Date.now() - look.time > config.lookTimeout) {
				delete looks[ped.id];
			} else {
				let step = Math.min(1.0, config.lookSmoothing * deltaTime);
				let x = look.current.x + ((look.target.x - look.current.x) * step);
				let y = look.current.y + ((look.target.y - look.current.y) * step);
				let z = look.current.z + ((look.target.z - look.current.z) * step);
				let length = Math.sqrt((x * x) + (y * y) + (z * z));
				look.current = (length > 0.0001) ? new Vec3(x / length, y / length, z / length) : look.target;
				direction = look.current;
				source = "synced look";
			}
		}

		if (direction == null && config.useAimPose) {
			try {
				let pose = ped.pose;
				if (ped.aiming && pose != null && (pose.x != 0.0 || pose.y != 0.0 || pose.z != 0.0)) {
					let x = pose.x - position.x;
					let y = pose.y - position.y;
					let z = pose.z - position.z;
					let length = Math.sqrt((x * x) + (y * y) + (z * z));

					// How far in front of the ped it is, compared to its horizontal distance
					let facing = (yUp) ? (x * Math.sin(ped.heading)) + (z * Math.cos(ped.heading)) : (y * Math.cos(ped.heading)) - (x * Math.sin(ped.heading));
					let flatLength = (yUp) ? Math.sqrt((x * x) + (z * z)) : Math.sqrt((x * x) + (y * y));
					if (length > config.poseMinDistance && facing >= flatLength * Math.cos(config.poseMaxAngle * (Math.PI / 180.0))) {
						direction = new Vec3(x / length, y / length, z / length);
						source = "aim pose (fallback)";
					}
				}
			} catch (error) {
				// Not spawned yet, or the game has no aim pose
			}
		}

		if (direction == null) {
			let heading = ped.heading;
			let pitch = config.headingPitch * (Math.PI / 180.0);
			if (yUp) {
				// Mafia: heading is atan2(x, z)
				direction = new Vec3(Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), Math.cos(heading) * Math.cos(pitch));
			} else {
				// GTA: forward is (-sin, cos) of the heading
				direction = new Vec3(-Math.sin(heading) * Math.cos(pitch), Math.cos(heading) * Math.cos(pitch), Math.sin(pitch));
			}
		}

		if (config.debugEnabled) {
			beamSources[ped.id] = { source: source, y: direction.y };
		}

		position = new Vec3(
			// IMPORTANT: Moves the light out of the hand. Without this, the ped holding it is lit up and blocks the beam.
			position.x + (direction.x * config.forwardOffset),
			position.y + (direction.y * config.forwardOffset),
			position.z + (direction.z * config.forwardOffset)
		);

		let light = lights[ped.id];
		if (light == null) {
			try {
				light = game.createLight(config.lightType, position);
				light.colour = (typeof value == "number" && value !== 1) ? value : config.colour;
				lights[ped.id] = light;
				delete lightSizes[ped.id];
			} catch (error) {
				console.warn(`[${thisResource.name}] Couldn't create a flashlight for ped ${ped.id}: ${error.message}`);
				return;
			}
		}

		// New light, or switched to a flashlight of another size
		if (lightSizes[ped.id] !== size) {
			light.power = size.power * config.powerScale;
			light.setRange(config.nearRange, size.farRange);
			light.setCone(size.innerCone, config.outerCone);
			lightSizes[ped.id] = size;
		}

		light.position = position;
		light.direction = direction;
		if (!light.enabled) {
			light.enabled = true;
		}

		if (config.beamEnabled && position.distance(cameraPosition) <= config.beamMaxDistance) {
			beams[ped.id] = { position: position, direction: direction, colour: (typeof value == "number" && value !== 1) ? value : config.colour, size: size };
		}

		if (config.spotEnabled && position.distance(cameraPosition) <= config.beamMaxDistance) {
			try {
				// Two axes across the beam, to test the surface next to the hit as well
				let flat = Math.sqrt((direction.x * direction.x) + (direction.z * direction.z));
				let ax = (flat > 0.01) ? direction.z / flat : 1.0;
				let az = (flat > 0.01) ? -direction.x / flat : 0.0;
				let bx = direction.y * az;
				let by = (direction.z * ax) - (direction.x * az);
				let bz = -direction.y * ax;

				let hits = [];
				for (let i = 0; i < 3; i++) {
					let x = position.x + ((i == 1) ? ax * config.spotProbeDistance : ((i == 2) ? bx * config.spotProbeDistance : 0.0));
					let y = position.y + ((i == 2) ? by * config.spotProbeDistance : 0.0);
					let z = position.z + ((i == 1) ? az * config.spotProbeDistance : ((i == 2) ? bz * config.spotProbeDistance : 0.0));
					let from = new Vec3(x, y, z);
					let hit = game.camera.getCollisionPosition(
						from,
						new Vec3(x + (direction.x * size.spotRange), y + (direction.y * size.spotRange), z + (direction.z * size.spotRange)),
						0.0
					);
					let distance = from.distance(hit);
					if (distance >= size.spotRange - 0.01) {
						break; // Nothing there
					}
					hits.push({ position: hit, distance: distance });
				}

				if (hits.length > 0) {
					// Straight at the beam, unless the hits next to it are on the same surface
					let normal = new Vec3(-direction.x, -direction.y, -direction.z);
					let maxStep = config.spotProbeDistance * config.spotMaxStretch * 4.0;
					if (
						hits.length == 3
						&& Math.abs(hits[1].distance - hits[0].distance) <= maxStep
						&& Math.abs(hits[2].distance - hits[0].distance) <= maxStep
					) {
						let ux = hits[1].position.x - hits[0].position.x;
						let uy = hits[1].position.y - hits[0].position.y;
						let uz = hits[1].position.z - hits[0].position.z;
						let vx = hits[2].position.x - hits[0].position.x;
						let vy = hits[2].position.y - hits[0].position.y;
						let vz = hits[2].position.z - hits[0].position.z;
						let nx = (uy * vz) - (uz * vy);
						let ny = (uz * vx) - (ux * vz);
						let nz = (ux * vy) - (uy * vx);
						let length = Math.sqrt((nx * nx) + (ny * ny) + (nz * nz));
						if (length > 0.000001) {
							// Facing the flashlight
							if ((nx * direction.x) + (ny * direction.y) + (nz * direction.z) > 0.0) {
								length = -length;
							}
							normal = new Vec3(nx / length, ny / length, nz / length);
						}
					}
					spots[ped.id] = {
						position: hits[0].position,
						direction: direction,
						normal: normal,
						distance: hits[0].distance,
						colour: (typeof value == "number" && value !== 1) ? value : config.colour,
						size: size,
					};
				}
			} catch (error) {
				// No collision test yet
			}
		}

		if (config.blindEnabled && ped.id != localPlayer.id) {
			let blind = getBlindStrength(position, direction, size);
			if (blind > 0.0) {
				// Several flashlights add up, but never to more than 1
				blindTarget = 1.0 - ((1.0 - blindTarget) * (1.0 - blind));
				if (blind > strongestBlind) {
					strongestBlind = blind;
					blindColour = ((typeof value == "number" && value !== 1) ? value : config.colour) & 0xFFFFFF;
				}
			}
		}

		seenPedIds[ped.id] = true;
	});

	// IMPORTANT: Destroys lights that aren't needed anymore. Without this, beams stay floating in the world after the flashlight is
	// off, and pile up until the game runs badly.
	// Peds that turned theirs off, went too far away or are gone
	for (let pedId in lights) {
		if (typeof seenPedIds[pedId] == "undefined") {
			destroyElement(lights[pedId]);
			delete lights[pedId];
			delete lightSizes[pedId];
			delete looks[pedId];
		}
	}
});

// ===========================================================================

// Where the game camera is, or the local player if there's no camera
function getCameraPosition() {
	try {
		if (typeof game.camera != "undefined") {
			return game.camera.framePosition;
		}
	} catch (error) {
		// No camera yet
	}
	return localPlayer.position;
}

// ===========================================================================

// Where a ped's beam starts, before forwardOffset
function getFlashlightPosition(ped) {
	let position = null;
	try {
		position = ped.getBonePosition(config.boneName);
	} catch (error) {
		// Not every game/ped has the bone
	}

	if (position == null) {
		try {
			position = ped.neckPosition;
		} catch (error) {
		}
	}

	if (position == null) {
		let pedPosition = ped.position;
		position = (yUp)
			? new Vec3(pedPosition.x, pedPosition.y + config.fallbackHeight, pedPosition.z)
			: new Vec3(pedPosition.x, pedPosition.y, pedPosition.z + config.fallbackHeight);
	}
	return position;
}

// ===========================================================================

// Direction from a position to what's lookDistance in front of the camera, or null if the game can't tell
function getLocalLook(position, cameraPosition) {
	try {
		let cameraDirection = game.camera.direction;
		let x = cameraPosition.x + (cameraDirection.x * config.lookDistance) - position.x;
		let y = cameraPosition.y + (cameraDirection.y * config.lookDistance) - position.y;
		let z = cameraPosition.z + (cameraDirection.z * config.lookDistance) - position.z;
		let length = Math.sqrt((x * x) + (y * y) + (z * z));
		if (length > 0.0001) {
			return new Vec3(x / length, y / length, z / length);
		}
	} catch (error) {
		// No camera yet, or the game doesn't have its direction
	}
	return null;
}

// ===========================================================================

// Tells the other players where the local player's flashlight points.
// IMPORTANT: Separate from the beams above, and doesn't check config.enabled or lightsSupported. Without this, a player who has
// flashlights hidden (or can't draw them) never sends their direction, and everybody else sees their beam stuck at one height.
addEventHandler("OnProcess", function (event, deltaTime) {
	if (!config.followCamera || localPlayer == null || !localPlayer.getData(config.dataKey)) {
		sendLookStatus = (config.followCamera) ? "flashlight off" : "followCamera is off";
		lastSentLook = null;
		return;
	}

	// IMPORTANT: Limits how often the direction is sent. Without this, it'd go to the server every frame, for every player with
	// a flashlight.
	let now = Date.now();
	if (now - lastSentLookTime < config.lookSendInterval) {
		return;
	}

	let direction = null;
	try {
		direction = getLocalLook(getFlashlightPosition(localPlayer), getCameraPosition());
	} catch (error) {
		// Not spawned yet
	}

	if (direction == null) {
		sendLookStatus = "NOT SENDING, no camera direction";
		return;
	}

	sendLookStatus = "sending";
	let turned = (lastSentLook == null)
		|| ((lastSentLook.x * direction.x) + (lastSentLook.y * direction.y) + (lastSentLook.z * direction.z) < Math.cos(config.lookSendAngle * (Math.PI / 180.0)));
	if (turned || now - lastSentLookTime >= config.lookResendInterval) {
		triggerNetworkEvent("v.flashlight.look", direction.x, direction.y, direction.z);
		lastSentLook = direction;
		lastSentLookTime = now;
		sentLookCount++;
	}
});

// ===========================================================================

// How much a beam blinds the local player (0-1). Uses where their ped is and not their camera, so looking away doesn't help
function getBlindStrength(position, direction, size) {
	let target = null;
	try {
		target = localPlayer.neckPosition;
	} catch (error) {
		// Not spawned yet
	}

	if (target == null) {
		let pedPosition = localPlayer.position;
		target = (yUp)
			? new Vec3(pedPosition.x, pedPosition.y + config.fallbackHeight, pedPosition.z)
			: new Vec3(pedPosition.x, pedPosition.y, pedPosition.z + config.fallbackHeight);
	}

	let distance = position.distance(target);
	if (distance >= size.blindRange) {
		return 0.0;
	}

	// How far along the beam the ped is, and how far away from the middle of it
	let along = ((target.x - position.x) * direction.x) + ((target.y - position.y) * direction.y) + ((target.z - position.z) * direction.z);
	if (along <= 0.0) {
		return 0.0; // Behind the flashlight
	}
	let away = Math.max(0.0, Math.sqrt(Math.max(0.0, (distance * distance) - (along * along))) - config.blindBodyRadius);
	let edge = along * Math.tan(size.spotAngle * (Math.PI / 180.0));
	if (away >= edge) {
		return 0.0;
	}

	// IMPORTANT: The last argument leaves peds and vehicles out of the check. Without it, the local player's own ped blocks the beam
	// and nobody is ever blinded.
	try {
		if (!game.isLineOfSightClear(position, target, false)) {
			return 0.0;
		}
	} catch (error) {
		return 0.0; // No collision test yet
	}

	return size.blindStrength
		* (1.0 - Math.pow(distance / size.blindRange, config.blindDistanceFalloff))
		* (1.0 - Math.pow(away / edge, config.blindAngleFalloff));
}

// ===========================================================================

if (lightsSupported) {
	// Has to stay below the OnProcess handler that sets blindTarget. Separate from it, so the fade out still runs when that one stops early
	addEventHandler("OnProcess", function (event, deltaTime) {
		let speed = (blindTarget > blindAmount) ? config.blindFadeIn : config.blindFadeOut;
		blindAmount += (blindTarget - blindAmount) * Math.min(1.0, speed * deltaTime);
		if (blindTarget == 0.0 && blindAmount < 0.004) {
			blindAmount = 0.0; // Less than one step of alpha
		}
	});

	// MafiaC never triggers OnDrawHUD, so this can't be drawn under the HUD
	addEventHandler("OnDrawnHUD", function (event) {
		if (blindAmount <= 0.0) {
			return;
		}

		let red = (blindColour >> 16) & 0xFF;
		let green = (blindColour >> 8) & 0xFF;
		let blue = blindColour & 0xFF;
		red = Math.round(red + ((255 - red) * config.blindWhiteness));
		green = Math.round(green + ((255 - green) * config.blindWhiteness));
		blue = Math.round(blue + ((255 - blue) * config.blindWhiteness));
		let alpha = Math.round(Math.min(1.0, blindAmount) * 255);
		let colour = ((alpha << 24) | (red << 16) | (green << 8) | blue) >>> 0;
		graphics.drawRectangle(null, [0, 0], [game.width, game.height], colour, colour, colour, colour);
	});
}

// ===========================================================================

// Finds the peds with a flashlight on. The per-frame handler above only goes through these (and still checks the data, so turning one off is instant)
if (lightsSupported) {
	setInterval(function () {
		if (!config.enabled || localPlayer == null) {
			flashlightPeds = [];
			return;
		}

		let peds = getElementsByType(ELEMENT_PED);
		let pedIds = peds.map(ped => ped.id);
		getElementsByType(ELEMENT_PLAYER).forEach(player => {
			if (pedIds.indexOf(player.id) == -1) {
				peds.push(player);
			}
		});

		let found = [];
		for (let i = 0; i < peds.length; i++) {
			let value = peds[i].getData(config.dataKey);
			if (value == null || value === false || value === 0) {
				continue;
			}

			found.push(peds[i]);
		}

		flashlightPeds = found;
	}, config.scanInterval);

	// IMPORTANT: Without this, the frame handler above can use a ped that no longer exists until the next scan, which causes errors.
	addEventHandler("OnElementDestroy", function (event, element) {
		if (flashlightPeds.indexOf(element) != -1) {
			flashlightPeds = flashlightPeds.filter(ped => ped != element);
		}
	});
}

// ===========================================================================

// Where another player's camera is looking, as a direction
addNetworkHandler("v.flashlight.look", function (pedId, x, y, z) {
	let ped = getElementFromId(pedId);
	if (config.debugEnabled) {
		receivedLooks[pedId] = {
			count: ((receivedLooks[pedId] != null) ? receivedLooks[pedId].count : 0) + 1,
			time: Date.now(),
			y: y,
			status: (ped == null) ? "IGNORED, ped doesn't exist here" : "ok",
		};
	}

	if (ped == null || localPlayer == null || ped.id == localPlayer.id) {
		return;
	}

	let target = new Vec3(x, y, z);
	if (looks[ped.id] == null) {
		looks[ped.id] = { target: target, current: target, time: Date.now() };
	} else {
		looks[ped.id].target = target;
		looks[ped.id].time = Date.now();
	}
});

// ===========================================================================

// IMPORTANT: 3D drawing only works inside OnRenderEffects. Moving this to another event makes the beams and spots disappear.
// Only MafiaC has OnRenderEffects, same as the lights
if (lightsSupported) {
	addEventHandler("OnRenderEffects", function (event) {
		for (let pedId in beams) {
			let position = beams[pedId].position;
			let direction = beams[pedId].direction;
			let size = beams[pedId].size;
			let rgb = beams[pedId].colour & 0xFFFFFF;
			let startColour = ((config.beamAlpha << 24) | rgb) >>> 0;
			let endColour = rgb;

			// Two axes across the beam. Crossed with whichever world axis the beam isn't pointing along
			let ax = direction.z;
			let ay = 0.0;
			let az = -direction.x;
			if (Math.abs(direction.y) > 0.99) {
				ax = 0.0;
				ay = -direction.z;
				az = direction.y;
			}
			let length = Math.sqrt((ax * ax) + (ay * ay) + (az * az));
			ax /= length;
			ay /= length;
			az /= length;
			let bx = (direction.y * az) - (direction.z * ay);
			let by = (direction.z * ax) - (direction.x * az);
			let bz = (direction.x * ay) - (direction.y * ax);

			let endX = position.x + (direction.x * size.beamLength);
			let endY = position.y + (direction.y * size.beamLength);
			let endZ = position.z + (direction.z * size.beamLength);

			for (let layer = 1; layer <= config.beamLayers; layer++) {
				let startRadius = size.beamStartRadius * (layer / config.beamLayers);
				let endRadius = size.beamEndRadius * (layer / config.beamLayers);
				let lastStart = null;
				let lastEnd = null;

				for (let i = 0; i <= config.beamSegments; i++) {
					let angle = (i / config.beamSegments) * Math.PI * 2.0;
					let x = (ax * Math.cos(angle)) + (bx * Math.sin(angle));
					let y = (ay * Math.cos(angle)) + (by * Math.sin(angle));
					let z = (az * Math.cos(angle)) + (bz * Math.sin(angle));
					let start = new Vec3(position.x + (x * startRadius), position.y + (y * startRadius), position.z + (z * startRadius));
					let end = new Vec3(endX + (x * endRadius), endY + (y * endRadius), endZ + (z * endRadius));

					if (lastStart != null) {
						graphics.drawQuad3D(null, lastStart, start, lastEnd, end, startColour, startColour, endColour, endColour);
					}
					lastStart = start;
					lastEnd = end;
				}
			}
		}

		for (let pedId in spots) {
			let spot = spots[pedId];
			let direction = spot.direction;
			let normal = spot.normal;
			let rgb = spot.colour & 0xFFFFFF;
			let strength = config.spotAlpha * (1.0 - (spot.distance / spot.size.spotRange));
			let radius = Math.max(spot.size.spotMinRadius, spot.distance * Math.tan(spot.size.spotAngle * (Math.PI / 180.0)));
			let facing = (direction.x * normal.x) + (direction.y * normal.y) + (direction.z * normal.z);

			// Same axes as above, the beam's outline is then laid along the beam onto the surface
			let flat = Math.sqrt((direction.x * direction.x) + (direction.z * direction.z));
			let ax = (flat > 0.01) ? direction.z / flat : 1.0;
			let az = (flat > 0.01) ? -direction.x / flat : 0.0;
			let bx = direction.y * az;
			let by = (direction.z * ax) - (direction.x * az);
			let bz = -direction.y * ax;

			let centreX = spot.position.x + (normal.x * config.spotOffset);
			let centreY = spot.position.y + (normal.y * config.spotOffset);
			let centreZ = spot.position.z + (normal.z * config.spotOffset);

			let lastEdge = null;
			for (let i = 0; i <= config.spotSegments; i++) {
				let angle = (i / config.spotSegments) * Math.PI * 2.0;
				let x = (ax * Math.cos(angle)) + (bx * Math.sin(angle));
				let y = by * Math.sin(angle);
				let z = (az * Math.cos(angle)) + (bz * Math.sin(angle));
				let along = (Math.abs(facing) > 0.001) ? ((x * normal.x) + (y * normal.y) + (z * normal.z)) / facing : 0.0;
				x -= direction.x * along;
				y -= direction.y * along;
				z -= direction.z * along;
				let scale = radius * Math.min(1.0, config.spotMaxStretch / Math.sqrt((x * x) + (y * y) + (z * z)));
				let edge = { x: x * scale, y: y * scale, z: z * scale };

				if (lastEdge != null) {
					for (let ring = 0; ring < config.spotRings; ring++) {
						let inner = ring / config.spotRings;
						let outer = (ring + 1) / config.spotRings;
						let innerColour = ((Math.round(strength * Math.pow(1.0 - (inner * inner), 2)) << 24) | rgb) >>> 0;
						let outerColour = ((Math.round(strength * Math.pow(1.0 - (outer * outer), 2)) << 24) | rgb) >>> 0;
						graphics.drawQuad3D(null,
							new Vec3(centreX + (lastEdge.x * inner), centreY + (lastEdge.y * inner), centreZ + (lastEdge.z * inner)),
							new Vec3(centreX + (edge.x * inner), centreY + (edge.y * inner), centreZ + (edge.z * inner)),
							new Vec3(centreX + (lastEdge.x * outer), centreY + (lastEdge.y * outer), centreZ + (lastEdge.z * outer)),
							new Vec3(centreX + (edge.x * outer), centreY + (edge.y * outer), centreZ + (edge.z * outer)),
							innerColour, innerColour, outerColour, outerColour);
					}
				}
				lastEdge = edge;
			}
		}
	});
}

// ===========================================================================

// How far up (or down, when negative) a direction points, from its up axis. Only Mafia has a camera look, so that's always y
function formatPitch(y) {
	return (Math.asin(Math.max(-1.0, Math.min(1.0, y))) * (180.0 / Math.PI)).toFixed(1) + " deg";
}

// ===========================================================================

function getDebugText() {
	let now = Date.now();
	let lines = [
		`beams ${(config.enabled) ? "on" : "OFF"}, lights ${(lightsSupported) ? "supported" : "NOT SUPPORTED"}`,
		`own look: ${sendLookStatus}, sent ${sentLookCount}`
			+ ((lastSentLook != null) ? `, last ${now - lastSentLookTime} ms ago, pitch ${formatPitch(lastSentLook.y)}` : ""),
	];

	let pedIds = Object.keys(beamSources);
	Object.keys(receivedLooks).forEach(pedId => {
		if (pedIds.indexOf(pedId) == -1) {
			pedIds.push(pedId);
		}
	});

	pedIds.forEach(pedId => {
		let own = (localPlayer != null && Number(pedId) == localPlayer.id);
		let beam = beamSources[pedId];
		let received = receivedLooks[pedId];
		let line = `ped ${pedId}${(own) ? " (you)" : ""}: `;
		line += (beam != null) ? `beam from ${beam.source}, pitch ${formatPitch(beam.y)}` : "no beam";
		if (!own) {
			line += (received != null)
				? ` | received ${received.count}, last ${now - received.time} ms ago, pitch ${formatPitch(received.y)}, ${received.status}`
				: " | NOTHING RECEIVED";
		}
		lines.push(line);
	});
	return lines.join("\n");
}

// ===========================================================================

setInterval(function () {
	if (!config.debugEnabled || localPlayer == null) {
		return;
	}

	// Players who turned theirs off or left
	for (let pedId in receivedLooks) {
		let ped = getElementFromId(Number(pedId));
		if (ped != null && !ped.getData(config.dataKey)) {
			delete receivedLooks[pedId];
		} else if (ped == null && Date.now() - receivedLooks[pedId].time > config.lookTimeout) {
			delete receivedLooks[pedId];
		}
	}

	if (!localPlayer.getData(config.dataKey) && Object.keys(beamSources).length == 0 && Object.keys(receivedLooks).length == 0) {
		return;
	}

	getDebugText().split("\n").forEach(line => console.log(`[${thisResource.name}] ${line}`));
}, config.debugLogInterval);

// ===========================================================================

// IMPORTANT: The lights belong to the game, not the script. Without this, they stay in the world after the resource stops.
bindEventHandler("OnResourceStop", thisResource, function (event, resource) {
	for (let pedId in lights) {
		destroyElement(lights[pedId]);
	}
	lights = {};
});

// ===========================================================================

exportFunction("setEnabled", function (state) {
	config.enabled = !!state;
	if (!config.enabled) {
		beams = {};
		spots = {};
		blindTarget = 0.0;
		blindAmount = 0.0;
		for (let pedId in lights) {
			destroyElement(lights[pedId]);
		}
		lights = {};
	}
});

// ===========================================================================

exportFunction("isEnabled", function () {
	return config.enabled;
});

// ===========================================================================

// Turns the look sync log on or off (see debugEnabled in the config)
exportFunction("setDebugEnabled", function (state) {
	config.debugEnabled = !!state;
	receivedLooks = {};
	beamSources = {};
});

// ===========================================================================

// Where this resource's lights shine right now, for scripts that draw things the game's lights don't reach. Each is
// { position, direction, colour, brightness, range, angle }: colour is ARGB, brightness is 0.0 to 1.0, and angle is in degrees from the
// middle of the beam to its edge
exportFunction("getBeams", function () {
	return Object.keys(beams).map(pedId => ({
		position: beams[pedId].position,
		direction: beams[pedId].direction,
		colour: beams[pedId].colour,
		brightness: 1.0,
		range: beams[pedId].size.spotRange,
		angle: beams[pedId].size.spotAngle,
	}));
});

// ===========================================================================
