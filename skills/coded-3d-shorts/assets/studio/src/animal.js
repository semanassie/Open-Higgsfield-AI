/* global THREE, ShortsCore */
(function (global) {
  function buildTubeAnimal(color) {
    const group = new THREE.Group();
    const mats = ShortsCore.toonMaterial(color);
    const segs = [];
    for (let i = 0; i < 14; i++) {
      const r = 0.06 + (i < 3 ? 0.03 : 0) - i * 0.002;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.03, r), 10, 10), mats);
      group.add(ball);
      segs.push(ball);
    }
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), ShortsCore.toonMaterial(0x111111));
    const eyeR = eyeL.clone();
    group.add(eyeL, eyeR);
    return { group, segs, eyeL, eyeR, kind: 'tube' };
  }

  function buildCrab() {
    const group = new THREE.Group();
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      ShortsCore.toonMaterial(0xd35400),
    );
    shell.scale.set(1.2, 0.7, 1);
    group.add(shell);
    for (let i = 0; i < 6; i++) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.28, 6),
        ShortsCore.toonMaterial(0xb03a00),
      );
      const a = (i / 6) * Math.PI * 2;
      leg.position.set(Math.cos(a) * 0.2, -0.05, Math.sin(a) * 0.15);
      leg.rotation.z = Math.cos(a) * 0.6;
      group.add(leg);
    }
    return { group, segs: [shell], kind: 'crab' };
  }

  function buildAnimal(type) {
    if (type === 'crab' || type === 'hermit') return buildCrab();
    if (type === 'fish') return buildTubeAnimal(0x3d85c6);
    return buildTubeAnimal(0xc47a3a);
  }

  function poseAnimal(animal, t, shot) {
    const { group, segs, kind } = animal;
    const base = shot?.animalPos || { x: 0.15, y: 0.55, z: 0 };
    const action = shot?.animalAction || 'idle';
    const phase = t * 2.2;

    if (kind === 'crab') {
      group.position.set(base.x + Math.sin(phase) * 0.05, base.y, base.z);
      group.rotation.y = Math.sin(phase * 0.5) * 0.3;
      return;
    }

    for (let i = 0; i < segs.length; i++) {
      const u = i / (segs.length - 1);
      let x = base.x - u * 0.9;
      let y = base.y + Math.sin(phase + u * 4) * (action === 'strike' ? 0.12 : 0.05);
      let z = base.z + Math.cos(phase * 0.7 + u * 2) * 0.08;
      if (action === 'climb') y += u * 0.35;
      if (action === 'coil') {
        x = base.x + Math.cos(u * Math.PI * 2) * 0.18;
        z = base.z + Math.sin(u * Math.PI * 2) * 0.18;
        y = base.y + u * 0.05;
      }
      segs[i].position.set(x, y, z);
    }
    if (animal.eyeL && segs[0]) {
      animal.eyeL.position.copy(segs[0].position).add(new THREE.Vector3(0.04, 0.03, 0.04));
      animal.eyeR.position.copy(segs[0].position).add(new THREE.Vector3(0.04, 0.03, -0.04));
    }
  }

  global.ShortsAnimal = { buildAnimal, poseAnimal };
})(window);
