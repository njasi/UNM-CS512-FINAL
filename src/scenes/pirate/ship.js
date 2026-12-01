import { loadOBJ } from "PotatoEngine/src/objects/loaders";
import { SHADER_PROGRAM_PHONG } from "../../setup/programs";
import { rgb } from "PotatoEngine/src/util/color";
import { Scene } from "PotatoEngine";
import { SceneObject } from "PotatoEngine/src/objects";
import { PIRATE_MATERIAL_FLAT, PIRATE_MATERIAL_SHIP } from "./setup/materials";
import { makeBarrel } from "./barrel";
import { makeRupee } from "./rupee";
import { colorsPirate } from "./setup/colors";

const OBJECT_SHIP = "OBJECT_SHIP";

// dont want to need to look it up in the scene even though we could
let ship;

/**
 * Make a ship item to add in the build scene function
 * @returns {*}
 */
export function makeShipBundle() {
  const shipPrim = loadOBJ("pirate_ship");
  shipPrim.generateColors(rgb(255, 255, 255));
  ship = shipPrim.toSceneObject(OBJECT_SHIP, SceneObject);

  ship.materialLabel = PIRATE_MATERIAL_SHIP;
  ship.materialLabelSecondary = PIRATE_MATERIAL_FLAT;
  ship.scale = [0.006, 0.006, 0.006];
  ship.position = [0, 0, 0];
  ship.setUpdateCB(updateShip);

  const barrel = makeBarrel(OBJECT_SHIP + "_BARREL1");
  barrel.position = [-290, 500, 0];
  barrel.rotation = [-Math.PI / 2, 0, 0];
  barrel.scale = [100, 100, 100];
  ship.addChild(barrel);

  const barrel2 = makeBarrel(OBJECT_SHIP + "_BARREL2");
  barrel2.position = [-290, 500, -200];
  barrel2.rotation = [-Math.PI / 2, 0, 0];
  barrel2.scale = [100, 100, 100];
  ship.addChild(barrel2);
  
  const barrel3 = makeBarrel(OBJECT_SHIP + "_BARREL3");
  barrel3.position = [-120, 500, -100];
  barrel3.rotation = [-Math.PI / 2, 0, 0];
  barrel3.scale = [100, 100, 100];
  ship.addChild(barrel3);

  const barrel4 = makeBarrel(OBJECT_SHIP + "_BARREL4");
  barrel4.position = [-224, 700, -100];
  barrel4.rotation = [-Math.PI / 2, 0, 0];
  barrel4.scale = [100, 100, 100];
  ship.addChild(barrel4);

  const rupee = makeRupee(OBJECT_SHIP + "_RUPEE1", colorsPirate.blueRupee)
  rupee.scale = [50, 100, 100];
  rupee.position = [-224, 870, -100];
  ship.addChild(rupee);

  const rupee2 = makeRupee(OBJECT_SHIP + "_RUPEE2", colorsPirate.greenRupee)
  rupee2.scale = [50, 100, 100];
  rupee2.position = [-224, 870, -100];
  ship.addChild(rupee2);

  return {
    object: ship,
    programLabel: SHADER_PROGRAM_PHONG,
    options: { addChildren: true },
  };
}

/**
 * update function to call
 * @param {number} dt time change in seconds
 * @param {Scene} scene
 */
function updateShip(dt, scene) {
  const bob = Math.sin(scene.time * 0.002) * 0.2;
  const roll = Math.sin(scene.time * 0.001) * 0.04;
  const pitch = Math.sin(scene.time * 0.0008) * 0.02;

  ship.position = [0, bob, 0];
  ship.rotation = [pitch, 0, roll];
}
