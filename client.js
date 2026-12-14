"use strict";

// ===========================================================================

// Flashlight beams for peds, turned on and off with element data.
//
// A ped's flashlight is on while it has the element data in config.dataKey (true, or a colour number to
// override config.colour). Anything that sets that data with sync on turns it on for everybody, and
// removing it turns it off. Nothing else goes over the network: the beam follows the ped's aim pose
// (ped.pose), which the game mod already syncs, or the ped's heading.
//
// Only works in games with game.createLight (MafiaC for now). Everywhere else it does nothing, so the
// resource can run on any server.

// ===========================================================================

let config = {
	enabled: true,
	dataKey: "v.flashlight",

	// Light (see LIGHT_* defines). Cone angles are in degrees.
	lightType: (typeof LIGHT_SPOT != "undefined") ? LIGHT_SPOT : 2,
	colour: 0xFFFFF4E0, // ARGB, warm white
	power: 1.5,
	nearRange: 0.0,
	farRange: 25.0,
	innerCone: 12.0,
	outerCone: 28.0,

	// Where the beam starts. The bone is tried first, then the neck, then the ped position raised by fallbackHeight.
	boneName: "r_hand",
	fallbackHeight: 1.2,
	forwardOffset: 0.25, // Moves the start this far along the beam, so it doesn't light up the ped itself

	// Direction. The aim pose is synced by the game mod, so it costs no extra network use. When it isn't
	// available (or is zero) the beam points the way the ped is facing, tilted by headingPitch degrees.
	useAimPose: true,
	headingPitch: -10.0,

	maxDistance: 100.0, // Peds further than this from the camera don't get a light
	yUpGames: [10, 11, 12, 13], // Game IDs that use Y as the up axis (Mafia), the others use Z (GTA)
};

// ===========================================================================

let lights = {}; // Ped ID -> light
let yUp = (config.yUpGames.indexOf(game.game) != -1);
let lightsSupported = (typeof game.createLight == "function");

// ===========================================================================

addEventHandler("OnProcess", function (event, deltaTime) {
	if (!config.enabled || !lightsSupported || localPlayer == null) {
		return;
	}

	let cameraPosition = localPlayer.position;
	try {
		if (typeof game.camera != "undefined") {
			cameraPosition = game.camera.framePosition;
		}
	} catch (error) {
		// No camera yet
	}

	let peds = getElementsByType(ELEMENT_PED);
	let pedIds = peds.map(ped => ped.id);
	getElementsByType(ELEMENT_PLAYER).forEach(player => {
		if (pedIds.indexOf(player.id) == -1) {
			peds.push(player);
		}
	});

	let seenPedIds = {};
	peds.forEach(ped => {
		let value = ped.getData(config.dataKey);
		if (value == null || value === false || value === 0) {
			return;
		}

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
			position = (yUp) ? new Vec3(pedPosition.x, pedPosition.y + config.fallbackHeight, pedPosition.z) : new Vec3(pedPosition.x, pedPosition.y, pedPosition.z + config.fallbackHeight);
		}

		if (position.distance(cameraPosition) > config.maxDistance) {
			return;
		}

		let direction = null;
		if (config.useAimPose) {
			try {
				let pose = ped.pose;
				if (pose != null) {
					let length = Math.sqrt((pose.x * pose.x) + (pose.y * pose.y) + (pose.z * pose.z));
					if (length > 0.0001) {
						direction = new Vec3(pose.x / length, pose.y / length, pose.z / length);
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

		position = new Vec3(position.x + (direction.x * config.forwardOffset), position.y + (direction.y * config.forwardOffset), position.z + (direction.z * config.forwardOffset));

		let light = lights[ped.id];
		if (light == null) {
			try {
				light = game.createLight(config.lightType, position);
				light.colour = (typeof value == "number" && value !== 1) ? value : config.colour;
				light.power = config.power;
				light.setRange(config.nearRange, config.farRange);
				light.setCone(config.innerCone, config.outerCone);
				lights[ped.id] = light;
			} catch (error) {
				console.warn(`[${thisResource.name}] Couldn't create a flashlight for ped ${ped.id}: ${error.message}`);
				return;
			}
		}

		light.position = position;
		light.direction = direction;
		if (!light.enabled) {
			light.enabled = true;
		}

		seenPedIds[ped.id] = true;
	});

	// Peds that turned theirs off, went too far away or are gone
	for (let pedId in lights) {
		if (typeof seenPedIds[pedId] == "undefined") {
			destroyElement(lights[pedId]);
			delete lights[pedId];
		}
	}
});

// ===========================================================================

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
