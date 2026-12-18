/* global THREE, ShortsCore */
(function (global) {
  const PROP_LAYOUT = {
    lid: { pos: [0.2, 1.55, 0], size: [1.7, 0.08, 1.0], color: 0x2a2a2a },
    heat_mat: { pos: [0.55, 0.42, 0], size: [0.7, 0.04, 0.7], color: 0xc45c26 },
    hide_a: { pos: [-0.25, 0.55, -0.15], size: [0.55, 0.35, 0.45], color: 0x8b5a2b },
    hide_b: { pos: [0.55, 0.52, 0.2], size: [0.45, 0.3, 0.4], color: 0x6b4423 },
    bowl: { pos: [-0.45, 0.48, 0.25], size: [0.35, 0.12, 0.35], color: 0x4aa3c7 },
    bedding: { pos: [0.15, 0.4, 0], size: [1.5, 0.08, 0.85], color: 0xd2b48c },
    branch: { pos: [0.35, 0.7, -0.2], size: [0.12, 0.7, 0.12], color: 0x5c4033 },
    moss: { pos: [0.7, 0.48, -0.25], size: [0.3, 0.1, 0.25], color: 0x3f7a4a },
    thermostat: { pos: [0.95, 1.1, 0.35], size: [0.12, 0.2, 0.05], color: 0xe8e8e8 },
    water_dish: { pos: [-0.5, 0.46, -0.2], size: [0.3, 0.1, 0.3], color: 0x5eb0d4 },
    substrate: { pos: [0.15, 0.39, 0], size: [1.55, 0.06, 0.9], color: 0xc4a574 },
    decor: { pos: [0.6, 0.55, 0.3], size: [0.25, 0.25, 0.25], color: 0x9a7b4f },
  };

  function buildRoom(scene) {
    const { toonMaterial, softShadow } = ShortsCore;
    const root = new THREE.Group();
    root.name = 'room';

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.12, 5),
      toonMaterial(0xc4a574),
    );
    floor.position.set(0, -0.06, 0);
    root.add(floor);

    const back = new THREE.Mesh(
      new THREE.BoxGeometry(6, 4, 0.12),
      toonMaterial(0x9fd0c0),
    );
    back.position.set(0, 2, -2.2);
    root.add(back);

    const side = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 4, 5),
      toonMaterial(0x8fc4b4),
    );
    side.position.set(-2.8, 2, 0);
    root.add(side);

    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.7, 1.3),
      toonMaterial(0xa67c52),
    );
    cabinet.position.set(0.2, 0.35, 0);
    root.add(cabinet);
    root.add(softShadow(2.2, 1.3));

    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.2, 1.05),
      toonMaterial(0xd8f0ff, { transparent: true, opacity: 0.22, depthWrite: false }),
    );
    tank.position.set(0.2, 1.05, 0);
    root.add(tank);

    const tankFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.82, 1.22, 1.07)),
      new THREE.LineBasicMaterial({ color: 0x1a1a1a }),
    );
    tankFrame.position.copy(tank.position);
    root.add(tankFrame);

    const props = {};
    for (const [id, layout] of Object.entries(PROP_LAYOUT)) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(...layout.size),
        toonMaterial(layout.color),
      );
      mesh.position.set(...layout.pos);
      mesh.scale.setScalar(0);
      mesh.userData.propId = id;
      root.add(mesh);
      props[id] = mesh;
    }

    scene.add(root);
    return { root, props, PROP_LAYOUT };
  }

  global.ShortsRoom = { buildRoom, PROP_LAYOUT };
})(window);
