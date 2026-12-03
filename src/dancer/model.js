/**
 * The jointed dancer, built from Potato Engine SceneObjects.
 *
 * Each joint is an invisible, unscaled pivot that carries position + rotation.
 * The visible cube / sphere hangs off the pivot as a child with its own scale,
 * so a body part's size is never inherited by the joints further down the chain.
 */
import { SceneObject } from "PotatoEngine/src/objects";
import {
  generateCube,
  generateSphere,
  generateCylinder,
} from "PotatoEngine/src/objects/primitives";
import { rgb } from "PotatoEngine/src/util/color";
import { RayObject } from "PotatoEngine/src/objects";
import { RayRenderPass } from "PotatoEngine/src/renderers";

const grey = rgb(230, 230, 230);

const shapes = {
  cube: () => generateCube(),
  sphere: () => generateSphere(24, 1),
  cylinder: () =>
    generateCylinder(24, 1, 1, {
      bulge: 0.25,
      segments_h: 8,
    }),
};

const rayShapes = {
  cube: {
    type: RayObject.OBJECT_TYPE_CUBE,
    halfSize: 1,
  },
  sphere: {
    type: RayObject.OBJECT_TYPE_SPHERE,
    radius: 1,
  },
  cylinder: {
    type: RayObject.OBJECT_TYPE_CYLINDER,
    radius: 1,
    height: 1,
    bulge: 0.25,
  },
};

export function buildDancerTemplate() {
  let dancer = new Dancer({ label: "LABEL-" });
  let { torso, head, neck, leftArm, rightArm, leftLeg, rightLeg } = dancer;
  torso.addChild(/* scene or ray object for torso */);
  // ....... (more objects for torso? as many as you like)
  neck.addChild(/* scene or ray object for neck */);
  // ....... (more objects for neck, if you want)
  head.addChild(/* scene or ray object for head */);
  // ....... (more objects for head, if you want)
  for (let arm of [leftArm, rightArm]) {
    arm.shoulder.addChild(/* object for shoulder */); // optional
    // ..... more, optional
    arm.bicep.addChild(/* object for bicep */);
    // ..... more, optional
    arm.elbow.addChild(/* object for elbow */); // optional
    // ..... more, optional
    arm.forearm.addChild(/* object for forearm */);
    // ..... more, optional
    arm.wrist.addChild(/* object for wrist/hands */); // optional
    // ..... more, optional
  }
  for (let leg of [leftLeg, rightLeg]) {
    leg.hip.addChild(/* object for hip */); // optional
    // ....... more, optional
    leg.thigh.addChild(/* object for thigh */);
    // ....... more, optional
    leg.knee.addChild(/* object for knee */); // optional
    // ....... more, optional
    leg.shin.addChild(/* object for shin */);
    // ....... more, optional
  }

  return { torso, head, neck, leftArm, rightArm, leftLeg, rightLeg };
}

/**
 * Make a new basic dancer
 * @param {Object} [options={}]
 * @param {undefined} [options.materialLabel=undefined]
 * @param {undefined} [options.secondaryMaterialLabel=undefined]
 * @param {undefined} [options.programLabel=undefined]
 * @param {undefined} [options.ray=undefined]
 * @returns
 */
export function buildBasicDancer(options = {}) {
  let dancer = new Dancer({ label: "basic-", ...options });
  let { torso, head, neck, leftArm, rightArm, leftLeg, rightLeg } = dancer;
  torso.addChild(
    dancer.makePart("cube", {
      scale: [0.7, 1, 0.35],
      ...options,
    }),
  );
  torso.addChild(
    dancer.makePart("cube", {
      scale: [0.85, 0.6, 0.4],
      position: [0, 1, 0],
      ...options,
    }),
  );
  neck.addChild(
    dancer.makePart("cube", {
      scale: [0.25, 0.25, 0.25],
      ...options,
    }),
  );
  head.addChild(
    dancer.makePart("sphere", {
      scale: [0.8, 0.8, 0.8],
      ...options,
    }),
  );
  for (let arm of [leftArm, rightArm]) {
    arm.shoulder.addChild(
      dancer.makePart("sphere", {
        scale: [0.4, 0.4, 0.4],
        ...options,
      }),
    );
    arm.bicep.addChild(
      dancer.makePart("cube", {
        scale: [0.33, 0.6, 0.33],
        ...options,
      }),
    );
    arm.elbow.addChild(
      dancer.makePart("sphere", {
        scale: [0.4, 0.4, 0.4],
        ...options,
      }),
    );
    arm.forearm.addChild(
      dancer.makePart("cube", {
        scale: [0.28, 0.7, 0.28],
        ...options,
      }),
    );
    // arm.wrist.addChild(.......) <-- add hands here
  }
  for (let leg of [leftLeg, rightLeg]) {
    leg.hip.addChild(
      dancer.makePart("sphere", {
        scale: [0.45, 0.45, 0.45],
        ...options,
      }),
    );
    leg.thigh.addChild(
      dancer.makePart("cube", {
        scale: [0.4, 0.7, 0.4],
        ...options,
      }),
    );
    leg.knee.addChild(
      dancer.makePart("sphere", {
        scale: [0.4, 0.4, 0.4],
        ...options,
      }),
    );
    leg.shin.addChild(
      dancer.makePart("cube", {
        scale: [0.35, 0.8, 0.35],
        ...options,
      }),
    );
  }

  return { torso, head, neck, leftArm, rightArm, leftLeg, rightLeg };
}

/**
 * Make a new cylinder dancer (basic one with cylinder limbs)
 * @param {Object} [options={}]
 * @param {undefined} [options.materialLabel=undefined]
 * @param {undefined} [options.secondaryMaterialLabel=undefined]
 * @param {undefined} [options.programLabel=undefined]
 * @param {SceneObject} [options.headItem] optional head object
 * @returns
 */
export function buildCylinderDancer(options = {}) {
  const { headItem = null, ...partOptions } = options;
  const dancer = new Dancer({ label: "cylinder-", ...options });
  
  const { torso, head, neck, leftArm, rightArm, leftLeg, rightLeg } = dancer;

  const verticalCylinder = (position, radius, length, extra = {}) =>
    dancer.makePart("cylinder", {
      position,
      scale: [radius, radius, length],
      rotation: [-Math.PI / 2, 0, 0],
      ...partOptions,
      ...extra,
    });

  torso.addChild(verticalCylinder([0, 0.2, 0], 0.55, 1.9));
  torso.addChild(
    dancer.makePart("sphere", {
      position: [0, 1.35, 0],
      scale: [0.8, 0.4, 0.4],
      ...partOptions,
    }),
  );
  neck.addChild(verticalCylinder([0, 0, 0], 0.25, 0.5));
  head.addChild(
    dancer.makePart("sphere", {
      scale: [0.8, 0.8, 0.8],
      rotation: [Math.PI / 2, 0, 0],
      ...partOptions,
    }),
  );

  if (headItem) {
    head.addChild(headItem);
  }

  for (const arm of [leftArm, rightArm]) {
    arm.shoulder.addChild(
      dancer.makePart("sphere", {
        scale: [0.4, 0.4, 0.4],
        ...partOptions,
      }),
    );
    arm.bicep.addChild(verticalCylinder([0, -0.1, 0], 0.33, 1.4));

    arm.elbow.addChild(
      dancer.makePart("sphere", {
        scale: [0.4, 0.4, 0.4],
        ...partOptions,
      }),
    );

    arm.forearm.addChild(verticalCylinder([0, -0.1, 0], 0.28, 1.2));

    arm.wrist.addChild(
      dancer.makePart("sphere", {
        position: [0, -0.15, 0],
        scale: [0.25, 0.25, 0.25],
        ...partOptions,
      }),
    );
  }

  for (const leg of [leftLeg, rightLeg]) {
    leg.hip.addChild(
      dancer.makePart("sphere", {
        scale: [0.45, 0.45, 0.45],
        ...partOptions,
      }),
    );

    leg.thigh.addChild(verticalCylinder([0, -0.125, 0], 0.4, 1.7));

    leg.knee.addChild(
      dancer.makePart("sphere", {
        scale: [0.4, 0.4, 0.4],
        ...partOptions,
      }),
    );

    leg.shin.addChild(verticalCylinder([0, -0.1, 0], 0.35, 1.6));
  }

  return { torso, head, neck, leftArm, rightArm, leftLeg, rightLeg };
}

export class Dancer {
  constructor(options = {}) {
    this.options = options;
    this.ray = options.ray ?? false;
    this.partCount = 0;
    this.buildDancer();
  }

  getLabel() {
    return `${this.options.label !== undefined ? this.options.label : ""}dancer-${this.partCount++}`;
  }

  makePart(shape, options = {}) {
    const label = this.getLabel();
    const partOptions = {
      programLabel: this.options.programLabel,
      materialLabel: this.options.materialLabel,
      materialLabelSecondary:
        this.options.materialLabelSecondary ??
        this.options.secondaryMaterialLabel,
      passes: this.options.passes,
      ...options,
    };
    if (
      options.secondaryMaterialLabel !== undefined &&
      options.materialLabelSecondary === undefined
    ) {
      partOptions.materialLabelSecondary = options.secondaryMaterialLabel;
    }
    if (this.ray) {
      const { type, ...geometry } = rayShapes[shape];
      let ro = new RayObject(label, type, {
        ...geometry,
        ...partOptions,
        faces: partOptions.faces ?? 0,
        passes: [RayRenderPass.RENDER_PASS_RAY],
      });
      return ro;
    }
    const prim = shapes[shape]();
    prim.generateColors(grey);
    return prim.toSceneObject(label, undefined, partOptions);
  }

  node(parent, position) {
    const pivot = this.makePart("cube", {
      position,
      scale: [1, 1, 1],
      shouldDraw: false,
    });
    if (this.ray) pivot.passes = [];
    parent?.addChild(pivot);
    return pivot;
  }

  buildArm(torso, side) {
    // 1 = left, -1 = right
    const shoulder = this.node(torso, [1.05 * side, 1.3, 0]);
    const bicep = this.node(shoulder, [0, -0.8, 0]);
    const elbow = this.node(bicep, [0, -0.6, 0]);
    const forearm = this.node(elbow, [0, -0.8, 0]);
    const wrist = this.node(forearm, [0, -0.6, 0]);

    // shoulder and elbow are the only rotating pieces
    return { shoulder, bicep, elbow, forearm, wrist };
  }

  buildLeg(torso, side) {
    // 1 = left, -1 = right
    const hip = this.node(torso, [0.45 * side, -0.9, 0]);
    const thigh = this.node(hip, [0, -0.85, 0]);
    const knee = this.node(thigh, [0, -0.85, 0]);
    const shin = this.node(knee, [0, -0.85, 0]);

    // hip and knee are the only rotating pieces
    return { hip, thigh, knee, shin };
  }

  buildDancer() {
    this.torso = this.node(null, [0, 0, 0]);

    this.leftArm = this.buildArm(this.torso, 1);
    this.rightArm = this.buildArm(this.torso, -1);
    this.leftLeg = this.buildLeg(this.torso, 1);
    this.rightLeg = this.buildLeg(this.torso, -1);

    this.neck = this.node(this.torso, [0, 1.5, 0]);
    this.head = this.node(this.neck, [0, 1, 0]);
  }
}
