// Guardians of Arcana — spell & effect visuals.
import * as THREE from "three";
import { glowTexture } from "./characters.js";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* Shared effect assets. They are built once and never disposed, so no canvas
   or geometry is created per hit while the mage fights. */
const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);
let ringTexCache = null;

function ringTexture() {
  if (ringTexCache) return ringTexCache;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0.0, "rgba(255,255,255,0.14)");
  g.addColorStop(0.46, "rgba(255,255,255,0.22)");
  g.addColorStop(0.70, "rgba(255,255,255,0.95)");
  g.addColorStop(0.80, "rgba(255,255,255,0.34)");
  g.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  ringTexCache = new THREE.CanvasTexture(c);
  ringTexCache.colorSpace = THREE.SRGBColorSpace;
  return ringTexCache;
}

/* A soft additive glow sprite. The caller owns and disposes the material. */
function softSprite(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  s.scale.setScalar(size);
  return s;
}

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.group = new THREE.Group();
    this.group.frustumCulled = false;
    scene.add(this.group);
    /* Three fixed glow sprites, reused by every flash. Point lights made
       every lit surface in the scene pay for a light loop on every pixel,
       even while their strength was zero. Sprites keep the pop for free and
       never change the shader light count. */
    this.pool = [];
    for (let i = 0; i < 3; i++) {
      const sprite = softSprite(0xffffff, 1, 0);
      sprite.position.set(0, -999, 0);
      sprite.visible = false;
      this.group.add(sprite);
      this.pool.push({ sprite, t: 0, ttl: 0, baseScale: 1, peak: 0 });
    }
    this.poolNext = 0;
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
    const slot = this.pool[this.poolNext];
    this.poolNext = (this.poolNext + 1) % this.pool.length;
    slot.sprite.visible = true;
    slot.sprite.position.copy(pos);
    slot.sprite.material.color.set(color);
    slot.baseScale = Math.max(1.2, size * 1.5);
    slot.sprite.scale.setScalar(slot.baseScale);
    slot.peak = Math.min(0.62, 0.14 + intensity * 0.045);
    slot.sprite.material.opacity = slot.peak;
    slot.t = 0; slot.ttl = duration;
  }

  /** Expanding ground ring: a soft glow inside a bright leading edge. */
  ring(pos, color, radius = 4, duration = 0.55, tilt = false, opacity = 0.8) {
    const mat = new THREE.MeshBasicMaterial({
      map: ringTexture(), color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(UNIT_PLANE, mat);
    mesh.position.copy(pos);
    if (!tilt) { mesh.rotation.x = -Math.PI / 2; mesh.position.y += 0.07; }
    mesh.rotation.z = Math.random() * Math.PI * 2;
    const full = radius * 2.2;
    mesh.scale.setScalar(full * 0.3);
    this.group.add(mesh);
    const spin = (Math.random() - 0.5) * 0.6;
    const item = {
      mesh, t: 0, ttl: duration,
      update(dt) {
        this.t += dt;
        const k = Math.min(1, this.t / this.ttl);
        const e = 1 - Math.pow(1 - k, 2.1);
        mesh.scale.setScalar(full * (0.3 + e * 0.7));
        mesh.rotation.z += spin * dt;
        mat.opacity = opacity * (1 - k * k) * (0.7 + 0.3 * (1 - e));
      },
      dispose() { mat.dispose(); mesh.removeFromParent(); },
    };
    return this.add(item);
  }

  /** Short glowing streak / tracer: a tapered tail, a hot core and a bright head. */
  streak(from, to, color, width = 0.14, ttl = 0.22) {
    const dir = to.clone().sub(from);
    const len = Math.max(0.01, dir.length());
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
    const geo = new THREE.CylinderGeometry(width, width * 0.28, len, 14, 1, true);
    geo.translate(0, len / 2, 0);
    const mat = this.baseMat(color, 0.9);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from);
    mesh.quaternion.copy(q);
    this.group.add(mesh);
    const coreGeo = new THREE.CylinderGeometry(width * 0.34, width * 0.1, len, 10, 1, true);
    coreGeo.translate(0, len / 2, 0);
    const coreMat = this.baseMat(0xfff8ec, 0.85);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.copy(from);
    core.quaternion.copy(q);
    this.group.add(core);
    const headSize = Math.max(0.5, width * 7);
    const head = softSprite(color, headSize, 0.9);
    head.position.copy(to);
    this.group.add(head);
    return this.add({
      mesh, t: 0, ttl,
      update(dt) {
        this.t += dt;
        const k = Math.min(1, this.t / this.ttl);
        mat.opacity = 0.9 * (1 - k);
        coreMat.opacity = 0.85 * (1 - k);
        head.material.opacity = 0.9 * (1 - k);
        mesh.scale.x = mesh.scale.z = 1 - k * 0.6;
        core.scale.x = core.scale.z = 1 - k * 0.7;
        head.scale.setScalar(headSize * (1 + k * 1.6));
      },
      dispose() {
        geo.dispose(); mat.dispose(); coreGeo.dispose(); coreMat.dispose();
        head.material.dispose();
        mesh.removeFromParent(); core.removeFromParent(); head.removeFromParent();
      },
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
    this.burst(pos, color, crit ? 30 : 16, 5 * scale, 0.2 * scale);
    // Soft core flash.
    const sprite = softSprite(color, 2.4 * scale, 0.8);
    sprite.position.copy(pos);
    this.group.add(sprite);
    // Two crossed sparks, so the hit reads from any angle.
    const sparkMat = this.baseMat(0xfff6e2, 0.8);
    const sparkMat2 = this.baseMat(color, 0.6);
    const spark = new THREE.Mesh(UNIT_PLANE, sparkMat);
    spark.position.copy(pos);
    spark.scale.set(0.42 * scale, 3.2 * scale, 1);
    spark.rotation.y = Math.random() * Math.PI;
    this.group.add(spark);
    const spark2 = new THREE.Mesh(UNIT_PLANE, sparkMat2);
    spark2.position.copy(pos);
    spark2.scale.set(0.3 * scale, 2.4 * scale, 1);
    spark2.rotation.y = spark.rotation.y + Math.PI / 2;
    this.group.add(spark2);
    this.add({
      sprite, t: 0, ttl: 0.28,
      update(dt) {
        this.t += dt;
        const k = this.t / this.ttl;
        sprite.scale.setScalar(2.4 * scale * (1 + k * 2.4));
        sprite.material.opacity = 0.8 * (1 - k);
        spark.scale.y = 3.2 * scale * (1 + k * 0.8);
        sparkMat.opacity = 0.8 * (1 - k);
        spark2.scale.y = 2.4 * scale * (1 + k * 1.1);
        sparkMat2.opacity = 0.6 * (1 - k);
      },
      dispose() {
        sprite.material.dispose(); sparkMat.dispose(); sparkMat2.dispose();
        sprite.removeFromParent(); spark.removeFromParent(); spark2.removeFromParent();
      },
    });
    this.flash(pos, color, 3.4 * scale, 0.22, 3.4 * scale);
  }

  nova(pos, color, radius = 6, secondary = null) {
    this.ring(pos, color, radius, 0.7);
    if (secondary) this.ring(pos, secondary, radius * 0.72, 0.55);
    // A second ring sits just above the ground and widens with the wave. A
    // vertical ring faced the camera from behind the mage and washed the
    // screen with a pale disc, so this one stays flat.
    this.ring(pos.clone().setY(pos.y + 1.25), color, radius * 0.85, 0.8, false, 0.42);
    this.burst(pos.clone().setY(pos.y + 1), color, 46, radius * 1.6, 0.28);
    const core = softSprite(color, radius * 0.7, 0.45);
    core.position.copy(pos).add(V(0, 1, 0));
    this.group.add(core);
    this.add({
      t: 0, ttl: 0.4,
      update(dt) {
        this.t += dt;
        const k = this.t / this.ttl;
        core.scale.setScalar(radius * 0.7 * (1 + k * 1.5));
        core.material.opacity = 0.45 * (1 - k);
      },
      dispose() { core.material.dispose(); core.removeFromParent(); },
    });
    this.flash(pos.clone().setY(pos.y + 1), color, radius, 0.4, 8);
  }

  shield(target, color, radius = 1.5, duration = 8) {
    const mat = this.baseMat(color, 0.22);
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 3), mat);
    this.group.add(mesh);
    const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(radius * 1.02, 3), new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.group.add(wire);
    // A soft inner haze, so the bubble reads as light and not just a wireframe.
    const haze = softSprite(color, radius * 2.4, 0.18);
    mesh.add(haze);
    const hazeBase = 0.18;
    const item = {
      mesh, wire, t: 0, ttl: duration, dead: false,
      update(dt) {
        this.t += dt;
        mesh.position.copy(target.position).add(V(0, 1.0, 0));
        wire.position.copy(mesh.position);
        mesh.rotation.y += dt * 0.5;
        wire.rotation.y -= dt * 0.3;
        mat.opacity = 0.16 + Math.sin(this.t * 4) * 0.05;
        haze.material.opacity = hazeBase + Math.sin(this.t * 3.2 + 0.6) * 0.05;
        if (this.t > this.ttl - 0.4) {
          const k = Math.max(0, (this.ttl - this.t) / 0.4);
          mat.opacity *= k; wire.material.opacity = 0.22 * k;
          haze.material.opacity *= k;
        }
      },
      kill() { this.t = this.ttl; },
      dispose() {
        mesh.geometry.dispose(); mat.dispose(); wire.geometry.dispose(); wire.material.dispose();
        haze.material.dispose();
        mesh.removeFromParent(); wire.removeFromParent();
      },
    };
    return this.add(item);
  }

  zone(pos, color, radius = 4, duration = 3, secondary = null) {
    const group = new THREE.Group();
    group.position.copy(pos);
    this.group.add(group);
    // One textured disc carries the inner glow and the bright rim.
    const rimMat = new THREE.MeshBasicMaterial({
      map: ringTexture(), color, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const rim = new THREE.Mesh(UNIT_PLANE, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.07;
    rim.scale.setScalar(radius * 2.8);
    group.add(rim);
    const discMat = new THREE.MeshBasicMaterial({
      map: glowTexture(), color, transparent: true, opacity: 0.16,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const disc = new THREE.Mesh(UNIT_PLANE, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.05;
    disc.scale.setScalar(radius * 2.1);
    group.add(disc);
    let inner = null;
    let innerMat = null;
    if (secondary) {
      innerMat = new THREE.MeshBasicMaterial({
        map: glowTexture(), color: secondary, transparent: true, opacity: 0.22,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      });
      inner = new THREE.Mesh(UNIT_PLANE, innerMat);
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.08;
      inner.scale.setScalar(radius * 1.15);
      group.add(inner);
    }
    const item = {
      group, t: 0, ttl: duration, dead: false,
      update(dt) {
        this.t += dt;
        const fade = Math.min(1, (this.ttl - this.t) / 0.5);
        rim.rotation.z += dt * 0.35;
        rimMat.opacity = (0.5 + Math.sin(this.t * 2.2) * 0.12) * fade;
        discMat.opacity = (0.14 + Math.sin(this.t * 1.7 + 1) * 0.04) * fade;
        if (inner) { inner.rotation.z -= dt * 0.6; innerMat.opacity = (0.2 + Math.sin(this.t * 2.6) * 0.06) * fade; }
        if (this.t > this.ttl) this.kill();
      },
      kill() { this.dead = true; group.visible = false; this.t = this.ttl; },
      dispose() {
        rimMat.dispose(); discMat.dispose();
        if (innerMat) innerMat.dispose();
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
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 2), mat);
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
    const geo = new THREE.CylinderGeometry(0.09, 0.22, 3.4, 14);
    geo.translate(0, 1.7, 0);
    const mat = this.baseMat(color, 0.95);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from);
    const dir = to.clone().sub(from);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
    this.group.add(mesh);
    const glow = softSprite(color, 3.4, 0.95);
    glow.position.copy(from);
    this.group.add(glow);
    // A dimmer, wider sprite trails behind the head and reads as a tail.
    const trail = softSprite(color, 5.2, 0.4);
    trail.position.copy(from);
    this.group.add(trail);
    const back = to.clone().sub(from).normalize();
    const p = new THREE.Vector3();
    let called = false;
    return this.add({
      t: 0, ttl: duration,
      update(dt) {
        this.t += dt;
        const k = Math.min(1, this.t / this.ttl);
        p.copy(from).lerp(to, k * k * 0.6 + k * 0.4);
        mesh.position.copy(p);
        glow.position.copy(p);
        // Keep the tail short: it lags slightly behind along the fall line.
        trail.position.copy(p).addScaledVector(back, -1.2 - k);
        if (k >= 1 && !called) {
          called = true;
          if (onHit) onHit(to);
          this.t = this.ttl;
        }
      },
      dispose() {
        geo.dispose(); mat.dispose();
        mesh.removeFromParent(); glow.removeFromParent(); glow.material.dispose();
        trail.removeFromParent(); trail.material.dispose();
      },
    });
  }

  beam(from, to, color, width = 0.3, duration = 0.45) {
    const dist = from.distanceTo(to);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), to.clone().sub(from).normalize());
    const geo = new THREE.CylinderGeometry(width, width * 0.7, dist, 16, 1, true);
    geo.translate(0, dist / 2, 0);
    const mat = this.baseMat(color, 0.9);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from);
    mesh.quaternion.copy(q);
    this.group.add(mesh);
    const coreGeo = new THREE.CylinderGeometry(width * 0.3, width * 0.18, dist, 14, 1, true);
    coreGeo.translate(0, dist / 2, 0);
    const coreMat = this.baseMat(0xfffdf4, 0.95);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.copy(from);
    core.quaternion.copy(q);
    this.group.add(core);
    const head = softSprite(color, width * 7, 0.95);
    head.position.copy(to);
    this.group.add(head);
    this.flash(to, color, 5, 0.4, 12);
    return this.add({
      t: 0, ttl: duration,
      update(dt) {
        this.t += dt;
        const k = this.t / this.ttl;
        mat.opacity = 0.9 * (1 - k);
        coreMat.opacity = 0.95 * (1 - k * 1.3);
        mesh.scale.x = mesh.scale.z = 1 + k * 1.8;
        core.scale.x = core.scale.z = 1 + k * 1.2;
        head.scale.setScalar(width * 7 * (1 + k * 1.3));
        head.material.opacity = 0.95 * (1 - k);
      },
      dispose() {
        geo.dispose(); mat.dispose(); coreGeo.dispose(); coreMat.dispose();
        head.material.dispose();
        mesh.removeFromParent(); core.removeFromParent(); head.removeFromParent();
      },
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
    // A soft column of light rises with the motes.
    const glow = softSprite(color, radius * 0.9, 0.5);
    glow.position.copy(pos).add(V(0, 0.5, 0));
    this.group.add(glow);
    return this.add({
      t: 0, ttl: 1.1,
      update(dt) {
        this.t += dt;
        const k = this.t / this.ttl;
        const arr = geo.attributes.position.array;
        for (let i = 0; i < vels.length; i++) {
          arr[i * 3 + 1] += vels[i].y * dt;
          arr[i * 3] += vels[i].x * dt;
          arr[i * 3 + 2] += vels[i].z * dt;
        }
        geo.attributes.position.needsUpdate = true;
        mat.opacity = Math.max(0, 1 - k);
        glow.position.y = pos.y + 0.5 + k * 1.6;
        glow.scale.setScalar(radius * 0.9 * (1 + k * 0.5));
        glow.material.opacity = 0.5 * (1 - k);
      },
      dispose() { geo.dispose(); mat.dispose(); glow.material.dispose(); points.removeFromParent(); glow.removeFromParent(); },
    });
  }

  /** golden column used for restoration */
  pillar(pos, color, height = 12, duration = 3) {
    const mat = this.baseMat(color, 0.4);
    const geo = new THREE.CylinderGeometry(0.9, 2.2, height, 16, 1, true);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos).add(V(0, height / 2, 0));
    this.group.add(mesh);
    const innerMat = this.baseMat(0xfff8e0, 0.55);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.8, height, 12, 1, true), innerMat);
    inner.position.copy(mesh.position);
    this.group.add(inner);
    // Glow at the foot and crown, so the column meets the ground softly.
    const foot = softSprite(color, 4.4, 0.7);
    foot.position.copy(pos).add(V(0, 0.5, 0));
    this.group.add(foot);
    const crown = softSprite(color, 3.2, 0.55);
    crown.position.copy(pos).add(V(0, height * 0.85, 0));
    this.group.add(crown);
    const item = {
      t: 0, ttl: duration,
      update(dt) {
        this.t += dt;
        const k = this.t / this.ttl;
        const fade = Math.sin(Math.min(1, k) * Math.PI);
        mesh.scale.setScalar(1 + Math.sin(this.t * 2) * 0.05);
        mat.opacity = 0.4 * fade + 0.05;
        innerMat.opacity = 0.55 * fade;
        foot.material.opacity = 0.7 * fade;
        crown.material.opacity = 0.55 * fade;
        crown.position.y = pos.y + height * (0.72 + k * 0.18);
        mesh.rotation.y += dt * 0.35;
      },
      dispose() {
        geo.dispose(); mat.dispose(); inner.geometry.dispose(); innerMat.dispose();
        foot.material.dispose(); crown.material.dispose();
        mesh.removeFromParent(); inner.removeFromParent(); foot.removeFromParent(); crown.removeFromParent();
      },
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
    for (const l of this.pool) {
      if (l.ttl <= 0) continue;
      l.t += dt;
      const k = l.t / l.ttl;
      if (k >= 1) {
        l.ttl = 0;
        l.sprite.visible = false;
        l.sprite.material.opacity = 0;
        continue;
      }
      // Fall off fast at first, then linger a moment: a softer, warmer pop.
      l.sprite.material.opacity = l.peak * Math.pow(1 - k, 1.7);
      l.sprite.scale.setScalar(l.baseScale * (0.85 + 0.3 * Math.sqrt(k)));
    }
  }
}
