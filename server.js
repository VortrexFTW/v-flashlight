/**
 * @file server.js — Server half of v-flashlight. Turns ped flashlights on and off for everybody with exports.
 * @side server
 */

"use strict";

// ===========================================================================

// Server half of v-flashlight. Turns ped flashlights on and off for everybody with exports.
// The clients draw the beams, see client.js.

// ===========================================================================

let config = {
	dataKey: "v.flashlight", // Has to match dataKey in client.js
	sizeKey: "v.flashlight.size", // Has to match sizeKey in client.js
	lookSyncDistance: 120.0, // Players within this distance get each other's camera look. Keep it above maxDistance in client.js
};

// ===========================================================================

// state is true for the default colour, an ARGB colour number to use another colour, or false to turn it off
// size is the name of a beam size in client.js ("small" or "large"), or nothing for the default one
exportFunction("setPedFlashlight", function (ped, state, size) {
	if (ped == null) {
		return false;
	}

	if (state) {
		// Before the state, so the clients know the size when the beam turns on
		if (size) {
			ped.setData(config.sizeKey, size, true);
		} else if (ped.getData(config.sizeKey) != null) {
			ped.removeData(config.sizeKey);
		}
		ped.setData(config.dataKey, state, true);
	} else if (ped.getData(config.dataKey) != null) {
		ped.removeData(config.dataKey);
		if (ped.getData(config.sizeKey) != null) {
			ped.removeData(config.sizeKey);
		}
	}
	return true;
});

// ===========================================================================

// IMPORTANT: Players can send anything here, so it's only passed on if their flashlight is on and the numbers are real. Without
// these checks, a modified client could spam everyone nearby or break their beams with invalid values.
// Where a player's camera is looking (as a direction), passed on to the players near them so their beam points there
addNetworkHandler("v.flashlight.look", function (client, x, y, z) {
	if (client.player == null || !client.player.getData(config.dataKey)) {
		return;
	}

	if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
		return;
	}

	let position = client.player.position;
	let clients = getClients();
	for (let i in clients) {
		if (clients[i].index == client.index || clients[i].player == null) {
			continue;
		}

		// IMPORTANT: Only nearby players get the update. Without the distance check, every flashlight sends up to 10 events a second
		// to everyone on the server.
		if (clients[i].player.position.distance(position) <= config.lookSyncDistance) {
			// The ID and not the element, since reading the event fails if the ped isn't streamed in for them
			triggerNetworkEvent("v.flashlight.look", clients[i], client.player.id, x, y, z);
		}
	}
});

// ===========================================================================

exportFunction("isPedFlashlightEnabled", function (ped) {
	return ped != null && !!ped.getData(config.dataKey);
});

// ===========================================================================
