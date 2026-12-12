// Guardians of Arcana — spell & effect visuals.
import * as THREE from "three";
import { glowTexture } from "./characters.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.lights = [];
    this.group = new THREE.Group();
    this.group.frustumCulled = false;
    scene.add(this.group);
  }

  add(item) { this.items.push(item); return item; }

  baseMat(color, opacity = 1, additive = true) {
    return new THREE.MeshBasicMaterial({
      color, transparent: true, opacity,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false, side: THREE.DoubleSide,
    });
  }

  flash(pos, color, size = 3, duration = 0.28, intensity = 6) {
    const light = new THREE.PointLight(color, intensity, size * 7, 2);
    light.position.copy(pos);
    this.group.add(light);
    this.lights.push({ light, t: 0, ttl: duration, intensity });
  }

  /** expanding ground ring */
  ring(pos, color, radius = 4, duration = 0.55, tilt = false) {
    const mat = this.baseMat(color, 0.85);
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), mat);
    mesh.position.copy(pos);
    if (!tilt) mesh.rotation.x = -Math.PI / 2;
    mesh.position.y += tilt ? 0 : 0.08;
    this.group.add(mesh);
    const item = {
      mesh, t: 0, ttl: duration,
      update(dt) {
        this.t += dt;
        const k = Math.min(1, this.t / this.ttl);
        mesh.scale.setScalar(0.4 + k * radius);
        mat.opacity = 0.85 * (1 - k);
      },
      dispose() { mesh.geometry.dispose(); mat.dispose(); mesh.removeFromParent(); },
    };
    return this.add(item);
  }

  /** short glowing streak / tracer segment between two points */
  streak(from, to, color, width = 0.14, ttl = 0.22) {
    const dir = to.clone().sub(from);
    const len = Math.max(0.01, dir.length());
    const geo = new THREE.CylinderGeometry(width, width * 0.3, len, 5, 1, true);
    geo.translate(0, len / 2, 0);
    const mat = this.baseMat(color, 0.9);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
    this.group.add(mesh);
    return this.add({
      mesh, t: 0, ttl,
      update(dt) {
        this.t += dt;
        const k = this.t / this.ttl;
        mat.opacity = 0.9 * (1 - k);
        mesh.scale.x = mesh.scale.z = 1 - k * 0.6;
      },
      dispose() { geo.dispose(); mat.dispose(); mesh.removeFromParent(); },
    });
  }

  burst(pos, color, count = 18, speed = 6, size = 0.2, gravity = -4) {
    const positions = new Float32Array(count * 3);
    const vels = [];
    for (let i = 0; i < count; i++) {
      positions[i * 3] = pos.x;
      positions[i * 3 + 1] = pos.y;
      positions[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2;
      const b = (Math.random() - 0.2) * Math.PI;
      const s = speed * (0.35 + Math.random() * 0.85);
      vels.push(V(Math.cos(a) * Math.cos(b) * s, Math.sin(b) * s, Math.sin(a) * Math.cos(b) * s));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color, size, map: glowTexture(), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 1, sizeAttenuation: true,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.group.add(points);
    const ttl = 0.75;
    return this.add({
      points, t: 0, ttl, vels,
      update(dt) {
        this.t += dt;
        const arr = geo.attributes.position.array;
        for (let i = 0; i < vels.length; i++) {
          const v = vels[i];
          v.y += gravity * dt;
          v.multiplyScalar(1 - dt * 1.4);
          arr[i * 3] += v.x * dt;
          arr[i * 3 + 1] += v.y * dt;
          arr[i * 3 + 2] += v.z * dt;
        }
        geo.attributes.position.needsUpdate = true;
        mat.opacity = Math.max(0, 1 - this.t / ttl);
      },
      dispose() { geo.dispose(); mat.dispose(); points.removeFromParent(); },
    });
  }

  impact(pos, color, scale = 1, crit = false) {
    this.ring(pos, color, 2.2 * scale, 0.5);
    this.burst(pos, color, crit ? 26 : 14, 5 * scale, 0.2 * scale);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    sprite.position.copy(pos);
    sprite.scale.setScalar(2.6 * scale);
    this.group.add(sprite);
    this.add({
      sprite, t: 0, ttl: 0.25,
      update(dt) {
        this.t += dt;
        sprite.scale.setScalar(2.6 * scale * (1 + this.t * 2));
        sprite.material.opacity = 1 - this.t / this.ttl;
      },
      dispose() { sprite.material.dispose(); sprite.removeFromParent(); },
    });
    if (crit || scale > 1.4) this.flash(pos, color, 5, 0.3, 9);
  }

  nova(pos, color, radius = 6, secondary = null) {
    this.ring(pos, color, radius, 0.7);
    if (secondary) this.ring(pos, secondary, radius * 0.72, 0.55);
    this.ring(pos.clone().setY(pos.y + 1.4), color, radius * 0.8, 0.8, true);
    this.burst(pos.clone().setY(pos.y + 1), color, 46, radius * 1.6, 0.28);
    this.flash(pos.clone().setY(pos.y + 1), color, radius, 0.5, 16);
  }

  shield(target, color, radius = 1.5, duration = 8) {
    const mat = this.baseMat(color, 0.22);
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 1), mat);
    this.group.add(mesh);
    const wireMat = this.baseMat(color, 0.5);
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 1.02, 1), new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.group.add(wire);
    const item = {
      mesh, wire, t: 0, ttl: duration, dead: false,
      update(dt) {
        this.t += dt;
        mesh.position.copy(target.position).add(V(0, 1.0, 0));
        wire.position.copy(mesh.position);
        mesh.rotation.y += dt * 0.5;
        wire.rotation.y -= dt * 0.3;
        mat.opacity = 0.16 + Math.sin(this.t * 4) * 0.05;
        if (this.t > this.ttl - 0.4) {
          const k = Math.max(0, (this.ttl - this.t) / 0.4);
          mat.opacity *= k; wire.material.opacity = 0.35 * k;
        }
      },
      kill() { this.t = this.ttl; },
      dispose() { mesh.geometry.dispose(); mat.dispose(); wire.geometry.dispose(); wire.material.dispose(); mesh.removeFromParent(); wire.removeFromParent(); },
    };
    return this.add(item);
  }

  zone(pos, color, radius = 4, duration = 3, secondary = null) {
    const group = new THREE.Group();
    group.position.copy(pos);
    this.group.add(group);
    const discMat = this.baseMat(color, 0.2);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 40), discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.07;
    group.add(disc);
    const ringMat = this.baseMat(color, 0.75);
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 0.94, radius, 48), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.09;
    group.add(ring);
    let inner = null;
    if (secondary) {
      const innerMat = this.baseMat(secondary, 0.3);
      inner = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.55, 30), innerMat);
      inner.rotation.x = -Math.PI / 2; inner.position.y = 0.08;
      group.add(inner);
    }
    const item = {
      group, t: 0, ttl: duration, dead: false,
      update(dt) {
        this.t += dt;
        discMat.opacity = 0.14 + Math.sin(this.t * 3) * 0.05;
        ring.rotation.z += dt * 0.4;
        ringMat.opacity = 0.7 * Math.min(1, (this.ttl - this.t) / 0.5);
        if (inner) inner.rotation.z -= dt * 0.7;
        if (this.t > this.ttl) this.kill();
      },
      kill() { this.dead = true; group.visible = false; this.t = this.ttl; },
      dispose() {
        group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        group.removeFromParent();
      },
    };
    return this.add(item);
  }

  orbit(center, color, radius = 2.2, count = 3, duration = 7) {
    const group = new THREE.Group();
    group.position.copy(center);
    this.group.add(group);
    const orbs = [];
    for (let i = 0; i < count; i++) {
      const mat = this.baseMat(color, 0.95);
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), mat);
      group.add(orb);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 }));
      gl.scale.setScalar(1.1);
      orb.add(gl);
      orbs.push(orb);
    }
    const item = {
      group, orbs, t: 0, ttl: duration, dead: false,
      update(dt) {
        this.t += dt;
        group.position.copy(center);
        orbs.forEach((o, i) => {
          const a = this.t * 2.4 + (i / orbs.length) * Math.PI * 2;
          o.position.set(Math.cos(a) * radius, 1.2 + Math.sin(a * 1.6) * 0.4, Math.sin(a) * radius);
          o.rotation.y += dt * 4;
        });
        if (this.t > this.ttl) this.kill();
      },
      hitPoints() {
        return orbs.map((o) => o.getWorldPosition(V()));
      },
      kill() { this.dead = true; group.visible = false; },
      dispose() { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); group.removeFromParent(); },
    };
    return this.add(item);
  }

  fallingStar(from, to, color, duration, onHit) {
    const geo = new THREE.CylinderGeometry(0.09, 0.22, 3.4, 5);
    geo.translate(0, 1.7, 0);
    const mat = this.baseMat(color, 0.95);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from);
    const dir = to.clone().sub(from);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
    this.group.add(mesh);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(3.2);
    glow.position.copy(from);
    this.group.add(glow);
    let called = false;
    return this.add({
      t: 0, ttl: duration,
      update(dt) {
        this.t += dt;
        const k = Math.min(1, this.t / this.ttl);
        const p = from.clone().lerp(to, k * k * 0.6 + k * 0.4);
        mesh.position.copy(p);
        glow.position.copy(p);
        if (k >= 1 && !called) {
          called = true;
          if (onHit) onHit(to);
          this.t = this.ttl;
        }
      },
      dispose() {
        geo.dispose(); mat.dispose();
        mesh.removeFromParent(); glow.removeFromParent(); glow.material.dispose();
      },
    });
  }

  beam(from, to, color, width = 0.3, duration = 0.45) {
    const dist = from.distanceTo(to);
    const geo = new THREE.CylinderGeometry(width, width * 0.7, dist, 8, 1, true);
    geo.translate(0, dist / 2, 0);
    const mat = this.baseMat(color, 0.9);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize());
    this.group.add(mesh);
    const coreMat = this.baseMat(0xffffff, 0.95);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.28, width * 0.2, dist, 6, 1, true), coreMat);
    core.position.copy(mesh.position);
    core.quaternion.copy(mesh.quaternion);
    core.applyQuaternion(new THREE.Quaternion());
    this.group.add(core);
    this.flash(to, color, 5, 0.4, 12);
    return this.add({
      t: 0, ttl: duration,
      update(dt) {
        this.t += dt;
        const k = this.t / this.ttl;
        mat.opacity = 0.9 * (1 - k);
        coreMat.opacity = 0.95 * (1 - k * 1.4);
        mesh.scale.x = mesh.scale.z = 1 + k * 1.6;
      },
      dispose() { geo.dispose(); mat.dispose(); core.geometry.dispose(); coreMat.dispose(); mesh.removeFromParent(); core.removeFromParent(); },
    });
  }

  heal(pos, color, radius = 2.2) {
    const count = 26;
    const positions = new Float32Array(count * 3);
    const vels = [];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * radius;
      positions[i * 3] = pos.x + Math.cos(a) * r;
      positions[i * 3 + 1] = pos.y + Math.random() * 0.3;
      positions[i * 3 + 2] = pos.z + Math.sin(a) * r;
      vels.push(V((Math.random() - 0.5) * 0.4, 1.2 + Math.random() * 1.8, (Math.random() - 0.5) * 0.4));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.24, map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.95 });
    const points = new THREE.Points(geo, mat);
    this.group.add(points);
    this.ring(pos, color, radius, 0.8);
    return this.add({
      t: 0, ttl: 1.1,
      update(dt) {
        this.t += dt;
        const arr = geo.attributes.position.array;
        for (let i = 0; i < vels.length; i++) {
          arr[i * 3 + 1] += vels[i].y * dt;
          arr[i * 3] += vels[i].x * dt;
          arr[i * 3 + 2] += vels[i].z * dt;
        }
        geo.attributes.position.needsUpdate = true;
        mat.opacity = Math.max(0, 1 - this.t / this.ttl);
      },
      dispose() { geo.dispose(); mat.dispose(); points.removeFromParent(); },
    });
  }

  /** golden column used for restoration */
  pillar(pos, color, height = 12, duration = 3) {
    const mat = this.baseMat(color, 0.4);
    const geo = new THREE.CylinderGeometry(0.9, 2.2, height, 12, 1, true);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos).add(V(0, height / 2, 0));
    this.group.add(mesh);
    const innerMat = this.baseMat(0xfff8e0, 0.55);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.8, height, 10, 1, true), innerMat);
    inner.position.copy(mesh.position);
    this.group.add(inner);
    const item = {
      t: 0, ttl: duration,
      update(dt) {
        this.t += dt;
        const k = this.t / this.ttl;
        mesh.scale.setScalar(1 + Math.sin(this.t * 2) * 0.05);
        mat.opacity = 0.4 * Math.sin(Math.min(1, k) * Math.PI) + 0.05;
        innerMat.opacity = 0.55 * Math.sin(Math.min(1, k) * Math.PI);
      },
      dispose() { geo.dispose(); mat.dispose(); inner.geometry.dispose(); innerMat.dispose(); mesh.removeFromParent(); inner.removeFromParent(); },
    };
    return this.add(item);
  }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.update(dt);
      const done = it.dead || (it.ttl !== undefined && it.t >= it.ttl);
      if (done) {
        if (it.dispose) it.dispose();
        this.items.splice(i, 1);
      }
    }
    for (let i = this.lights.length - 1; i >= 0; i--) {
      const l = this.lights[i];
      l.t += dt;
      const k = l.t / l.ttl;
      l.light.intensity = l.intensity * Math.max(0, 1 - k);
      if (l.t >= l.ttl) {
        this.group.remove(l.light);
        l.light.dispose();
        this.lights.splice(i, 1);
      }
    }
  }
}
